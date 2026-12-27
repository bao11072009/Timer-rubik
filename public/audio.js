// Background music and sound effects, generated with Web Audio (no audio files)
(()=>{
const $=id=>document.getElementById(id);let ac,pad,fxBus,noise,chord=0;
const on={music:true,sfx:true};try{for(const k in on)on[k]=localStorage.getItem('snd-'+k)!=='0';}catch{}
function tone(f,dur,vol,type='sine',delay=0,end=f,out=fxBus,attack=.01){const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(out);o.start(t);o.stop(t+dur);}
function hiss(dur,vol,from,to,delay=0){const t=ac.currentTime+delay,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;f.type='lowpass';f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f).connect(g).connect(fxBus);s.start(t);s.stop(t+dur);}
const lib={click:()=>tone(880,.08,.12,'triangle',0,1320),ready:()=>tone(660,.12,.15),stop:()=>{tone(784,.15,.18);tone(1175,.3,.15,'sine',.09);},
 win:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,1.4,.14,'triangle',i*.14)),lose:()=>[392,330,262,196].forEach((f,i)=>tone(f,1.1,.14,'sine',i*.3)),
 match:()=>{hiss(1.4,.25,200,6000);[523,659,784,1047].forEach((f,i)=>tone(f,.5,.12,'triangle',1.8+i*.12));},
 sword:()=>{hiss(.5,.25,800,9000);tone(1400,1.2,.1,'triangle',.3,1900);},thunder:()=>{hiss(.15,.9,12000,3000);hiss(2,.8,900,50,.05);tone(70,1.2,.4,'sine',0,30);}};
const linked=()=>$('vinylBar')?.classList.contains('playing');
window.sfx=n=>{if(ac&&on.sfx&&!linked())lib[n]?.();};
// Original calm piano. If public/music.mp3 exists, that file is played instead.
const file=new Audio('/music.mp3');file.loop=true;file.volume=.35;let hasFile=false;file.oncanplaythrough=()=>hasFile=true;
const scale=[261.6,293.7,329.6,392,440,523.3,587.3,659.3];let at=2,wait=0;
function piano(f,delay,vol){for(const [m,v] of [[1,1],[2,.25],[3,.08]])tone(f*m,3.2,vol*v,'sine',delay,f*m,pad,.02);}
function music(){const quiet=!on.music||linked()||document.hidden;pad.gain.value=quiet?0:1;
 if(hasFile){quiet?file.pause():file.paused&&file.play().catch(()=>{});return;}
 if(quiet||--wait>0)return;wait=4;
 if(chord++%2===0)piano([130.8,110,174.6,146.8][(chord>>1)%4],0,.06);
 for(let i=0;i<3;i++){at=Math.max(0,Math.min(7,at+Math.floor(Math.random()*5)-2));if(Math.random()<.8)piano(scale[at],i*1.1+Math.random()*.25,.05);}}
function unlock(){if(ac){ac.resume();return;}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();pad=ac.createGain();fxBus=ac.createGain();pad.connect(ac.destination);fxBus.connect(ac.destination);
 noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;setInterval(music,1000);}
addEventListener('pointerdown',unlock);addEventListener('keydown',unlock);
addEventListener('click',e=>{if(e.target.closest('button'))sfx('click');});
let wasReady=false,wasRunning=false;
new MutationObserver(()=>{const r=$('clock').classList.contains('ready')||$('arenaClock').classList.contains('ready'),run=document.body.classList.contains('running');
 if(r&&!wasReady)sfx('ready');if(wasRunning&&!run)sfx('stop');wasReady=r;wasRunning=run;}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
let matched='';socket.on('room',r=>{if(r.players.length<2)matched='';else if(matched!==r.code){matched=r.code;sfx('match');}});
const row=document.createElement('div');row.className='row';
for(const [k,label] of [['music','Background music'],['sfx','Sound effects']]){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=on[k];
 i.onchange=()=>{on[k]=i.checked;try{localStorage.setItem('snd-'+k,i.checked?'1':'0');}catch{}if(k==='music'&&ac){pad.gain.value=i.checked?1:0;if(!i.checked)file.pause();}};l.append(i,' '+label);row.append(l);}
$('settings').querySelector('h2').after(row);
})();
