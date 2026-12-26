// Independent, opt-in voice call for Professional rooms.
(()=>{
 const section=document.createElement('div');section.id='voiceSection';
 section.innerHTML='<h3>Voice chat</h3><div class="row"><button id="voiceOn">Enable mic</button><button id="voiceMute" disabled>Mute mic</button><button id="voiceOff" disabled>Disconnect mic</button><button id="voiceListen">Enable opponent audio</button></div><p id="voiceStatus" role="status">Mic off</p><audio id="voiceAudio" autoplay playsinline></audio>';
 $('arena').prepend(section);
 section.style.order='0'; section.style.padding='10px'; section.style.border='1px solid #55477d'; section.style.borderRadius='12px';
 const el=id=>document.getElementById(id), status=t=>el('voiceStatus').textContent=t;
 let mic=null,peer=null,ready=false,gen=0,roomCode='',pending=[],chain=Promise.resolve(),busy=false;
 const send=data=>socket.emit('voice',data);
 function closePeer(){if(peer){peer.onicecandidate=null;peer.ontrack=null;peer.onconnectionstatechange=null;peer.close();peer=null;}pending=[];el('voiceAudio').srcObject=null;}
 function stop(notify=true){gen++;if(notify&&mic&&socket.connected)send({type:'off'});if(mic)mic.getTracks().forEach(t=>t.stop());mic=null;ready=false;busy=false;closePeer();el('voiceOn').disabled=false;el('voiceMute').disabled=true;el('voiceMute').textContent='Mute mic';el('voiceOff').disabled=true;status('Mic off');}
 function makePeer(){if(peer)return peer;const p=peer=new RTCPeerConnection(iceConfig);
 mic.getTracks().forEach(t=>p.addTrack(t,mic));
 p.onicecandidate=e=>{if(peer===p&&e.candidate)send({type:'ice',candidate:e.candidate.toJSON()});};
 p.ontrack=e=>{if(peer!==p)return;const audio=el('voiceAudio');audio.srcObject=e.streams[0]||new MediaStream([e.track]);audio.play().catch(()=>status('Tap Enable opponent audio to hear'));};
 p.onconnectionstatechange=()=>{if(peer!==p)return;status(p.connectionState==='connected'?'Voice connected':p.connectionState==='failed'?'Voice connection failed · reconnect mic or configure TURN':'Voice: '+p.connectionState);};return p;
 }
 async function offer(){if(!mic||!ready||!room||room.host!==socket.id||busy)return;const p=makePeer();if(p.signalingState!=='stable'||p.localDescription)return;busy=true;try{await p.setLocalDescription(await p.createOffer());if(peer===p)send({type:'offer',description:p.localDescription.toJSON()});}finally{busy=false;}}
 el('voiceOn').onclick=async()=>{if(!room||room.mode!=='pro'||room.players.length!==2)return status('Join a Professional match first');let g=gen;el('voiceOn').disabled=true;
 try{await configReady;const s=await navigator.mediaDevices.getUserMedia({audio:true,video:false});if(g!==gen){s.getTracks().forEach(t=>t.stop());return;}mic=s;el('voiceMute').disabled=false;el('voiceOff').disabled=false;status('Waiting for opponent mic…');send({type:'ready'});await offer();}catch(e){status('Mic unavailable: '+e.message);el('voiceOn').disabled=false;}};
 el('voiceMute').onclick=()=>{if(!mic)return;const enabled=!mic.getAudioTracks()[0].enabled;mic.getAudioTracks().forEach(t=>t.enabled=enabled);el('voiceMute').textContent=enabled?'Mute mic':'Unmute mic';};
 el('voiceOff').onclick=()=>stop();el('voiceListen').onclick=()=>el('voiceAudio').play().catch(()=>status('Audio not ready yet'));
 socket.on('voice',d=>{const g=gen;chain=chain.then(async()=>{if(g!==gen||!room||room.mode!=='pro'||room.players.length!==2)return;
 if(d.type==='off'){ready=false;closePeer();if(mic)status('Waiting for opponent mic…');return;}
 if(d.type==='ready'||d.type==='ack'){ready=true;if(mic){if(d.type==='ready')send({type:'ack'});await offer();}return;}
 if(!mic)return;const p=makePeer();if(d.type==='offer'||d.type==='answer'){await p.setRemoteDescription(d.description);for(const c of pending)await p.addIceCandidate(c);pending=[];if(d.type==='offer'){await p.setLocalDescription(await p.createAnswer());send({type:'answer',description:p.localDescription.toJSON()});}}
 else if(d.type==='ice'&&d.candidate){if(p.remoteDescription)await p.addIceCandidate(d.candidate);else pending.push(d.candidate);}
 }).catch(e=>status('Voice error: '+e.message));});
 socket.on('room',r=>{if(roomCode!==r.code||r.mode!=='pro'||r.players.length<2){stop(false);roomCode=r.code;}});
 socket.on('disconnect',()=>stop(false));$('arenaLeave').addEventListener('click',()=>stop());$('leave').addEventListener('click',()=>stop());
})();
