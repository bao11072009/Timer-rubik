// Presentation layer for the lobby and broadcast arena.
const sky=lobby.querySelector('.sky');sky.innerHTML='<canvas id="skyCanvas"></canvas>';const cv=$('skyCanvas'),ctx=cv.getContext('2d');let t0=performance.now();
function skyFrame(now){
 requestAnimationFrame(skyFrame);if(!lobby.classList.contains('show'))return;
 let w=sky.clientWidth,h=sky.clientHeight,d=Math.min(devicePixelRatio||1,2);if(!w||!h)return;
 if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);}
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 let t=(now-t0)/1000,elapsed=mergeAt?(now-mergeAt)/1000:0;
 const clamp=x=>Math.max(0,Math.min(1,x));
 function glow(x,y,c,r){let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff');g.addColorStop(.16,c);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
 function pos(i,age){let a=age*1.5+i*Math.PI,rx=w*.31,ry=h*.27;
 if(lobbyPhase==='merging'){let m=clamp(elapsed/1.8);let shrink=1-m*m; a+=m*5;rx*=shrink;ry*=shrink;}
 return [w/2+rx*Math.cos(a),h/2+ry*Math.sin(a)];}
 let n=room?.players.length||1;
 if(lobbyPhase!=='merging'||elapsed<1.85){for(let i=0;i<n;i++){
 let c=i?'#39bfff':'#ff426e';
 for(let j=35;j>=0;j--){let age=t-j*.012;let [x,y]=pos(i,age);let f=1-j/36;ctx.globalAlpha=f*.75;glow(x,y,c,3+f*13);if(j%3===0){let z=Math.sin(j*31+t*8)*9;ctx.fillStyle='#fff';ctx.fillRect(x+z,y-z,2*f,2*f);}}
 ctx.globalAlpha=1;let [x,y]=pos(i,t);glow(x,y,c,35);ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-14,y);ctx.lineTo(x+14,y);ctx.moveTo(x,y-14);ctx.lineTo(x,y+14);ctx.stroke();
 }}else{let p=clamp((elapsed-1.85)/.95);glow(w/2,h/2,'#bd66ff',35+Math.sin(p*Math.PI)*Math.max(w,h)*.55);ctx.strokeStyle='#edc9ff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(w/2,h/2,10+p*h*.45,0,Math.PI*2);ctx.stroke();}
}
requestAnimationFrame(skyFrame);
// Lobby canvas replaces the old CSS stars. Merge duration remains controlled by v9.
const arena=$('arena'),duel=arena.querySelector('.duel'),proBoard=document.createElement('div');proBoard.id='proBoard';arena.prepend(proBoard);
const music=$('vinylBar');arena.prepend(music);music.classList.add('topVinyl');
function updateBroadcast(r){let pro=r.mode==='pro';document.body.classList.toggle('proMode',pro);document.body.classList.toggle('soloMode',!pro);if(!pro)return;let me=r.players.find(p=>p.id===socket.id),op=r.players.find(p=>p.id!==socket.id);proBoard.replaceChildren();let line=document.createElement('div');line.className='scoreline';for(let [label,value] of [['PLAYER',me?.name||'You'],['SOLVE',`${me?.points||0} : ${op?.points||0}`],['SET',`${me?.sets||0} : ${op?.sets||0}`],['MATCH',`First to ${r.target}`],['PLAYER',op?.name||'Waiting']]){let el=document.createElement('div');let s=document.createElement('small');s.textContent=label;let b=document.createElement('b');b.textContent=value;el.append(s,b);line.append(el);}proBoard.append(line);}
socket.on('room',updateBroadcast);$('arenaLeave').addEventListener('click',()=>document.body.classList.remove('proMode','soloMode'));socket.on('disconnect',()=>document.body.classList.remove('proMode','soloMode'));
// Mode selector cards keep the existing select as the source of truth.
const mode=$('mode'),cards=document.createElement('div');cards.className='modeCards';for(let [val,title,sub] of [['solo','Solo','ELO · 1v1'],['pro','Professional','Sets · Broadcast']]){let b=document.createElement('button');b.type='button';b.innerHTML='<strong>'+title+'</strong><small>'+sub+'</small>';b.dataset.mode=val;b.onclick=()=>{mode.value=val;mode.dispatchEvent(new Event('change'));};cards.append(b);}mode.before(cards);function selectMode(){cards.querySelectorAll('button').forEach(b=>b.classList.toggle('selected',b.dataset.mode===mode.value));$('target').hidden=mode.value!=='pro';}mode.onchange=selectMode;selectMode();
const clash=document.createElement('div');clash.id='clash';clash.innerHTML='<div class="blade left"></div><div class="blade right"></div><div class="impact"></div><b>SOLO DUEL</b>';document.body.append(clash);let clashKey='';socket.on('room',r=>{if(r.mode==='solo'&&r.players.length===2&&clashKey!==r.code){clashKey=r.code;setTimeout(()=>{clash.classList.add('go');setTimeout(()=>clash.classList.remove('go'),1200);},2700);}if(r.players.length<2)clashKey='';});
// Place live feeds inside the broadcast panels; controls remain accessible.
const camSection=$('cameraSection');const camControls=document.createElement('div');camControls.id='proCamControls';camControls.append($('camOn'),$('camOff'),$('camStatus'));arena.prepend(camControls);const myVideo=$('localCam'),oppVideo=$('remoteCam');duel.querySelector('.fighter').prepend(myVideo);duel.querySelector('.enemy').prepend(oppVideo);
