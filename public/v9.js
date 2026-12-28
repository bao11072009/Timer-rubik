const lobby=document.createElement('div');lobby.id='lobby';lobby.innerHTML=`<h1>STAR LOBBY</h1><div class="sky"></div><h2 id="lobbyText"></h2><small id="lobbyCode"></small><button id="lobbyExit">Leave room</button>`;document.body.append(lobby);
let lobbyKey='',lobbyTimer=null,lobbyPhase='',mergeAt=0;window.lobbyBusy=false;
function closeLobby(){clearTimeout(lobbyTimer);lobbyTimer=null;lobbyKey='';lobbyPhase='';mergeAt=0;lobby.classList.remove('show','merge');lobby.style.display='none';window.lobbyBusy=false;}
function enterArena(code){
 if(!room||room.code!==code||room.players.length!==2)return;
 clearTimeout(lobbyTimer);lobbyTimer=null;lobbyPhase='arena';
 lobby.classList.remove('show','merge');lobby.style.display='none';window.lobbyBusy=false;
 document.body.classList.add('in-room');
 $('arena').scrollIntoView({block:'start'});
}
function lobbyUpdate(r){
 if(!r||!r.code)return;
 if(lobbyKey!==r.code){closeLobby();lobbyKey=r.code;lobbyPhase='waiting';}
 if(lobbyPhase==='arena'&&r.players.length===2)return;
 lobby.style.display='flex';lobby.classList.add('show');window.lobbyBusy=true;
 $('lobbyCode').textContent='Room '+r.code+' · Share this code';
 $('lobbyText').textContent=r.players.length<2?'Waiting for opponent…':r.players.map(p=>p.name).join(' × ');
 if(r.players.length<2){clearTimeout(lobbyTimer);lobbyTimer=null;lobbyPhase='waiting';mergeAt=0;lobby.classList.remove('merge');return;}
 if(lobbyPhase==='waiting'){
  lobbyPhase='merging';mergeAt=performance.now();lobby.classList.add('merge');
  const code=r.code;lobbyTimer=setTimeout(()=>enterArena(code),4000);
 }
}
socket.on('room',lobbyUpdate);
$('lobbyExit').onclick=()=>{closeLobby();leaveRoom();};
$('arenaLeave').addEventListener('click',closeLobby);$('leave').addEventListener('click',closeLobby);socket.on('disconnect',closeLobby);
// Recovery when a browser throttles timers in a background tab.
function recoverLobby(){if(lobbyPhase==='merging'&&room&&room.code===lobbyKey&&room.players.length===2&&performance.now()-mergeAt>=4000)enterArena(lobbyKey);}
setInterval(recoverLobby,250);document.addEventListener('visibilitychange',recoverLobby);
const extras=document.createElement('section');extras.id='extras';extras.innerHTML=`<h2>Personalize & music</h2><div class="row"><label>Timer color <input id="timerColor" type="color" value="#f0f1f8"></label><label>Accent <input id="accentColor" type="color" value="#7754ed"></label><label>Background <input id="timerBg" type="file" accept="image/*"></label><button id="clearBg">Clear background</button></div><hr><div class="row"><input id="spotifyLink" placeholder="YouTube video link"><button id="shareTrack">Share track (host)</button><button id="privateTrack">Play privately</button></div><p><small>YouTube · each listener controls playback.</small></p><div id="vinylBar"><div id="vinyl"><img id="albumArt" alt="Album cover"></div><div id="embedArea"></div></div>`;
$('arena').before(extras);$('arena').before($('vinylBar'));$('vinylBar').style.display='none';
function applyColor(){document.documentElement.style.setProperty('--accent',$('accentColor').value);$('clock').style.color=$('arenaClock').style.color=$('timerColor').value;localStorage.setItem('v9colors',JSON.stringify([$('timerColor').value,$('accentColor').value]));}
try{let c=JSON.parse(localStorage.getItem('v9colors'));if(c){$('timerColor').value=c[0];$('accentColor').value=c[1];}}catch{}applyColor();$('timerColor').oninput=applyColor;$('accentColor').oninput=applyColor;
function bg(url){let layer=$('pageBg');if(!layer){layer=document.createElement('div');layer.id='pageBg';document.body.prepend(layer);}layer.style.backgroundImage=url?'url("'+url+'")':'';document.body.classList.toggle('hasbg',!!url);}
bg(localStorage.getItem('v9bg'));$('timerBg').onchange=()=>{const f=$('timerBg').files[0];if(!f)return;const img=new Image();img.onload=()=>{
 // keep it sharp: up to 2560 px wide, lowering quality only if storage needs it
 const k=Math.min(1,2560/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);
 let url=c.toDataURL('image/jpeg',.93);bg(url);for(const q of [.93,.82,.65]){try{localStorage.setItem('v9bg',c.toDataURL('image/jpeg',q));return;}catch{}}alert('The image is shown but is too large to save');};
 img.src=URL.createObjectURL(f);};$('clearBg').onclick=()=>{localStorage.removeItem('v9bg');bg('');$('timerBg').value='';};
socket.on('room',r=>{document.querySelectorAll('#arena .fighter small').forEach(el=>{if(el.textContent==='ELO'||el.textContent==='SOLVE POINTS')el.textContent=r.mode==='pro'?'SOLVE POINTS':'ELO';});if(r.mode==='pro')$('arenaInfo').textContent='Room '+r.code+' · Set '+r.set+' · Sets '+r.players.map(p=>p.sets).join(' : ')+' · First to '+r.target;});
