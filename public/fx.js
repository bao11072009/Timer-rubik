// Hiệu ứng: scramble đổi mượt, đồng hồ phát sáng khi đang chạy
(()=>{
 const $=id=>document.getElementById(id);
 for(const id of ['scramble','arenaScramble']){const el=$(id);new MutationObserver(()=>{el.classList.remove('swap');void el.offsetWidth;el.classList.add('swap');}).observe(el,{childList:true});}
 let timer;
 for(const id of ['clock','arenaClock'])new MutationObserver(()=>{
  clearTimeout(timer);
  const v=$(id).textContent;
  if(v!=='0.00')document.body.classList.add('running');
  timer=setTimeout(()=>document.body.classList.remove('running'),150);
 }).observe($(id),{childList:true});
})();
