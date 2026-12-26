const express=require('express'),http=require('http'),{Server}=require('socket.io'),crypto=require('crypto');
const app=express(),server=http.createServer(app),io=new Server(server);app.use(express.static('public'));
// Optional relay supplied by the deployment owner. No credentials in the repository.
app.get('/camera-config',(req,res)=>{let iceServers=[{urls:'stun:stun.l.google.com:19302'}];
 if(process.env.TURN_URL && process.env.TURN_USERNAME && process.env.TURN_PASSWORD){iceServers.push({urls:process.env.TURN_URL.split(',').map(s=>s.trim()),username:process.env.TURN_USERNAME,credential:process.env.TURN_PASSWORD});}
 res.set('Cache-Control','no-store').json({iceServers});});
const rooms=new Map(),moves=['U','D','L','R','F','B'],axis=[0,0,1,1,2,2];
function scramble(){let a=[],last=-1;while(a.length<20){let i=crypto.randomInt(6);if(axis[i]===last)continue;a.push(moves[i]+['',"'",'2'][crypto.randomInt(3)]);last=axis[i];}return a.join(' ');}
function snap(r){return {code:r.code,round:r.round,scramble:r.scramble,host:r.host,players:[...r.players.values()],finished:r.finished,winner:r.winner,event:r.event,mode:r.mode,target:r.target,set:r.set,turn:r.turn,track:r.track,music:r.music||null,serverNow:Date.now()};}
function publish(r){io.to(r.code).emit('room',snap(r));}
function advance(r){r.round++;r.scramble=scramble();r.event=null;r.turn=r.round%2===1?0:1;for(const p of r.players.values())p.ms=null;publish(r);}
function schedule(r){clearTimeout(r.timer);r.timer=setTimeout(()=>{if(rooms.get(r.code)===r&&r.event&&!r.finished&&r.players.size===2)advance(r);},4500);}
function leave(s){let r=rooms.get(s.data.room);if(!r)return;r.players.delete(s.id);s.leave(r.code);s.data.room=null;clearTimeout(r.timer);if(!r.players.size){rooms.delete(r.code);return;}r.music=null;r.track=null;r.host=r.players.keys().next().value;r.finished=false;r.winner=null;r.event=null;r.round=1;r.set=1;r.turn=0;r.scramble=scramble();for(const p of r.players.values()){p.ms=null;p.elo=100;p.points=0;p.sets=0;}publish(r);}
io.on('connection',s=>{
 s.on('join',({code,name,mode,target}={},ack)=>{if(typeof ack!=='function')return;name=String(name||'').trim().slice(0,20);if(!name)return ack({error:'Enter your player name'});code=String(code||'').trim().toUpperCase();let r;
 if(code){r=rooms.get(code);if(!r)return ack({error:'Room not found'});if(r.players.size>=2)return ack({error:'Room full'});if([...r.players.values()].some(p=>p.name.toLowerCase()===name.toLowerCase()))return ack({error:'Name already in use'});}
 else{do{code=crypto.randomBytes(3).toString('hex').toUpperCase();}while(rooms.has(code));r={code,round:1,scramble:scramble(),players:new Map(),host:s.id,finished:false,winner:null,event:null,mode:mode==='pro'?'pro':'solo',target:Number(target)===5?5:3,set:1,turn:0,track:null,music:null,musicRev:0};rooms.set(code,r);}
 leave(s);s.join(code);s.data.room=code;r.players.set(s.id,{id:s.id,name,ms:null,elo:100,points:0,sets:0});ack({ok:true,code});publish(r);
 });
 s.on('leave',()=>leave(s));s.on('disconnect',()=>leave(s));
 s.on('result',({round,ms}={})=>{let r=rooms.get(s.data.room),p=r?.players.get(s.id);if(!p||r.finished||r.event||r.players.size!==2||round!==r.round||p.ms!==null||!Number.isFinite(ms)||ms<0||ms>3600000)return;
 if(r.mode==='pro'&&r.turn!==[...r.players.keys()].indexOf(s.id))return;
 p.ms=Math.round(ms);let [a,b]=r.players.values();if(a.ms!==null&&b.ms!==null){if(a.ms===b.ms)r.event={round:r.round,tie:true};else{let w=a.ms<b.ms?a:b,l=w===a?b:a;let transfer=0,setWon=false;if(r.mode==='solo'){transfer=Math.min(10,l.elo);l.elo-=transfer;w.elo+=transfer;if(!l.elo)r.finished=true;}else{w.points++;if(w.points===3){w.sets++;setWon=true;if(w.sets>=r.target)r.finished=true;else{r.set++;a.points=0;b.points=0;}}}r.event={round:r.round,winner:w.id,loser:l.id,transfer,setWon};if(r.finished)r.winner=w.id;}if(!r.finished)schedule(r);}else if(r.mode==='pro'){r.turn=1-r.turn;}publish(r);
 });
 s.on('next',()=>{let r=rooms.get(s.data.room);if(!r||r.host!==s.id||r.players.size!==2||!r.finished)return;for(let p of r.players.values()){p.elo=100;p.points=0;p.sets=0;}r.set=1;r.finished=false;r.winner=null;advance(r);});
 s.on('music',data=>{let r=rooms.get(s.data.room);if(!r||!r.players.has(s.id)||!data||typeof data!=='object')return;const now=Date.now(),a=data.action;let m=r.music;
 if(a==='load'){if(typeof data.id!=='string'||!/^[a-zA-Z0-9_-]{11}$/.test(data.id))return;m={id:data.id,pos:0,playing:true,at:now};}
 else if(a==='seek'&&m&&Number.isFinite(data.pos)&&data.pos>=0&&data.pos<=86400){m={...m,pos:data.pos,at:now};}
 else if(a==='stop'){r.music=null;r.musicRev++;publish(r);return;}
 else if(m&&(a==='play'||a==='pause')){const pos=m.pos+(m.playing?(now-m.at)/1000:0);m={id:m.id,pos:Math.max(0,pos),playing:a==='play',at:now};}
 else return;
 r.music={...m,rev:++r.musicRev};publish(r);
 });
 s.on('voice',data=>{let r=rooms.get(s.data.room);if(!r||r.mode!=='pro'||r.players.size!==2||!r.players.has(s.id)||!data||!['ready','ack','off','offer','answer','ice'].includes(data.type))return;let other=[...r.players.keys()].find(id=>id!==s.id);if(other)io.to(other).emit('voice',data);});
 s.on('signal',data=>{let r=rooms.get(s.data.room);if(!r||r.mode!=='pro'||!data||typeof data!=='object')return;let other=[...r.players.keys()].find(id=>id!==s.id);if(other)io.to(other).emit('signal',data);});
});server.listen(process.env.PORT||3000,'0.0.0.0');
