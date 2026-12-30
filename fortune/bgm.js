// 배경음악. 첫 터치에 시작하고, 2.6초와 105초 사이를 끊김 없이 되풀이한다(파일은 tools/loop.py로 만듦)
{
const btn=document.getElementById('bgm'),KEY='fortune-bgm',VOL=.34;let on=true,ac,gain,src,data,load;
try{on=localStorage.getItem(KEY)!=='off'}catch{}
const paint=()=>{btn.setAttribute('aria-pressed',on);btn.setAttribute('aria-label',on?'배경음악 끄기':'배경음악 켜기')};
const get=()=>data??=fetch('audio/bgm.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(e=>{data=null;throw e});
const fade=(v,s)=>{const t=ac.currentTime;gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);gain.gain.linearRampToValueAtTime(v,t+s)};
async function play(){
  if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();gain=ac.createGain();gain.gain.value=0;gain.connect(ac.destination)}
  ac.resume().catch(()=>{});
  if(!src)await(load??=(async()=>{const b=await ac.decodeAudioData((await get()).slice(0));src=ac.createBufferSource();src.buffer=b;src.loop=true;src.loopStart=2.6;src.loopEnd=105;src.connect(gain);src.start()})().catch(()=>{load=null}));
  if(src&&on)fade(VOL,1.6)}
let off;const stop=()=>{if(!ac)return;fade(0,.4);clearTimeout(off);off=setTimeout(()=>{if(!on)ac.suspend()},500)};
btn.onclick=()=>{on=!on;try{localStorage.setItem(KEY,on?'on':'off')}catch{}paint();on?play():stop()};
const first=e=>{if(!on||btn.contains(e.target))return;if(ac?.state==='running'&&src)return;play()};
for(const t of['click','keydown'])addEventListener(t,first,true);
document.addEventListener('visibilitychange',()=>{if(!ac)return;document.hidden?ac.suspend():on&&ac.resume().catch(()=>{})});
paint();if(on)addEventListener('load',()=>setTimeout(()=>get().catch(()=>{}),2500));
window.__bgm=()=>({state:ac?.state,time:ac?.currentTime,vol:gain?.gain.value,len:src?.buffer.duration});
}
