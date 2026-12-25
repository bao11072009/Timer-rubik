
const express = require('express');
const http = require('http');
const {Server} = require('socket.io');
const crypto = require('crypto');
const app = express(), server = http.createServer(app), io = new Server(server);
app.use(express.static('public'));
const rooms = new Map();
const moves = ['U','D','L','R','F','B'];
const axis = {U:0,D:0,L:1,R:1,F:2,B:2};
function scramble() {
  let out=[], last=-1, prev=-1;
  while(out.length<20){
    let m=moves[crypto.randomInt(6)], a=axis[m];
    if(a===last || (a===prev && a===last)) continue;
    out.push(m+['',"'",'2'][crypto.randomInt(3)]);
    prev=last; last=a;
  }
  return out.join(' ');
}
function snapshot(r){
  return {code:r.code, round:r.round, scramble:r.scramble,
    host:r.host, players:[...r.players.values()]};
}
function publish(r){io.to(r.code).emit('room',snapshot(r));}
function leave(s){
  const code=s.data.room, r=rooms.get(code);
  if(!r) return;
  r.players.delete(s.id); if(r.host===s.id) r.host=r.players.keys().next().value; s.leave(code); s.data.room=null;
  if(!r.players.size) rooms.delete(code); else publish(r);
}
io.on('connection',s=>{
  s.on('join',({code,name},ack)=>{
    if(typeof ack!=='function') return;
    name=String(name||'Cuber').trim().slice(0,20)||'Cuber';
    code=String(code||'').trim().toUpperCase();
    let r;
    if(!code){
      do {code=crypto.randomBytes(3).toString('hex').toUpperCase();} while(rooms.has(code));
      r={code,round:1,scramble:scramble(),players:new Map(),host:s.id};
      rooms.set(code,r);
    } else {r=rooms.get(code); if(!r) return ack({error:'Room not found'});}
    if(r.players.size>=8) return ack({error:'Room full'});
    leave(s); s.join(code); s.data.room=code;
    r.players.set(s.id,{id:s.id,name,ms:null,score:0});
    ack({ok:true,code}); publish(r);
  });
  s.on('leave',()=>leave(s));
  s.on('result',({round,ms})=>{
    const r=rooms.get(s.data.room), p=r?.players.get(s.id);
    if(!p || round!==r.round || p.ms!==null || !Number.isFinite(ms) || ms<0 || ms>3600000) return;
    p.ms=Math.round(ms); p.score++;
    publish(r);
  });
  s.on('next',()=>{
    const r=rooms.get(s.data.room);
    if(!r || r.host!==s.id) return;
    r.round++; r.scramble=scramble();
    for(const p of r.players.values()) p.ms=null;
    publish(r);
  });
  s.on('disconnect',()=>{
    const r=rooms.get(s.data.room);
    leave(s);
  });
});
server.listen(process.env.PORT||3000,()=>console.log('CubeArena: http://localhost:'+(process.env.PORT||3000)));
