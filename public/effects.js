// Fireworks (win) and a tomato hitting the glass (loss)
window.arenaEffects=(()=>{
 const c=document.getElementById('celebrate'),g=c.getContext('2d');let raf=0;
 const R=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2;
 function dot(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}
 function play(won,match){
  if(match){const last=!!won;setTimeout(()=>{const wait=document.querySelector('.perfect')?4300:0;setTimeout(()=>{finale(last);if(last)show(true,true);},wait);});return;}
  show(won,false);
 }
 function finale(won){const o=document.createElement('div');o.className='finale '+(won?'victory':'defeat');o.innerHTML=won?'<h1>VICTORY</h1>':'<h1>DEFEAT</h1><p>PRACTICE MORE</p>';document.body.append(o);window.sfx?.(won?'win':'lose');setTimeout(()=>o.remove(),5500);}
 function show(won,match){
  cancelAnimationFrame(raf);const w=innerWidth,h=innerHeight;c.width=w;c.height=h;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const start=performance.now(),dur=won?(match?5200:3400):3000;let prev=start,parts=[],drops=[],hit=false;
  const shells=Array.from({length:match?11:6},(_,i)=>({x:R(.12,.88)*w,y:R(.12,.45)*h,at:i*330,hue:R(0,360),up:R(700,950),done:false,whistle:false}));
  function burst(s){const big=Math.min(w,h)*.55;
   for(let i=0;i<170;i++){const a=R(0,TAU),z=R(-1,1),v=big*Math.sqrt(1-z*z)*R(.85,1.05);parts.push({x:s.x,y:s.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:R(1.1,1.9),age:0,hue:s.hue+R(-12,12)});}}
  function splat(){const k=Math.min(w,h)/700,x=w/2,y=h*.42;
   for(let i=0;i<230;i++){const a=R(0,TAU),d=i<90?R(0,75):60+Math.pow(Math.random(),2.5)*330;drops.push({x:x+Math.cos(a)*d*k,y:y+Math.sin(a)*d*k,r:(i<90?R(15,42):R(2,13)*(1-d/500))*k,v:i%9?0:R(15,90),top:0,light:R(24,40),seed:i%17===0});}
   for(const d of drops)d.top=d.y;}
  function tick(now){const t=now-start,dt=Math.min(.033,(now-prev)/1000);prev=now;
   if(won){g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,.2)';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';
    for(const s of shells){const u=(t-s.at)/s.up;if(u<0||s.done)continue;if(!s.whistle){s.whistle=true;}
     if(u<1)dot(s.x+R(-1.5,1.5),h-(h-s.y)*(1-(1-u)*(1-u)),2,'#ffd9a0');else{s.done=true;burst(s);const f=g.createRadialGradient(s.x,s.y,0,s.x,s.y,220);f.addColorStop(0,`hsla(${s.hue},100%,80%,.7)`);f.addColorStop(1,'transparent');g.fillStyle=f;g.fillRect(s.x-220,s.y-220,440,440);}}
    for(const p of parts){p.age+=dt;const drag=Math.exp(-2.1*dt);p.vx*=drag;p.vy=p.vy*drag+75*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const f=1-p.age/p.life;if(f<=0)continue;if(f<.35&&Math.random()<.4)continue;dot(p.x,p.y,.6+1.5*f,`hsla(${p.hue},100%,${55+40*f*f}%,${f})`);}
    parts=parts.filter(p=>p.age<p.life);
   }else{g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);
    const u=t/380;
    if(u<1){for(let j=5;j>=0;j--){const v=Math.max(0,u-j*.035),x=w*(.95-.45*v),y=h*(1.05-.63*v)-Math.sin(v*Math.PI)*h*.15,r=14+75*v*v;g.globalAlpha=j?.12:1;const gr=g.createRadialGradient(x-r*.35,y-r*.35,r*.05,x,y,r);gr.addColorStop(0,'#ff8a6a');gr.addColorStop(.5,'#c9170f');gr.addColorStop(1,'#4d0503');dot(x,y,r,gr);}g.globalAlpha=1;}
    else{if(!hit){hit=true;splat();}
     const fade=Math.min(1,(dur-t)/700);
     for(const d of drops){d.y+=d.v*dt;d.v*=.985;g.globalAlpha=.9*fade;
      if(d.v>1){g.strokeStyle=`hsl(4,85%,${d.light-6}%)`;g.lineWidth=d.r*.8;g.lineCap='round';g.beginPath();g.moveTo(d.x,d.top);g.lineTo(d.x,d.y);g.stroke();}
      dot(d.x,d.y,d.r,`hsl(${d.light/9},88%,${d.light}%)`);g.globalAlpha=.35*fade;dot(d.x-d.r*.3,d.y-d.r*.35,d.r*.22,'#ffd0c0');if(d.seed){g.globalAlpha=fade;dot(d.x+d.r*.2,d.y,3,'#f3d58a');}}
     g.globalAlpha=1;}
   }
   if(t<dur)raf=requestAnimationFrame(tick);else g.clearRect(0,0,w,h);
  }
  raf=requestAnimationFrame(tick);
  const me=document.querySelector('#arena .fighter'),op=document.querySelector('#arena .enemy');for(const e of [me,op]){e.classList.remove('win','loss');void e.offsetWidth;e.classList.add((e===me)===won?'win':'loss');}
 }
 return {play};
})();
