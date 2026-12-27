// Background music and sound effects, generated with Web Audio (no audio files)
(()=>{
const $=id=>document.getElementById(id);let ac,pad,fxBus,noise,chord=0;
const on={music:true,sfx:true};try{for(const k in on)on[k]=localStorage.getItem('snd-'+k)!=='0';}catch{}
function tone(f,dur,vol,type='sine',delay=0,end=f,out=fxBus,attack=.01){const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(out);o.start(t);o.stop(t+dur);}
function hiss(dur,vol,from,to,delay=0){const t=ac.currentTime+delay,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;f.type='lowpass';f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f).connect(g).connect(fxBus);s.start(t);s.stop(t+dur);}
const lib={click:()=>tone(880,.08,.12,'triangle',0,1320),ready:()=>tone(660,.12,.15),stop:()=>{tone(784,.15,.18);tone(1175,.3,.15,'sine',.09);},
 boom:()=>{hiss(1.1,.55,2500,80);tone(110,.5,.3,'sine',0,40);},rise:()=>tone(300,.7,.04,'sine',0,1100),splat:()=>{hiss(.35,.7,3500,200);tone(160,.2,.3,'sine',0,50);},
 match:()=>{hiss(1.4,.25,200,6000);[523,659,784,1047].forEach((f,i)=>tone(f,.5,.12,'triangle',1.8+i*.12));},
 sword:()=>{hiss(.5,.25,800,9000);tone(1400,1.2,.1,'triangle',.3,1900);},thunder:()=>{hiss(.15,.9,12000,3000);hiss(2,.8,900,50,.05);tone(70,1.2,.4,'sine',0,30);}};
window.sfx=n=>{if(ac&&on.sfx)lib[n]?.();};
const chords=[[130.8,196,329.6,493.9],[110,164.8,261.6,392],[87.3,174.6,261.6,329.6],[98,196,293.7,440]];
function music(){const playing=$('vinylBar')?.classList.contains('playing');
 if(on.music&&!playing&&!document.hidden){const n=chords[chord++%4];n.forEach(f=>tone(f,7,.035,'sine',0,f,pad,2.5));for(let i=0;i<3;i++)tone(n[1+i]*2,1.6,.025,'triangle',1+i*1.7,n[1+i]*2,pad,.05);}}
function unlock(){if(ac){ac.resume();return;}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();pad=ac.createGain();fxBus=ac.createGain();pad.connect(ac.destination);fxBus.connect(ac.destination);
 noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;music();setInterval(music,6000);}
addEventListener('pointerdown',unlock);addEventListener('keydown',unlock);
addEventListener('click',e=>{if(e.target.closest('button'))sfx('click');});
let wasReady=false,wasRunning=false;
new MutationObserver(()=>{const r=$('clock').classList.contains('ready')||$('arenaClock').classList.contains('ready'),run=document.body.classList.contains('running');
 if(r&&!wasReady)sfx('ready');if(wasRunning&&!run)sfx('stop');wasReady=r;wasRunning=run;}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
let matched='';socket.on('room',r=>{if(r.players.length<2)matched='';else if(matched!==r.code){matched=r.code;sfx('match');}});
const row=document.createElement('div');row.className='row';
for(const [k,label] of [['music','Background music'],['sfx','Sound effects']]){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=on[k];
 i.onchange=()=>{on[k]=i.checked;try{localStorage.setItem('snd-'+k,i.checked?'1':'0');}catch{}if(k==='music'&&ac)pad.gain.value=i.checked?1:0;};l.append(i,' '+label);row.append(l);}
$('settings').querySelector('h2').after(row);
})();
