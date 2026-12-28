(()=>{
const $=id=>document.getElementById(id),R=Math.random,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const el=(tag,id,parent=document.body)=>{const e=document.createElement(tag);if(id)e.id=id;parent.append(e);return e;};
const flash=(c='')=>{const f=el('div');f.className='flash '+c;setTimeout(()=>f.remove(),1400);};

/* ---- Intro Rubik (canvas, sharp at any screen size) ---- */
const intro=$('rintro');
if(calm)intro.remove();else{
 const cv0=el('canvas','introCanvas',intro),g=cv0.getContext('2d'),W=innerWidth,H=innerHeight,D=Math.min(devicePixelRatio||1,2);
 cv0.width=W*D;cv0.height=H*D;g.setTransform(D,0,0,D,0,0);g.lineJoin='round';
 const S=Math.min(W,H)*.13,colors=['#ff3b47','#ff8a1e','#ffffff','#ffd814','#14c25a','#1f6bff'],tiles=[];
 for(let ax=0;ax<3;ax++)for(const sg of [1,-1])for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const p=[0,0,0],n=[0,0,0];p[ax]=sg;p[(ax+1)%3]=i;p[(ax+2)%3]=j;n[ax]=sg;tiles.push({p,n,c:colors[ax*2+(sg<0)],spin:[R()-.5,R()-.5,R()-.5]});}
 const rot=(v,ax,a)=>{const r=[...v],i=(ax+1)%3,j=(ax+2)%3,c=Math.cos(a),s=Math.sin(a);r[i]=v[i]*c-v[j]*s;r[j]=v[i]*s+v[j]*c;return r;};
 const turn=(t,[ax,layer,dir],f)=>{if(Math.round(t.p[ax])!==layer)return t;const a=dir*f*Math.PI/2;return {...t,p:rot(t.p,ax,a),n:rot(t.n,ax,a)};};
 const apply=m=>tiles.forEach(t=>{const u=turn(t,m,1);t.p=u.p.map(Math.round);t.n=u.n.map(Math.round);});
 const moves=Array.from({length:20},(_,i)=>[i%3,R()<.5?-1:1,R()<.5?-1:1]);
 moves.forEach(apply);const queue=moves.reverse().map(([a,l,d])=>[a,l,-d]);
 let yaw=0,swellK=0,burst=0,t0,at=0;
 function project(v){const len=Math.hypot(...v)||1,k=swellK;let q=v.map(x=>x*(1+(2.05/len-1)*k*.75)*(1+.3*k));
  q=rot(rot(q,1,yaw),0,.5);const s=S*7/(7-q[2]);return [W/2+q[0]*s,H/2-q[1]*s,q[2]];}
 function draw(now){
  g.clearRect(0,0,W,H);
  if(swellK){const glow=g.createRadialGradient(W/2,H/2,0,W/2,H/2,S*(3+6*swellK));glow.addColorStop(0,`rgba(255,253,235,${swellK})`);glow.addColorStop(.35,`rgba(255,236,160,${swellK*.6})`);glow.addColorStop(1,'transparent');g.fillStyle=glow;g.fillRect(0,0,W,H);}
  const list=[];
  for(const tile of tiles){const t=at<queue.length?turn(tile,queue[at],Math.min(1,(now-t0)*13/1000-at)):tile;
   // local frame of this facelet: its centre sits half a unit out along the normal
   const ax=t.n.map(Math.abs).indexOf(Math.max(...t.n.map(Math.abs)));
   let centre=t.p.map((x,d)=>x+t.n[d]*.5);
  const e1=[0,0,0],e2=[0,0,0];e1[(ax+1)%3]=1;e2[(ax+2)%3]=1;
   let E1=e1,E2=e2;
   if(at<queue.length&&t!==tile){const m=queue[at],a=m[2]*Math.min(1,(now-t0)*13/1000-at)*Math.PI/2,ax0=tile.n.map(Math.abs).indexOf(1),f1=[0,0,0],f2=[0,0,0];f1[(ax0+1)%3]=1;f2[(ax0+2)%3]=1;E1=rot(f1,m[0],a);E2=rot(f2,m[0],a);}
   const quad=h=>{const out=[],cs=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let k=0;k<4;k++)for(let s=0;s<6;s++){const [x1,y1]=cs[k],[x2,y2]=cs[(k+1)%4],x=(x1+(x2-x1)*s/6)*h,y=(y1+(y2-y1)*s/6)*h;out.push(centre.map((q,d)=>q+E1[d]*x+E2[d]*y));}return out;};
   let outer=quad(.505),inner=quad(.43-.05*swellK);
   if(burst){const fly=v=>{const c=centre;let q=v.map((x,d)=>x-c[d]);q=rot(rot(q,0,tile.spin[0]*burst*9),1,tile.spin[1]*burst*9);return q.map((x,d)=>c[d]*(1+burst*(4+tile.spin[2]*3))+x);};outer=outer.map(fly);inner=inner.map(fly);}
   const P=outer.map(project);list.push({z:P.reduce((s,q)=>s+q[2],0)/P.length,P,Q:inner.map(project),c:t.c});}
  // dark plates inside the turning layer so the cube never looks hollow
  if(at<queue.length){const [ax,layer,dir]=queue[at],a=dir*Math.min(1,(now-t0)*13/1000-at)*Math.PI/2;
   for(const turned of [0,1]){const pts=[[-1.5,-1.5],[1.5,-1.5],[1.5,1.5],[-1.5,1.5]].map(([x,y])=>{const v=[0,0,0];v[ax]=layer*.5;v[(ax+1)%3]=x;v[(ax+2)%3]=y;return turned?rot(v,ax,a):v;}).map(project);
    list.push({z:pts.reduce((s,q)=>s+q[2],0)/4-.01,P:pts});}}
  const mix=(a,b)=>Math.round(a+(b-a)*swellK),gap=`rgb(${mix(10,255)},${mix(10,248)},${mix(16,214)})`;
  const path=pts=>{g.beginPath();pts.forEach(q=>g.lineTo(q[0],q[1]));g.closePath();};
  for(const f of list.sort((a,b)=>a.z-b.z)){path(f.P);g.fillStyle=g.strokeStyle=gap;g.lineWidth=1;g.shadowColor='#fff3bf';g.shadowBlur=swellK*14;g.fill();g.stroke();g.shadowBlur=0;
   if(f.Q){path(f.Q);g.fillStyle=g.strokeStyle=f.c;g.lineWidth=S*.07;g.fill();g.stroke();}}
 }
 let done=false,start,swellAt,burstAt;const end=()=>{if(done)return;done=true;flash('gold');intro.remove();};intro.onclick=end;
 function step(now){if(done)return;start??=now;t0??=now+150;yaw=-.75+(now-start)*.0005;
  const x=Math.max(0,(now-t0)*13/1000);
  while(at<Math.min(Math.floor(x),queue.length))apply(queue[at++]);
  if(at>=queue.length){swellAt??=now;const p=Math.min(1,(now-swellAt)/1300);swellK=p*p*(1+.06*Math.sin(p*45));yaw+=(Math.random()-.5)*.05*p*p;
   if(p===1){burstAt??=now;burst=Math.min(1,(now-burstAt)/260);if(burst===1)return end();}}
  draw(Math.max(now,t0));requestAnimationFrame(step);}
 requestAnimationFrame(step);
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
