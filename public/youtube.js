// Shared YouTube playback via the IFrame Player API. Both players control the shared timeline.
function youtubeId(value){const s=value.trim();if(/^[\w-]{11}$/.test(s))return s;try{const u=new URL(s);if(!['http:','https:'].includes(u.protocol))return null;const h=u.hostname.toLowerCase();let id=null;if(h==='youtu.be')id=u.pathname.split('/')[1];else if(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','www.youtube-nocookie.com'].includes(h)){if(u.pathname==='/watch')id=u.searchParams.get('v');else if(/^\/(shorts|embed|live)\//.test(u.pathname))id=u.pathname.split('/')[2];}return id&&/^[\w-]{11}$/.test(id)?id:null;}catch{return null;}}
const ytInput=$('spotifyLink');ytInput.id='youtubeLink';ytInput.placeholder='Paste YouTube video URL';
const share=$('shareTrack'),privateBtn=$('privateTrack');share.textContent='Play shared (both)';privateBtn.textContent='Play privately';
const statusY=document.createElement('p');statusY.setAttribute('aria-live','polite');privateBtn.closest('.row').after(statusY);
const syncControls=document.createElement('div');syncControls.className='row';syncControls.innerHTML='<button id="ytPause">Pause shared</button><button id="ytResume">Resume shared</button><button id="ytStop">Stop shared</button><button id="ytResync">Sync to room</button>';statusY.after(syncControls);
let player=null,ready=false,shared=false,video=null,timeline=null,offset=0,apiReady=false,ytPlaybackMode='off',lastRev=-1;
function loadAPI(){if(apiReady)return;apiReady=true;const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';document.head.append(script);}
window.onYouTubeIframeAPIReady=()=>{if(video)mount();};
function mount(){if(!window.YT?.Player||!video)return;if(player){player.destroy();player=null;}ready=false;const el=document.createElement('div');el.id='ytPlayer';$('embedArea').replaceChildren(el);player=new YT.Player('ytPlayer',{width:320,height:180,videoId:video,playerVars:{playsinline:1,origin:location.origin},events:{onReady:e=>{ready=true;if(ytPlaybackMode==='shared')applySync(true);else e.target.playVideo();},onStateChange:e=>{if(e.data===1)statusY.textContent=ytPlaybackMode==='shared'?'Shared playback':'Private playback';},onAutoplayBlocked:()=>{statusY.textContent='Press Play in the YouTube player to enable audio, then sync.';},onError:e=>{statusY.textContent='YouTube cannot play this video here (error '+e.data+'). Try another video.';}}});}
function display(id){$('vinylBar').style.display='flex';$('albumArt').src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';if(video!==id||!player){video=id;ready=false;if(window.YT?.Player)mount();else loadAPI();}}
function applySync(force=false){if(ytPlaybackMode!=='shared'||!timeline||!ready||!player)return;const target=Math.max(0,timeline.pos+(timeline.playing?(Date.now()+offset-timeline.at)/1000:0));const duration=player.getDuration?.()||0;const pos=duration?Math.min(target,duration):target;const current=player.getCurrentTime?.()||0;if(force||Math.abs(current-pos)>1.25)player.seekTo(pos,true);const state=player.getPlayerState?.();if(timeline.playing&&state!==1&&state!==3)player.playVideo();if(!timeline.playing&&state!==2)player.pauseVideo();}
function stopLocal(){ytPlaybackMode='off';timeline=null;video=null;ready=false;if(player){player.destroy();player=null;}$('embedArea').replaceChildren();$('vinylBar').style.display='none';}
function command(action,id,pos){socket.emit('music',{action,id,pos});}
privateBtn.onclick=()=>{const id=youtubeId(ytInput.value);if(!id){statusY.textContent='Enter a valid YouTube link.';return;}ytPlaybackMode='private';timeline=null;display(id);statusY.textContent='Private playback';if(ready){player.seekTo(0,true);player.playVideo();}};
share.onclick=()=>{const id=youtubeId(ytInput.value);if(!id){statusY.textContent='Enter a valid YouTube link.';return;}if(!room){statusY.textContent='Join a room first.';return;}command('load',id);};
$('ytPause').onclick=()=>command('pause');$('ytResume').onclick=()=>command('play');$('ytStop').onclick=()=>command('stop');$('ytResync').onclick=()=>{ytPlaybackMode='shared';if(timeline)applySync(true);else if(room?.music){timeline=room.music;display(timeline.id);applySync(true);}};
function receiveMusic(m){if(!m){if(ytPlaybackMode==='shared')stopLocal();lastRev=-1;return;}if(m.rev===lastRev&&ytPlaybackMode==='private')return;const changed=m.rev!==lastRev;lastRev=m.rev;ytPlaybackMode='shared';timeline=m;display(m.id);if(changed)applySync(true);}
socket.on('room',r=>{const host=r.host===socket.id;share.disabled=false;if(r.serverNow)offset=r.serverNow-Date.now();receiveMusic(r.music||null);});
socket.on('disconnect',()=>{stopLocal();lastRev=-1;});$('arenaLeave').addEventListener('click',stopLocal);$('leave').addEventListener('click',stopLocal);$('lobbyExit').addEventListener('click',stopLocal);
setInterval(()=>{if(ytPlaybackMode==='shared')applySync();},2000);

// Shared timeline controls: explicit seeks avoid feedback loops from player events.
const seekRow=document.createElement('div');seekRow.className='row';
seekRow.innerHTML='<label for="ytSeek">Shared timeline</label><input id="ytSeek" type="range" min="0" max="1" step="0.1" value="0" style="flex:1"><span id="ytTime">0:00</span><button id="ytSeekApply">Seek both</button>';
syncControls.after(seekRow);
const seekSlider=$('ytSeek');let dragging=false;
const timeLabel=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
seekSlider.addEventListener('input',()=>{dragging=true;$('ytTime').textContent=timeLabel(Number(seekSlider.value));});
seekSlider.addEventListener('change',()=>{if(room?.music&&ytPlaybackMode==='shared')command('seek',null,Number(seekSlider.value));dragging=false;});
$('ytSeekApply').onclick=()=>{if(room?.music){ytPlaybackMode='shared';timeline=room.music;display(timeline.id);command('seek',null,Number(seekSlider.value));dragging=false;}};
setInterval(()=>{if(ytPlaybackMode!=='shared'||!timeline||!ready||!player)return;const duration=player.getDuration?.()||0;if(duration>0)seekSlider.max=duration;if(!dragging){const pos=Math.max(0,timeline.pos+(timeline.playing?(Date.now()+offset-timeline.at)/1000:0));seekSlider.value=Math.min(pos,Number(seekSlider.max));$('ytTime').textContent=timeLabel(pos);}},250);
