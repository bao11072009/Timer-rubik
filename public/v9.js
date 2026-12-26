const lobby=document.createElement('div');lobby.id='lobby';lobby.innerHTML=`<h1>STAR LOBBY</h1><div class="sky"></div><h2 id="lobbyText"></h2><small id="lobbyCode"></small><button id="lobbyExit">Leave room</button>`;document.body.append(lobby);
let lobbyKey='',lobbyTimer=null,lobbyPhase='',mergeAt=0;window.lobbyBusy=false;
function closeLobby(){clearTimeout(lobbyTimer);lobbyTimer=null;lobbyKey='';lobbyPhase='';mergeAt=0;lobby.classList.remove('show','merge');lobby.style.display='none';window.lobbyBusy=false;}
function enterArena(code){
 if(!room||room.code!==code||room.players.length!==2)return;
 clearTimeout(lobbyTimer);lobbyTimer=null;lobbyPhase='arena';
 lobby.classList.remove('show','merge');lobby.style.display='none';window.lobbyBusy=false;
 document.body.classList.add('in-room');
 $('arena').scrollIntoView({block:'start'});
}
function lobbyUpdate(r){
 if(!r||!r.code)return;
 if(lobbyKey!==r.code){closeLobby();lobbyKey=r.code;lobbyPhase='waiting';}
 if(lobbyPhase==='arena'&&r.players.length===2)return;
 lobby.style.display='flex';lobby.classList.add('show');window.lobbyBusy=true;
 $('lobbyCode').textContent='Room '+r.code+' · Share this code';
 $('lobbyText').textContent=r.players.length<2?'Waiting for opponent…':r.players.map(p=>p.name).join(' × ');
 if(r.players.length<2){clearTimeout(lobbyTimer);lobbyTimer=null;lobbyPhase='waiting';mergeAt=0;lobby.classList.remove('merge');return;}
 if(lobbyPhase==='waiting'){
  lobbyPhase='merging';mergeAt=performance.now();lobby.classList.add('merge');
  const code=r.code;lobbyTimer=setTimeout(()=>enterArena(code),2800);
 }
}
socket.on('room',lobbyUpdate);
$('lobbyExit').onclick=()=>{closeLobby();leaveRoom();};
$('arenaLeave').addEventListener('click',closeLobby);$('leave').addEventListener('click',closeLobby);socket.on('disconnect',closeLobby);
// Recovery when a browser throttles timers in a background tab.
function recoverLobby(){if(lobbyPhase==='merging'&&room&&room.code===lobbyKey&&room.players.length===2&&performance.now()-mergeAt>=2800)enterArena(lobbyKey);}
setInterval(recoverLobby,250);document.addEventListener('visibilitychange',recoverLobby);
const extras=document.createElement('section');extras.id='extras';extras.innerHTML=`<h2>Personalize & music</h2><div class="row"><label>Timer color <input id="timerColor" type="color" value="#f0f1f8"></label><label>Accent <input id="accentColor" type="color" value="#7754ed"></label><label>Background <input id="timerBg" type="file" accept="image/*"></label><button id="clearBg">Clear background</button></div><hr><div class="row"><input id="spotifyLink" placeholder="YouTube video link"><button id="shareTrack">Share track (host)</button><button id="privateTrack">Play privately</button></div><p><small>YouTube · each listener controls playback.</small></p><div id="vinylBar"><div id="vinyl"><img id="albumArt" alt="Album cover"></div><div id="embedArea"></div></div><div id="cameraSection"><h2>Professional camera</h2><button id="camOn">Enable camera</button><button id="camOff">Stop camera</button><p id="camStatus">Camera off</p><div id="cams"><video id="localCam" autoplay muted playsinline></video><video id="remoteCam" autoplay playsinline></video></div></div>`;
$('arena').before(extras);$('arena').before($('vinylBar'));$('vinylBar').style.display='none';
function applyColor(){document.documentElement.style.setProperty('--accent',$('accentColor').value);$('arenaClock').style.color=$('timerColor').value;localStorage.setItem('v9colors',JSON.stringify([$('timerColor').value,$('accentColor').value]));}
try{let c=JSON.parse(localStorage.getItem('v9colors'));if(c){$('timerColor').value=c[0];$('accentColor').value=c[1];}}catch{}applyColor();$('timerColor').oninput=applyColor;$('accentColor').oninput=applyColor;
function bg(url){$('arenaPad').style.backgroundImage=url?'linear-gradient(#10121a88,#10121a88),url("'+url+'")':'';}
bg(localStorage.getItem('v9bg'));$('timerBg').onchange=()=>{let f=$('timerBg').files[0];if(!f)return;if(f.size>1500000){alert('Choose an image under 1.5 MB');return;}let reader=new FileReader();reader.onload=()=>{try{localStorage.setItem('v9bg',reader.result);bg(reader.result);}catch{alert('Storage full');}};reader.readAsDataURL(f);};$('clearBg').onclick=()=>{localStorage.removeItem('v9bg');bg('');$('timerBg').value='';};
socket.on('room',r=>{$('cameraSection').style.display=r.mode==='pro'?'block':'none';});
// Camera session: one designated offerer, with queued ICE and explicit readiness.
let pc=null,stream=null,ice=[],remoteReady=false,camGeneration=0,offering=false;
let iceConfig={iceServers:[{urls:'stun:stun.l.google.com:19302'}]};
const configReady=fetch('/camera-config').then(r=>r.json()).then(c=>{if(Array.isArray(c.iceServers))iceConfig=c;}).catch(()=>{});
function camStatus(t){$('camStatus').textContent=t;}
function peer(){if(pc)return pc;let p=pc=new RTCPeerConnection(iceConfig);
 p.onicecandidate=e=>{if(pc===p&&e.candidate)socket.emit('signal',{candidate:e.candidate.toJSON()});};
 p.ontrack=e=>{if(pc!==p)return;$('remoteCam').srcObject=e.streams[0]||new MediaStream([e.track]);$('remoteCam').play().catch(()=>{});};
 p.onconnectionstatechange=()=>{if(pc!==p)return;let st=p.connectionState;camStatus(st==='connected'?'Camera connected':st==='failed'?'Connect failed · Stop camera and retry':('Camera: '+st));};
 return p;
}
async function maybeOffer(){if(!stream||!remoteReady||!room||room.host!==socket.id||offering)return;
 let p=peer();if(p.signalingState!=='stable')return;offering=true;
 try{await p.setLocalDescription(await p.createOffer());if(pc===p)socket.emit('signal',{description:p.localDescription.toJSON()});}catch(e){if(pc===p)camStatus('Connection error: '+e.message);}finally{offering=false;}}
$('camOn').onclick=async()=>{if(!room||room.mode!=='pro'||room.players.length<2)return alert('Join a professional match first');if(stream)return;
 let gen=camGeneration;$('camOn').disabled=true;
 try{await configReady;let s=await navigator.mediaDevices.getUserMedia({video:true,audio:false});if(gen!==camGeneration){s.getTracks().forEach(t=>t.stop());return;}stream=s;$('localCam').srcObject=s;let p=peer();s.getTracks().forEach(t=>p.addTrack(t,s));camStatus('Waiting for opponent camera…');socket.emit('signal',{camera:'ready'});await maybeOffer();}
 catch(e){camStatus('Camera unavailable: '+e.message);}finally{$('camOn').disabled=false;}};
// Serialize incoming messages so ICE cannot overtake SDP processing.
let signalChain=Promise.resolve();
socket.on('signal',d=>{let gen=camGeneration;signalChain=signalChain.then(async()=>{
 if(gen!==camGeneration||!room||room.mode!=='pro'||room.players.length!==2)return;
 if(d.camera==='ready'){remoteReady=true;if(stream){socket.emit('signal',{camera:'readyAck'});await maybeOffer();}return;}
 if(d.camera==='readyAck'){remoteReady=true;await maybeOffer();return;}
 if(d.camera==='off'){remoteReady=false;if(pc){pc.close();pc=null;}ice=[];$('remoteCam').srcObject=null;camStatus(stream?'Waiting for opponent camera…':'Camera off');return;}
 if(!stream)return;await configReady;if(gen!==camGeneration)return;let p=peer();
 if(d.description){await p.setRemoteDescription(d.description);for(let c of ice)await p.addIceCandidate(c);ice=[];
 if(d.description.type==='offer'){await p.setLocalDescription(await p.createAnswer());socket.emit('signal',{description:p.localDescription.toJSON()});}}
 else if(d.candidate){if(p.remoteDescription)await p.addIceCandidate(d.candidate);else ice.push(d.candidate);}
 }).catch(e=>camStatus('Connection error: '+e.message));});
function stopCam(notify=true){camGeneration++;if(notify&&stream&&socket.connected)socket.emit('signal',{camera:'off'});if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;if(pc)pc.close();pc=null;ice=[];remoteReady=false;offering=false;$('localCam').srcObject=null;$('remoteCam').srcObject=null;camStatus('Camera off');}
$('camOff').onclick=()=>stopCam();$('arenaLeave').addEventListener('click',()=>stopCam());$('lobbyExit').addEventListener('click',()=>stopCam());socket.on('disconnect',()=>stopCam(false));socket.on('room',r=>{if(r.players.length<2)stopCam(false);});
socket.on('room',r=>{document.querySelectorAll('#arena .fighter small').forEach(el=>{if(el.textContent==='ELO'||el.textContent==='SOLVE POINTS')el.textContent=r.mode==='pro'?'SOLVE POINTS':'ELO';});if(r.mode==='pro')$('arenaInfo').textContent='Room '+r.code+' · Set '+r.set+' · Sets '+r.players.map(p=>p.sets).join(' : ')+' · First to '+r.target;});
