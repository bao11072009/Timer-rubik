// Nhạc chung: chỉ nghe tiếng, hai người cùng một mốc thời gian
(()=>{
const el=id=>document.getElementById(id);
const input=el('spotifyLink'),both=el('shareTrack'),mine=el('privateTrack'),bar=el('vinylBar');
input.placeholder='Dán link YouTube vào đây';both.textContent='Load for both';mine.textContent='Load private';
input.closest('.row').nextElementSibling.textContent='Dán link là cả hai cùng nghe. Bấm vào đĩa để dừng hoặc phát.';
el('embedArea').innerHTML='<span id="ytStatus" role="status">Chưa có bài nào</span><div id="eq"><i></i><i></i><i></i><i></i><i></i></div>';
const host=document.createElement('div');host.id='ytHidden';host.innerHTML='<div id="ytPlayer"></div>';document.body.append(host);
let player,mode='off',music=null,offset=0,rev=-1,video=null,want=false;
const status=t=>el('ytStatus').textContent=t;
const idOf=v=>(v.trim().match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live)\/|^)([\w-]{11})(?![\w-])/)||[])[1];
const pos=()=>music?Math.max(0,music.pos+(music.playing?(Date.now()+offset-music.at)/1000:0)):0;
const ready=new Promise(done=>{window.onYouTubeIframeAPIReady=()=>{const p=new YT.Player('ytPlayer',{width:200,height:200,playerVars:{playsinline:1},events:{
 onReady:()=>{player=p;done();},
 onStateChange:e=>{const on=e.data===1;bar.classList.toggle('playing',on);if(on)status(mode==='shared'?'Đang nghe chung':'Đang nghe riêng');},
 onAutoplayBlocked:()=>status('Chạm vào màn hình để bật tiếng'),
 onError:()=>status('Video này không phát được, hãy thử link khác')}});};
 const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.append(s);});
async function play(id,at,playing){
 bar.style.display='flex';el('albumArt').src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';status('Đang tải…');want=playing;video=id;
 await ready;if(video!==id)return;
 if(mode==='shared')at=pos();
 player[playing?'loadVideoById':'cueVideoById'](id,at);
 if(!playing){bar.classList.remove('playing');status('Đã tạm dừng');}
}
function stop(){mode='off';music=null;rev=-1;video=null;want=false;player?.stopVideo();bar.style.display='none';bar.classList.remove('playing');}
function load(shared){const id=idOf(input.value);if(!id){bar.style.display='flex';return status('Link không hợp lệ');}
 if(shared){if(!room)return;mode='shared';socket.emit('music',{action:'load',id});}else{mode='private';music=null;play(id,0,true);}}
both.onclick=()=>load(true);mine.onclick=()=>load(false);
input.addEventListener('paste',()=>setTimeout(()=>load(true)));
el('vinyl').onclick=()=>{if(mode==='shared'&&music)socket.emit('music',{action:music.playing?'pause':'play'});else if(mode==='private'&&player){want=player.getPlayerState()!==1;player[want?'playVideo':'pauseVideo']();}};
socket.on('room',r=>{if(r.serverNow)offset=r.serverNow-Date.now();const m=r.music;if(!m){if(mode==='shared')stop();return;}if(m.rev===rev)return;rev=m.rev;mode='shared';music=m;play(m.id,pos(),m.playing);});
addEventListener('pointerup',e=>{if(want&&player&&!e.target.closest('#vinyl,#extras button')&&![1,3,0].includes(player.getPlayerState())){if(mode==='shared')player.seekTo(pos(),true);player.playVideo();}});
socket.on('disconnect',stop);for(const id of ['arenaLeave','leave','lobbyExit'])el(id).addEventListener('click',stop);
setInterval(()=>{if(mode==='shared'&&music?.playing&&player?.getPlayerState()===1&&Math.abs(player.getCurrentTime()-pos())>1)player.seekTo(pos(),true);},2000);
})();
