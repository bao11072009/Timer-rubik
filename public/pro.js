(()=>{
const $=id=>document.getElementById(id);
const make=(tag,cls,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;};
const board=$('proBoard'),arena=$('arena'),cube=$('myCube'),scr=$('arenaScramble');
const box=make('div','proScramble');$('arenaPad').after(box);
const times=new Map();let code='',seen='',myTurn=false,mine=null;
const fmt=ms=>{const s=ms/1000;return s<60?s.toFixed(2):Math.floor(s/60)+':'+(s%60).toFixed(2).padStart(5,'0');};
const median=a=>{if(!a?.length)return '—';const v=Object.values(a).sort((x,y)=>x-y),n=v.length;return fmt((v[(n-1)>>1]+v[n>>1])/2);};
function side(p,i,r){
 const d=make('div','side'+(i?' right':'')+(!r.event&&!r.finished&&r.players[r.turn]?.id===p?.id?' turn':''));
 const med=make('div','med');med.append(make('small','','MEDIAN'),make('b','',median(p&&times.get(p.id)&&Object.values(times.get(p.id)))));
 const time=make('div','time',p&&p.ms!==null?fmt(p.ms):'0.00');if(!i)mine=time;
 const sets=make('div','sets');sets.append(make('small','','SETS'),make('b','',p?.sets||0));
 d.append(med,time,make('div','who',p?.name||'…'),sets,make('div','pts',p?.points||0));return d;
}
socket.on('room',r=>{
 if(r.mode!=='pro'){if(box.contains(cube))$('myTime').before(cube);box.hidden=true;arena.querySelector('.arena-title').after(scr);return;}
 box.hidden=false;box.append(cube,scr);
 if(code!==r.code||r.round===1){code=r.code;times.clear();seen='';}
 if(r.event)for(const p of r.players)if(p.ms!==null){if(!times.has(p.id))times.set(p.id,{});times.get(p.id)[r.event.round]=p.ms;}
 const me=r.players.find(p=>p.id===socket.id),op=r.players.find(p=>p.id!==socket.id);
 myTurn=!r.event&&r.players[r.turn]?.id===socket.id;
 const bar=make('div','scorebar');bar.append(side(me,0,r),side(op,1,r));
 board.replaceChildren(bar,make('div','caption',`Room ${r.code} - Set ${r.set} - First to ${r.target} sets`));
 const key=r.code+':'+r.event?.round;
 if(r.event?.perfect&&seen!==key){seen=key;sword(r.players.find(p=>p.id===r.event.winner)?.name);}
});
new MutationObserver(()=>{if(myTurn&&mine)mine.textContent=$('arenaClock').textContent;}).observe($('arenaClock'),{childList:true});
new MutationObserver(()=>{if(scr.firstElementChild||!scr.textContent)return;
 scr.replaceChildren(...scr.textContent.split(' ').flatMap((m,i)=>{const s=make('span','move',m);s.style.animationDelay=i*35+'ms';return [s,' '];}));
}).observe(scr,{childList:true});
function bolts(c){const w=c.width=innerWidth,h=c.height=innerHeight,g=c.getContext('2d'),t0=performance.now();
 function bolt(x1,y1,x2,y2,d,width){let pts=[[x1,y1],[x2,y2]];for(;d>4;d/=2)pts=pts.flatMap((p,i)=>{const q=pts[i+1];return q?[p,[(p[0]+q[0])/2+(Math.random()-.5)*d,(p[1]+q[1])/2+(Math.random()-.5)*d]]:[p];});
  g.beginPath();pts.forEach(p=>g.lineTo(...p));g.shadowColor='#4cc9ff';g.shadowBlur=25;g.strokeStyle='#7dd3fc';g.lineWidth=width*2.5;g.stroke();g.strokeStyle='#fff';g.lineWidth=width;g.stroke();}
 (function tick(now){const t=(now-t0)/1000;if(!c.isConnected||t>3.3)return g.clearRect(0,0,w,h);requestAnimationFrame(tick);g.clearRect(0,0,w,h);
  if(t<1.7)return;g.globalAlpha=Math.min(1,(3.3-t)*1.5)*(.6+Math.random()*.4);
  if(t<2.4){const y=h*Math.min(1,(t-1.7)/.35);bolt(w/2,0,w/2,y,160,4);}
  if(t>2.1){const reach=Math.min(1,(t-2.1)/.3);for(const s of [-1,1])for(let i=0;i<4;i++)bolt(w/2,h-8,w/2+s*reach*w*(.5-i*.06),h-10-i*h*.14*reach,140,3-i*.5);}
 })(t0);}
function sword(name){
 const o=make('div','perfect');
 o.innerHTML=`<svg class="sword" viewBox="0 0 120 420"><defs><linearGradient id="blade" x1="0" x2="1"><stop stop-color="#7dd3fc"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#818cf8"/></linearGradient></defs><path d="M60 0L82 55V300H38V55Z" fill="url(#blade)"/><path d="M60 25V295" stroke="#60a5fa" stroke-width="4"/><path d="M5 290Q60 325 115 290L108 322Q60 345 12 322Z" fill="#fbbf24"/><rect x="48" y="325" width="24" height="65" rx="6" fill="#4c1d95"/><circle cx="60" cy="402" r="16" fill="#fbbf24"/></svg><canvas class="bolts"></canvas><div class="slam"></div><h1>PERFECT ROUND</h1><p></p>`;
 o.querySelector('p').textContent=name||'';document.body.append(o);setTimeout(()=>o.remove(),4300);window.sfx?.('sword');setTimeout(()=>window.sfx?.('thunder'),2000);bolts(o.querySelector('.bolts'));
}
})();
