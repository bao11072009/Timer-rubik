// Canvas-only effects: rocket trails and radial sparks, or a thrown tomato and splatter.
window.arenaEffects=(()=>{
 const c=document.getElementById('celebrate'),ctx=c.getContext('2d');let raf=0;
 const rand=(a,b)=>a+Math.random()*(b-a);
 function play(won,match){
  cancelAnimationFrame(raf);let w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,2);c.width=w*d;c.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let start=performance.now(),prev=0,particles=[],rockets=[],splats=[],duration=won?(match?4300:2600):2100;
  const palette=['#ffcf65','#ff527d','#7dbaff','#c69bff','#72ffd4','#fff0b0'];
  if(won)for(let i=0;i<(match?12:7);i++)rockets.push({x:rand(.12,.88)*w,y:rand(.15,.48)*h,delay:i*190,flight:rand(550,800),color:palette[i%palette.length],done:false});
  function spark(x,y,vx,vy,color,life,size,gravity){particles.push({x,y,vx,vy,color,life,max:life,size,gravity,trail:[]});}
  function burst(r){for(let i=0;i<95;i++){let a=rand(0,Math.PI*2),v=rand(55,250);spark(r.x,r.y,Math.cos(a)*v,Math.sin(a)*v,r.color,rand(.65,1.5),rand(1,3),95);}}
  function splat(x,y){let points=[];for(let i=0;i<30;i++){let a=i*Math.PI*2/30,r=rand(35,95);points.push([Math.cos(a)*r,Math.sin(a)*r*.8]);}splats.push({x,y,points,age:0});for(let i=0;i<100;i++){let a=rand(0,Math.PI*2),v=rand(50,340);spark(x,y,Math.cos(a)*v,Math.sin(a)*v,['#e53525','#ff6240','#a51b19','#ff9470'][i%4],rand(.5,1.4),rand(2,9),260);}}
  let impact=false;
  function tomato(x,y,r){let g=ctx.createRadialGradient(x-r*.35,y-r*.4,1,x,y,r);g.addColorStop(0,'#ff9574');g.addColorStop(.45,'#f13e2d');g.addColorStop(1,'#9b171b');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,r,r*.88,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#388a40';ctx.beginPath();for(let i=0;i<10;i++){let a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.14:r*.47;ctx.lineTo(x+Math.cos(a)*rr,y-r*.65+Math.sin(a)*rr);}ctx.closePath();ctx.fill();}
  function tick(now){let t=now-start,dt=Math.min(.04,(t-prev)/1000||.016);prev=t;ctx.clearRect(0,0,w,h);
   if(won){for(let r of rockets){let u=(t-r.delay)/r.flight;if(u<0)continue;if(u<1){let x=r.x+Math.sin(u*2)*12,y=h+(r.y-h)*(1-(1-u)**2);ctx.fillStyle='#fff1bd';ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill();for(let j=0;j<3;j++)spark(x,y,rand(-25,25),rand(30,100),'#ffb85b',.35,2,80);}else if(!r.done){r.done=true;burst(r);}}}
   else if(t<420){let u=t/420;tomato(w*(.12+.38*u),h*(.8-.3*u)-Math.sin(u*Math.PI)*h*.2,20+100*u);}else if(!impact){impact=true;splat(w*.5,h*.5);}
   for(let s of splats){s.age+=dt;ctx.save();ctx.globalAlpha=Math.max(0,1-s.age/1.7);ctx.translate(s.x,s.y);ctx.fillStyle='#d92b20';ctx.beginPath();s.points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.fill();ctx.fillStyle='#ff7952';ctx.beginPath();ctx.ellipse(-10,-8,24,14,-.3,0,7);ctx.fill();ctx.restore();}
   particles=particles.filter(p=>p.life>0);for(let p of particles){let ox=p.x,oy=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.gravity*dt;p.vx*=.99;p.life-=dt;ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.strokeStyle=p.color;ctx.lineWidth=p.size;ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size*.65,0,7);ctx.fill();}ctx.globalAlpha=1;
   if(t<duration)raf=requestAnimationFrame(tick);else ctx.clearRect(0,0,w,h);
  }raf=requestAnimationFrame(tick);
  let me=document.querySelector('#arena .fighter'),op=document.querySelector('#arena .enemy');for(let el of [me,op])if(el){el.classList.remove('win','loss');void el.offsetWidth;el.classList.add((el===me)===won?'win':'loss');}
 }
 return {play};
})();
