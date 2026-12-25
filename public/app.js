
const $=id=>document.getElementById(id);
const socket=io();
let room=null, inspection=false, state='idle', held=false, start=0, down=0, deadline=0, frame=0, current='';
let history=[];
try{history=JSON.parse(localStorage.getItem('cubearena-solves')||'[]');}catch{}
if(!Array.isArray(history)) history=[];
const fmt=ms=>(ms/1000).toFixed(2);
function save(){localStorage.setItem('cubearena-solves',JSON.stringify(history));render();}
function scramble(){
 const moves=['U','D','L','R','F','B'],axis=[0,0,1,1,2,2];let a=[],last=-1;
 while(a.length<20){let i=Math.floor(Math.random()*6);if(axis[i]===last)continue;
 a.push(moves[i]+['',"'",'2'][Math.floor(Math.random()*3)]);last=axis[i];}
 return a.join(' ');
}
function setScramble(s){current=s;$('scramble').textContent=s;drawCube(s);}
setScramble(scramble());
function value(s){return s.penalty==='DNF'?Infinity:s.ms+(s.penalty==='+2'?2000:0);}
function avg(n){
 if(history.length<n)return '—';
 let a=history.slice(-n).map(value).sort((a,b)=>a-b);
 a=a.slice(1,-1);let v=a.reduce((x,y)=>x+y,0)/a.length;
 return Number.isFinite(v)?fmt(v):'DNF';
}
function render(){
 const vals=history.map(value).filter(Number.isFinite);
 const stats=[['Solves',history.length],['Best',vals.length?fmt(Math.min(...vals)):'—'],['Ao5',avg(5)],['Ao12',avg(12)]];
 $('stats').replaceChildren();
 for(const [label,v] of stats){let d=document.createElement('div');d.className='stat';let t=document.createElement('small');t.textContent=label;let b=document.createElement('b');b.textContent=v;d.append(t,b);$('stats').append(d);}
 $('history').replaceChildren();
 history.slice().reverse().forEach((s,i)=>{
 let row=document.createElement('div');row.className='row';
 let label=document.createElement('span');label.textContent='#'+(history.length-i)+'  '+(s.penalty==='DNF'?'DNF':fmt(value(s))+(s.penalty==='+2'?'+':''));label.title=s.scramble;
 let del=document.createElement('button');del.textContent='Delete';del.onclick=()=>{history.splice(history.length-1-i,1);save();};row.append(label,del);$('history').append(row);
 });
}
function tick(){
 if(state==='running')$('clock').textContent=fmt(performance.now()-start);
 if(state==='inspection'){
 let left=Math.ceil((deadline-performance.now())/1000);
 $('clock').textContent=left>0?left:(left>=-2?'+2':'DNF');
 }
 if(state==='running'||state==='inspection')frame=requestAnimationFrame(tick);
}
function press(){
 if(window.btActive)return;
 if(held)return;held=true;
 if(state==='running'){stop();held=false;return;}
 down=performance.now();
 if(state==='idle'||state==='inspection'){$('clock').classList.add('ready');}
}
function release(){
 if(!held)return;held=false;$('clock').classList.remove('ready');
 if(state==='running')return;
 if(state==='idle'&&performance.now()-down<250){$('hint').textContent='Hold for a moment, then release';return;}
 if(state==='idle'&&inspection){state='inspection';deadline=performance.now()+15000;$('hint').textContent='Inspection: hold and release to start';cancelAnimationFrame(frame);tick();return;}
 if(state==='idle'||state==='inspection'){
 let penalty=state==='inspection'?(performance.now()>deadline+2000?'DNF':performance.now()>deadline?'+2':''):'';
 cancelAnimationFrame(frame);state='running';start=performance.now();window.pendingPenalty=penalty;$('hint').textContent='Press space or tap to stop';tick();
 }
}
function stop(){
 let ms=Math.round(performance.now()-start);cancelAnimationFrame(frame);state='idle';
 $('clock').textContent=fmt(ms);$('hint').textContent='Hold space or touch to start';
 history.push({ms,penalty:window.pendingPenalty||'',scramble:current});save();
 if(room)socket.emit('result',{round:room.round,ms:window.pendingPenalty==='DNF'?3600000:ms+(window.pendingPenalty==='+2'?2000:0)});
 else setScramble(scramble());
}
// Always suppress page scrolling on Space outside editable controls.
const editing = e => e.target instanceof Element && !!e.target.closest('input, textarea, select, [contenteditable="true"]');
document.addEventListener('keydown',e=>{
 if(e.code!=='Space'||editing(e))return;
 e.preventDefault();
 if(e.repeat)return;
 // Preserve keyboard activation of focused buttons.
 if(e.target instanceof HTMLButtonElement){e.target.click();return;}
 press();
},{passive:false});
document.addEventListener('keyup',e=>{
 if(e.code!=='Space'||editing(e))return;
 e.preventDefault();
 if(held)release();
},{passive:false});
$('pad').addEventListener('pointerdown',e=>{e.preventDefault();$('pad').setPointerCapture(e.pointerId);press();});
$('pad').addEventListener('pointerup',release);
window.addEventListener('blur',()=>{held=false;$('clock').classList.remove('ready');});
$('inspect').onclick=()=>{if(state!=='idle')return;inspection=!inspection;$('inspect').textContent='Inspection: '+(inspection?'on':'off');};
$('new').onclick=()=>{if(state==='idle'&&!room)setScramble(scramble());};
function penalty(p){if(!history.length)return;history[history.length-1].penalty=history[history.length-1].penalty===p?'':p;save();}
$('plus').onclick=()=>penalty('+2');$('dnf').onclick=()=>penalty('DNF');
function join(code){
 if(!socket.connected){alert('Server disconnected');return;}
 socket.emit('join',{code,name:$('name').value},r=>{if(r.error)alert(r.error);});
}
$('create').onclick=()=>join('');$('join').onclick=()=>{if($('code').value.trim())join($('code').value);};
$('leave').onclick=()=>{socket.emit('leave');room=null;$('roomInfo').textContent='Not in a room';$('players').replaceChildren();setScramble(scramble());};
$('next').onclick=()=>socket.emit('next');
socket.on('room',r=>{
 if(!room||room.round!==r.round||room.code!==r.code){cancelAnimationFrame(frame);state='idle';held=false;$('clock').textContent='0.00';setScramble(r.scramble);}
 room=r;$('roomInfo').textContent='Room '+r.code+' · Round '+r.round+' · Share this code';
 $('players').replaceChildren();
 for(const p of r.players.slice().sort((a,b)=>b.score-a.score)){
 let li=document.createElement('li');li.textContent=p.name+(p.id===socket.id?' (you)':'')+' — '+(p.ms===null?'Waiting':fmt(p.ms))+' · '+p.score+' solves';$('players').append(li);
 }
 $('next').disabled=r.host!==socket.id;
});
socket.on('disconnect',()=>{room=null;$('roomInfo').textContent='Disconnected. Rejoin after reconnecting.';$('players').replaceChildren();});
render();

window.recordBluetoothTime=function(ms){
 if(!window.btActive || !Number.isFinite(ms) || ms<=0 || ms>3600000)return;
 cancelAnimationFrame(frame);state='idle';held=false;window.pendingPenalty='';
 $('clock').textContent=fmt(ms);$('clock').classList.remove('ready');
 $('hint').textContent='QiYi result saved';
 history.push({ms,penalty:'',scramble:current});save();
 if(room)socket.emit('result',{round:room.round,ms});else setScramble(scramble());
};
window.showBluetoothRunning=function(){cancelAnimationFrame(frame);state='bt';$('clock').textContent='…';$('hint').textContent='QiYi timer running';};
window.resetBluetoothUI=function(){cancelAnimationFrame(frame);state='idle';held=false;$('clock').classList.remove('ready');$('hint').textContent='Hold space or touch to start';};
