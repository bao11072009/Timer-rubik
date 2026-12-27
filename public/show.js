(()=>{
const $=id=>document.getElementById(id),R=Math.random,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const el=(tag,id,parent=document.body)=>{const e=document.createElement(tag);if(id)e.id=id;parent.append(e);return e;};
const flash=(c='')=>{const f=el('div');f.className='flash '+c;setTimeout(()=>f.remove(),1400);};

/* ---- Intro Rubik ---- */
const intro=$('rintro');
if(calm)intro.remove();else{
 const rays=el('div','rays',intro),cube=el('div','cube',intro),S=Math.min(62,innerWidth/7),cubies=[];
 const faces=[[0,0,1,'','#22c55e'],[0,0,-1,'rotateY(180deg)','#3b82f6'],[1,0,0,'rotateY(90deg)','#ef4444'],[-1,0,0,'rotateY(-90deg)','#fb923c'],[0,-1,0,'rotateX(90deg)','#fff'],[0,1,0,'rotateX(-90deg)','#facc15']];
 for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++){
  const c=el('div','',cube);c.className='cubie';c.style.width=c.style.height=S+'px';c.style.margin=-S/2+'px';
  for(const [a,b,d,rot,col] of faces){const f=el('i','',c);f.style.transform=rot+` translateZ(${S/2}px)`;if(a&&a===x||b&&b===y||d&&d===z)f.style.setProperty('--c',col);else f.className='in';}
  cubies.push({c,m:new DOMMatrix().translate(x*S,y*S,z*S)});
 }
 const turn=([ax,layer,dir],deg)=>{const r=new DOMMatrix().rotateAxisAngle(+(ax===0),+(ax===1),+(ax===2),deg*dir);
  for(const q of cubies)if(Math.round([q.m.m41,q.m.m42,q.m.m43][ax]/S)===layer){const n=r.multiply(q.m);q.c.style.transform=n;if(deg===90)q.m=n;}};
 cubies.forEach(q=>q.c.style.transform=q.m);
 for(const r of ['rotateY(0deg)','rotateY(90deg)','rotateX(90deg)']){const k=el('div','',cube);k.className='core';k.style.transform=r;}
 const spread=n=>cubies.forEach(q=>q.c.style.transform=new DOMMatrix().translate(q.m.m41*n,q.m.m42*n,q.m.m43*n).multiply(q.m));
 const moves=Array.from({length:20},(_,i)=>[i%3,R()<.5?-1:1,R()<.5?-1:1]);
 moves.forEach(m=>turn(m,90));
 const queue=moves.reverse().map(([a,l,d])=>[a,l,-d]);
 let done=false,start;const end=()=>{if(done)return;done=true;flash('gold');intro.remove();};
 const ease=(q,n,s)=>new DOMMatrix().scale(s).translate(q.m.m41*n,q.m.m42*n,q.m.m43*n).multiply(q.m);
 // the cube strains, swells and trembles while light leaks through the cracks, then bursts
 const swell=t0=>now=>{if(done)return;const p=Math.min(1,(now-t0)/1500),k=p*p;
  for(const q of cubies){const d=Math.hypot(q.m.m41,q.m.m42,q.m.m43)/S,bulge=d&&d<1.1?.16:0,j=()=>(R()-.5)*7*k;
   q.c.style.transform=new DOMMatrix().translate(j(),j(),j()).multiply(ease(q,(.05+bulge)*k*(1+.12*Math.sin(p*38)),1+.3*k));}
  intro.style.setProperty('--leak',k);
  if(p<1)return requestAnimationFrame(swell(t0));
  intro.classList.add('boom');cubies.forEach(q=>q.c.style.transform=ease(q,6,1.3).rotate(R()*200-100,R()*200-100));setTimeout(end,330);};
 const TPS=13;let t0,at=0;
 const step=now=>{if(done)return;t0??=now;const x=(now-t0)*TPS/1000;
  while(at<Math.min(Math.floor(x),queue.length))turn(queue[at++],90);
  if(at<queue.length){turn(queue[at],90*(x-at));return requestAnimationFrame(step);}
  intro.classList.add('bloom');requestAnimationFrame(swell(performance.now()));};
 setTimeout(()=>requestAnimationFrame(step),200);intro.onclick=end;
}

/* ---- Sao băng ---- */
const sprite=col=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.2,col);r.addColorStop(1,'transparent');g.fillStyle=r;g.fillRect(0,0,64,64);return c;};
const blue=sprite('#1e90ff'),red=sprite('#ff2d55'),violet=sprite('#a855f7');
const fit=c=>{const d=Math.min(devicePixelRatio||1,1.5),w=innerWidth,h=innerHeight;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=w*d;c.height=h*d;}const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return [g,w,h];};
const streaks=Array.from({length:70},()=>({x:R(),y:R(),l:20+R()*60,v:.04+R()*.12}));
function rain(g,w,h,dt){g.lineWidth=1.2;for(const s of streaks){s.x=(s.x+s.v*dt)%1;s.y=(s.y+s.v*dt*.9)%1;const x=s.x*w,y=s.y*h,gr=g.createLinearGradient(x-s.l,y-s.l*.6,x,y);gr.addColorStop(0,'transparent');gr.addColorStop(1,'#c99bffaa');g.strokeStyle=gr;g.beginPath();g.moveTo(x-s.l,y-s.l*.6);g.lineTo(x,y);g.stroke();}}
const sky=el('canvas','starCanvas'),cv=el('canvas','cometCanvas',lobby);
let tails=[[],[]],seen=0,begin=0,prev=0,flashed=false;
function comet(g,img,trail,x,y,now){
 trail.push({x,y,t:now});while(trail.length&&now-trail[0].t>650)trail.shift();
 for(let i=1;i<trail.length;i++){const a=trail[i-1],b=trail[i],age=(now-b.t)/650,f=1-age;
  for(let j=0;j<4;j++){const k=j/4,s=4+34*f;g.globalAlpha=f*.5;g.drawImage(img,a.x+(b.x-a.x)*k-s/2,a.y+(b.y-a.y)*k-s/2,s,s);}
  for(let j=0;j<5;j++){g.globalAlpha=f*R();const s=2+R()*7,spread=8+age*55;g.drawImage(img,b.x+(R()-.5)*spread-s/2,b.y+(R()-.5)*spread-s/2,s,s);}}
 g.globalAlpha=1;g.drawImage(img,x-45,y-45,90,90);
}
function frame(now){
 requestAnimationFrame(frame);const dt=Math.min(.05,(now-prev)/1000);prev=now;
 if(!lobby.classList.contains('show')){seen=0;const [g,w,h]=fit(sky);if(!calm)rain(g,w,h,dt);return;}
 const phase=lobbyPhase==='merging'?2:1;
 if(phase!==seen){if(!seen||phase===1)tails=[[],[]];if(phase===2)tails[1]=[];seen=phase;begin=now;flashed=false;}
 const [g,w,h]=fit(cv),t=(now-begin)/1000;rain(g,w,h,dt*3);g.globalCompositeOperation='lighter';
 const ease=v=>1-Math.pow(1-Math.max(0,Math.min(1,v)),3),R0=Math.min(w,h)*.3;
 [blue,red].slice(0,phase).forEach((img,i)=>{
  const side=i?1:-1,up=ease(t/1.1),spin=ease((t-1.1)/1.9);
  const a=(i?0:Math.PI)+Math.max(0,t-1.1)*(2.2+(phase===2?spin*6:0)),r=phase===2?R0*(1-spin*spin):R0*.5;
  let x=w/2+Math.cos(a)*r,y=h/2+Math.sin(a)*r;
  if(up<1){x=w/2+side*(w*.45-(w*.45-r)*up);y=h+60+(h/2-h-60)*up;}
  if(!(phase===2&&t>3))comet(g,img,tails[i],x,y,now);
 });
 if(phase===2&&t>2.7){const p=ease((t-2.7)/1),s=Math.hypot(w,h)*2.6*p;g.globalAlpha=1;g.drawImage(violet,w/2-s/2,h/2-s/2,s,s);g.globalAlpha=Math.min(1,p*1.2);g.fillStyle='#8b2cf5';g.fillRect(0,0,w,h);g.drawImage(violet,w/2-s/2,h/2-s/2,s,s);
  if(t>3.6&&!flashed){flashed=true;flash();}}
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
}
requestAnimationFrame(frame);

/* ---- Copy code ---- */
function copyButton(after){const b=document.createElement('button');b.type='button';b.textContent='Copy code';after.after(b);
 b.onclick=async()=>{try{await navigator.clipboard.writeText(room.code);b.textContent='✓ Copied';}catch{b.textContent='Code: '+room.code;}setTimeout(()=>b.textContent='Copy code',1500);};}
copyButton($('lobbyCode'));
$('code').maxLength=4;$('code').inputMode='numeric';$('code').placeholder='4-digit code';
$('code').oninput=e=>e.target.value=e.target.value.replace(/\D/g,'');

/* ---- Settings ---- */
const open=el('button','gear',document.querySelector('header'));open.textContent='⚙ Settings';
const box=el('dialog','settings');box.innerHTML='<h2>Settings</h2>';
box.append($('timerColor').closest('.row'));
const close=el('button','',box);close.textContent='Close';close.onclick=()=>box.close();open.onclick=()=>box.showModal();
$('extras').querySelector('h2').textContent='Music';

/* ---- Tia sáng khi bấm ---- */
addEventListener('pointerdown',e=>{if(calm||!e.target.closest('button'))return;for(let i=0;i<14;i++){const s=el('span','',e.target.closest('dialog')||document.body);s.className='spark';const a=i/14*6.28;s.style.cssText=`left:${e.clientX}px;top:${e.clientY}px;--x:${Math.cos(a)*60}px;--y:${Math.sin(a)*60}px;--h:${200+R()*120}`;setTimeout(()=>s.remove(),600);}});

/* ---- Scramble trái, thống kê phải ---- */
const bench=document.createElement('div');bench.id='bench';$('practice').before(bench);bench.append($('practice'),$('session'));
const sw=document.createElement('label');sw.id='statsSwitch';sw.innerHTML='Statistics <input type="checkbox" role="switch">';$('gear').before(sw);
const tick=sw.querySelector('input'),show=()=>bench.classList.toggle('nostats',!tick.checked);
try{tick.checked=localStorage.getItem('stats')!=='0';}catch{tick.checked=true;}
show();tick.onchange=()=>{show();try{localStorage.setItem('stats',tick.checked?'1':'0');}catch{}tick.blur();};
})();
