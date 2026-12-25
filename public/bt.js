// Experimental QiYi Smart Timer adapter. Protocol reference: csTimer (GPLv3),
// https://github.com/cs0x7f/cstimer/blob/master/src/js/hardware/qiyitimer.js
// This implementation has not been tested on physical hardware.
(()=>{
const service='0000fd50-0000-1000-8000-00805f9b34fb',suffix='-0000-1001-8001-00805f9b07d0';
const $=id=>document.getElementById(id), status=t=>$('btStatus').textContent=t;
let device,read,write,key,seq=0,buf=[],expected=0,pkg=0,recorded=false,queue=Promise.resolve();
window.btActive=false;
function crc(a){let c=65535;for(let b of a){c^=b;for(let i=0;i<8;i++)c=c&1?(c>>1)^0xa001:c>>1;}return c;}
const u32=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];
const zero=new Uint8Array(16);
async function enc(b){return new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv:zero},key,new Uint8Array(b))).slice(0,16);}
async function dec(b){let tail=new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv:new Uint8Array(b)},key,new Uint8Array(0)));let all=new Uint8Array(32);all.set(b);all.set(tail,16);return new Uint8Array(await crypto.subtle.decrypt({name:'AES-CBC',iv:zero},key,all));}
async function send(sn,ack,cmd,data){
 let msg=[...u32(sn),...u32(ack),cmd>>8,cmd&255,data.length>>8,data.length&255,...data];let c=crc(msg);msg.push(c>>8,c&255);
 for(let i=0;i<msg.length;i+=16){let block=msg.slice(i,i+16);while(block.length<16)block.push(1);let encrypted=await enc(block);let packet=i===0?[0,msg.length+2,0x40,0]:[i>>4];packet.push(...encrypted);if(write.properties.write)await write.writeValueWithResponse(new Uint8Array(packet));else await write.writeValueWithoutResponse(new Uint8Array(packet));}
}
function clear(){window.btActive=false;buf=[];pkg=0;expected=0;recorded=false;read=null;write=null;device=null;window.resetBluetoothUI?.();}
function disconnected(){clear();status('Disconnected · keyboard timing active');}
async function receive(bytes){
 if(bytes.length<2)return;
 if(bytes[0]!==pkg){buf=[];pkg=0;if(bytes[0]!==0)return;}
 let offset;if(bytes[0]===0){expected=bytes[1]-2;buf=[];offset=4;}else offset=1;
 for(let i=offset;i+16<=bytes.length;i+=16)buf.push(...await dec(bytes.slice(i,i+16)));
 if(buf.length<expected){pkg++;return;}
 let m=buf.slice(0,expected);buf=[];pkg=0;if(m.length<14)return;
 let len=(m[10]<<8)|m[11];if(len+14>m.length)return;
 if(crc([...m.slice(0,len+12),m[len+13],m[len+12]])!==0){status('Packet checksum error · retry connection');return;}
 let sn=new DataView(new Uint8Array(m.slice(0,4)).buffer).getUint32(0),ack=new DataView(new Uint8Array(m.slice(4,8)).buffer).getUint32(0);
 let cmd=(m[8]<<8)|m[9],d=m.slice(12,12+len);if(cmd!==0x1003)return;
 const num=(a,i)=>new DataView(new Uint8Array(a.slice(i,i+4)).buffer).getUint32(0);
 if(d[0]===1&&d[1]===1&&d.length>=12){let ms=num(d,8);if(!recorded&&ms>0){window.recordBluetoothTime(ms);recorded=true;}status('Connected · result received');await send(ack+1,sn,0x1003,[0]);}
 else if(d[0]===4&&d[1]===4&&d.length>=9){let state=d[4];if(state===0||state===2||state===3){recorded=false;}if(state===3)window.showBluetoothRunning();status('Connected · '+(['Idle','Inspection','Ready','Running','Finished','Stopped','Disconnected'][state]||'Timer status'));}
}
function onData(e){let v=e.target.value;let b=new Uint8Array(v.buffer,v.byteOffset,v.byteLength).slice();queue=queue.then(()=>receive(b)).catch(err=>status('Bluetooth data error: '+err.message));}
$('btConnect').onclick=async()=>{
 if(device)return;
 if(!navigator.bluetooth||!window.isSecureContext){status('Use Chrome or Edge on HTTPS or localhost with Bluetooth enabled.');return;}
 try{
  status('Choose your QY-Timer in the device list.');
  device=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:[service],optionalManufacturerData:[0x0504]});
  device.addEventListener('gattserverdisconnected',disconnected);
  let mac=null;
  if(device.watchAdvertisements){try{mac=await new Promise((resolve,reject)=>{let ac=new AbortController();let t=setTimeout(()=>{ac.abort();reject(Error('timeout'));},3000);device.addEventListener('advertisementreceived',e=>{clearTimeout(t);ac.abort();let v=e.manufacturerData.get(0x0504);if(!v||v.byteLength<6)return reject(Error('no address'));resolve(Array.from({length:6},(_,i)=>v.getUint8(5-i).toString(16).padStart(2,'0')).join(':'));},{once:true});device.watchAdvertisements({signal:ac.signal}).catch(reject);});}catch{}}
  let m=/^QY-(?:Timer|Adapter).*-([0-9A-F]{4})$/i.exec(device.name||'');
  if(!mac&&m)mac=(device.name.startsWith('QY-Adapter')?'CC:A8':'CC:A1')+':00:00:'+m[1].slice(0,2)+':'+m[1].slice(2);
  if(!mac)mac=prompt('Enter the timer Bluetooth MAC address (AA:BB:CC:DD:EE:FF):');
  if(!mac||!/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(mac))throw Error('A valid timer MAC address is required');
  key=await crypto.subtle.importKey('raw',new Uint8Array(16).fill(0x77),'AES-CBC',false,['encrypt','decrypt']);
  status('Connecting to '+(device.name||'timer')+'…');
  let g=await device.gatt.connect(),s=await g.getPrimaryService(service);
  write=await s.getCharacteristic('00000001'+suffix);read=await s.getCharacteristic('00000002'+suffix);
  read.addEventListener('characteristicvaluechanged',onData);await read.startNotifications();
  window.btActive=true;window.resetBluetoothUI();
  let hello=/^QY-Timer-V2-/i.test(device.name||'')?[0,0,0,0,0,36,5,0,4,77,20]:[0,0,0,0,0,33,8,0,1,5,90];
  hello.push(...mac.split(':').reverse().map(x=>parseInt(x,16)));await send(1,0,1,hello);status('Connected · waiting for timer data');$('hint').textContent='Use your QiYi timer';
 }catch(e){let d=device;if(d?.gatt?.connected)d.gatt.disconnect();clear();status('Connection failed: '+e.name+' — '+e.message+' · Close other timer apps and retry.');}
};
$('btDisconnect').onclick=()=>{if(device?.gatt?.connected)device.gatt.disconnect();else disconnected();};
})();
