const express=require('express'),http=require('http'),{Server}=require('socket.io'),crypto=require('crypto');
const app=express(),server=http.createServer(app),io=new Server(server);app.use(express.static('public'));
const rooms=new Map(),moves=['U','D','L','R','F','B'],axis=[0,0,1,1,2,2];
function scramble(){let a=[],last=-1;while(a.length<20){let i=crypto.randomInt(6);if(axis[i]===last)continue;a.push(moves[i]+['',"'",'2'][crypto.randomInt(3)]);last=axis[i];}return a.join(' ');}
function snap(r){return {code:r.code,round:r.round,scramble:r.scramble,host:r.host,players:[...r.players.values()],finished:r.finished,winner:r.winner,event:r.event};}
function publish(r){io.to(r.code).emit('room',snap(r));}
function advance(r){r.round++;r.scramble=scramble();r.event=null;for(const p of r.players.values())p.ms=null;publish(r);}
function schedule(r){clearTimeout(r.timer);const round=r.round;r.timer=setTimeout(()=>{if(rooms.get(r.code)===r && r.round===round && r.event && !r.finished && r.players.size===2)advance(r);},4500);}
function leave(s){let r=rooms.get(s.data.room);if(!r)return;r.players.delete(s.id);s.leave(r.code);s.data.room=null;if(!r.players.size){rooms.delete(r.code);return;}if(r.host===s.id)r.host=r.players.keys().next().value;clearTimeout(r.timer);r.finished=false;r.winner=null;r.event=null;for(const p of r.players.values())p.ms=null;publish(r);}
io.on('connection',s=>{
 s.on('join',({code,name}={},ack)=>{if(typeof ack!=='function')return;name=String(name||'').trim().slice(0,20);if(!name)return ack({error:'Enter your player name'});code=String(code||'').trim().toUpperCase();let r;
 if(code){r=rooms.get(code);if(!r)return ack({error:'Room not found'});if(r.players.size>=2||r.finished)return ack({error:'Room full'});if([...r.players.values()].some(p=>p.name.toLowerCase()===name.toLowerCase()))return ack({error:'Name already in use'});}
 else{do{code=crypto.randomBytes(3).toString('hex').toUpperCase();}while(rooms.has(code));r={code,round:1,scramble:scramble(),players:new Map(),host:s.id,finished:false,winner:null,event:null};rooms.set(code,r);}
 leave(s);s.join(code);s.data.room=code;r.players.set(s.id,{id:s.id,name,ms:null,elo:100});ack({ok:true,code});publish(r);
 });
 s.on('leave',()=>leave(s));s.on('disconnect',()=>leave(s));
 s.on('result',({round,ms}={})=>{let r=rooms.get(s.data.room),p=r?.players.get(s.id);if(!p||r.finished||r.players.size!==2||round!==r.round||p.ms!==null||!Number.isFinite(ms)||ms<0||ms>3600000)return;p.ms=Math.round(ms);
 let [a,b]=r.players.values();if(a.ms!==null&&b.ms!==null){if(a.ms!==b.ms){let w=a.ms<b.ms?a:b,l=w===a?b:a;let transfer=Math.min(10,l.elo);l.elo-=transfer;w.elo+=transfer;r.event={round:r.round,winner:w.id,loser:l.id,transfer};if(l.elo===0){r.finished=true;r.winner=w.id;}}else r.event={round:r.round,tie:true};}if(r.event&&!r.finished)schedule(r);publish(r);
 });
 s.on('next',()=>{let r=rooms.get(s.data.room);if(!r||r.host!==s.id||r.players.size!==2)return;if(!r.finished)return;clearTimeout(r.timer);for(let p of r.players.values())p.elo=100;r.finished=false;r.winner=null;advance(r);});
});
server.listen(process.env.PORT||3000,'0.0.0.0');
