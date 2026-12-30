{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],app=$('#app'),stage=$('#stage'),R=Math.random,pick=n=>R()*n|0;
const shuffle=a=>{for(let i=a.length;i>1;){const j=pick(i--);[a[i],a[j]]=[a[j],a[i]]}return a};
const S={theme:'cute',step:'home',to:''};let IDX,gen=0;const STEPS=['kind','char','draw','letter','amulet','gift','save'];
const esc=s=>s.replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const nameBox=l=>`<label class="nm"><span>${l}</span><input id="to" type="text" maxlength="12" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="안 써도 괜찮아요" value="${esc(S.to)}"></label>`;
const bindName=f=>{const i=$('#to');let t;i.oninput=()=>{S.to=i.value.replace(/\s+/g,' ').trim();try{localStorage.setItem('fortune-to',S.to)}catch{}clearTimeout(t);if(f)t=setTimeout(f,450)};i.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)i.blur()}};
try{S.to=(localStorage.getItem('fortune-to')||'').slice(0,12)}catch{}
try{const t=localStorage.getItem('fortune-theme');if(THEMES[t])S.theme=t}catch{}
const D=()=>`img/t/${S.theme}/`,wait=ms=>new Promise(r=>setTimeout(r,ms));
let sayT;const say=t=>{$('#say').textContent=t;clearTimeout(sayT);sayT=setTimeout(()=>$('#say').textContent='',2800)};
function theme(t){S.theme=t;const T=THEMES[t],r=document.documentElement.style;r.setProperty('--acc',T.acc);r.setProperty('--night',T.night);r.setProperty('--paper',T.paper);r.setProperty('--ink',T.ink);bg();Sky.tint(T.acc);try{localStorage.setItem('fortune-theme',t)}catch{}}
let bgk='';function bg(){const u=D()+(innerWidth>innerHeight*.9?'bg-pc':'bg-m')+'.webp';if(u===bgk)return;bgk=u;const t=S.theme;pic(u).catch(()=>{}).then(()=>{if(bgk!==u)return;const s=$('#sky').style;s.backgroundImage=`url(${u})`;s.backgroundSize=THEMES[t].full?'100% 100%':'cover'})}
addEventListener('resize',bg);
// 화면 이동. 주소는 그대로 두고 브라우저 뒤로 가기만 받는다
function go(step,back){S.step=step;gen++;stage.hidden=true;stage.innerHTML='';if(!back)try{history.pushState(0,'',location.pathname+location.search)}catch{}
  const i=STEPS.indexOf(step);$('#bar').hidden=i<0;$('#dots').innerHTML=STEPS.map((_,j)=>`<li class="${j<=i?'on':''}">`).join('');app.className='v-'+step;app.innerHTML='';VIEWS[step]();scrollTo(0,0);app.focus({preventScroll:true})}
const PREV={kind:'home',char:'kind',draw:'char',letter:'char',amulet:'letter',gift:'amulet',save:()=>S.amu?'gift':'letter'};
const back=()=>{if(!stage.hidden&&!S.locked){stage.hidden=true;return}const p=PREV[S.step];if(p)go(typeof p==='function'?p():p,true)};
$('#back').onclick=back;$('#home').onclick=()=>go('home');addEventListener('popstate',back);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!stage.hidden&&!S.locked)stage.hidden=true});

// 첫 화면 공지. 부적 목록은 data/index.json에 그림이 다 차면 저절로 사라지고 캐릭터 요청 줄은 남는다. 공지를 모두 지우려면 NOTICE를 false로
const NOTICE=true,AMU={omen:'종합운',health:'건강운',wealth:'재물운',love:'인연운',work:'일·학업운'};
const notice=()=>{if(!NOTICE)return'';const L=IDX.chars.map(c=>[c.name,Object.keys(AMU).filter(t=>!c.amu.includes(t)).map(t=>AMU[t])]).filter(x=>x[1].length);return`<section class="notice" aria-labelledby="nt"><h2 id="nt">공지</h2><p class="req">요청이 있으면 캐릭터를 추가합니다!</p>${L.length?`<h3>그림 부적 준비 중</h3><p>아래 부적은 아직 그리는 중이에요. 편지와 다른 부적은 모두 받을 수 있어요.</p><ul>${L.map(([n,a])=>`<li><b>${n}</b><span>${a.map(t=>`<i>${t}</i>`).join(', ')}</span></li>`).join('')}</ul>`:''}</section>`};

const VIEWS={
home(){const paint=()=>{$('.hero').innerHTML=[[1,-34],[7,34],[3,-17],[5,17]].map(([n,a])=>`<img class="cv" style="--a:${a}deg" src="${D()}c${n}.webp" alt="">`).join('')+`<img class="bx" src="${D()}box.webp" alt="">`};
  app.innerHTML=`<h1>새해 운세 뽑기</h1><div class="hero"></div>${nameBox('편지에 적을 이름')}<button class="go">운세 뽑으러 가기</button>${notice()}<div class="themes" role="group" aria-label="테마 고르기">${Object.entries(THEMES).map(([k,t])=>`<button data-t="${k}" aria-pressed="${k===S.theme}"><img src="img/t/${k}/back.webp" alt="" loading="lazy">${t.name}</button>`).join('')}</div>`;paint();
  bindName();$('.go').onclick=()=>go('kind');$$('[data-t]').forEach(b=>b.onclick=()=>{theme(b.dataset.t);$$('[data-t]').forEach(x=>x.setAttribute('aria-pressed',x===b));paint()})},
kind(){const c=(n,x,a)=>`<img src="${D()}${n}.webp" style="--x:${x}px;--a:${a}deg" alt="">`,s=innerWidth<=760?.45:1;
  app.innerHTML=`<h2>어떻게 뽑아 볼까요?</h2><div class="kinds"><button data-k="kuji"><span class="art"><img class="bx" src="${D()}box.webp" alt=""></span><span><b>오미쿠지</b><span>통을 흔들어 막대 하나를 받아요</span></span></button><button data-k="paper"><span class="art">${c('c2',-52*s,-9)+c('c4',52*s,9)+c('c1',0,0)}</span><span><b>종이뽑기</b><span>마음에 드는 종이를 골라 뜯어요</span></span></button><button data-k="tarot"><span class="art">${c('back',-54*s,-12)+c('back',0,0)+c('back',54*s,12)}</span><span><b>운세 카드</b><span>펼친 카드에서 한 장을 뒤집어요</span></span></button></div>`;
  $$('[data-k]').forEach(b=>b.onclick=()=>{S.kind=b.dataset.k;S.frame=null;go('char')})},
char(){app.innerHTML=`<h2>누구에게 편지를 받을까요?</h2><div class="chars">${IDX.chars.map(c=>`<button data-c="${c.id}"><span class="medal"><img src="${D()}amulet.webp" alt="">${c.img?`<img class="face" src="img/c/${c.id}.webp" alt="" loading="lazy">`:`<i style="font-family:'n-${c.id}',ui;font-size:${46*c.z}px" aria-hidden="true">${c.name[0]}</i>`}</span>${c.name}</button>`).join('')}</div><div class="acts"><button class="alt" id="any">아무나 골라 주세요</button></div>`;
  const ch=async id=>{const g=gen;app.inert=true;try{const r=await fetch(`data/${id}.json`);if(!r.ok)throw 0;const c=await r.json();S.meta=IDX.chars.find(x=>x.id===id);S.char={...c,z:S.meta.z};if(g===gen)go('draw')}catch{say('편지를 불러오지 못했어요. 다시 눌러 주세요.')}finally{app.inert=false}};
  $$('[data-c]').forEach(b=>b.onclick=()=>ch(b.dataset.c));$('#any').onclick=()=>ch(IDX.chars[pick(IDX.chars.length)].id)},
draw(){S.amu=null;S.locked=false;({kuji,paper,tarot})[S.kind]()},
letter(){const k=S.kw,c=S.char,T=THEMES[S.theme],ps=letterParts(S),om=S.kind==='kuji',p=spot(S.theme,'letter'),im=`img/k/${om?'ink':'color'}/${pad2(k.no)}.webp`,cs=columns(k.name),n=Math.max(...cs.map(vlen));
  const txt=`<div class="txt ${c.id==='ivern'?'thin':''}" style="--z:${c.z};font-family:'f-${c.id}','x-${c.id}',ui">${toName(S)?`<p>${esc(toName(S))}</p>`:''}${ps.map(x=>`<p>${x}</p>`).join('')}</div><p class="from" style="--z:${c.z};font-family:'f-${c.id}','x-${c.id}',ui">${c.name}</p>`;
  app.innerHTML=`<div class="wrap">${om?`<article class="sheet om"><div><div class="top"><div class="ring"><img src="${im}" alt=""><img src="img/ring.webp" alt=""></div><div class="vert" style="--vs:${Math.min(10,40/n).toFixed(1)}cqw"><span>${k.branch}</span><b>${cs.join('<br>')}</b></div></div>${txt}</div></article>`
    :`<article class="sheet lt rule" style="--img:url(${D()}letter.webp);--px:${(p.text[0]*100).toFixed(1)}cqw;--pt:${(p.head[1]*150-4).toFixed(1)}cqw;--pb:${((1-p.text[3])*150).toFixed(1)}cqw"><div class="top"><img src="${im}" alt=""><b>${k.name}</b></div>${txt}</article>`}</div>${S.meta.amu.length?'':`<p class="lead">${c.name}의 그림 부적은 아직 준비 중이에요.</p>`}<div class="acts">${S.meta.amu.length?'<button class="go" id="am">부적도 받기</button><button class="alt" id="sv">편지만 저장하기</button>':'<button class="go" id="sv">편지 저장하기</button>'}<button class="alt" id="re">다시 뽑기</button></div>`;
  if($('#am'))$('#am').onclick=()=>go('amulet');$('#sv').onclick=()=>{S.amu=null;S.what='sheet';go('save')};$('#re').onclick=()=>go('draw')},
amulet(){app.innerHTML=`<h2>어떤 부적을 받을까요?</h2><p class="lead">${S.char.name}의 그림 부적을 한 장 받을 수 있어요.${S.meta.amu.length<S.char.amulets.length?' 나머지 부적은 아직 준비 중이에요.':''}</p><div class="cats${S.meta.amu.length<4?' few':''}">${S.char.amulets.map((a,i)=>!S.meta.amu.includes(a.type)?'':`<button data-a="${i}"><span class="medal"><img src="${D()}amulet.webp" alt=""><b>${a.name}</b></span></button>`).join('')}</div>`;
  $$('[data-a]').forEach(b=>b.onclick=()=>{S.amu=S.char.amulets[b.dataset.a];S.what='pair';go('gift')})},
async gift(){const g=gen,a=S.amu;app.innerHTML=`<h2>${a.name} 부적을 받았어요</h2><div id="gf"></div><div class="acts"><button class="go">저장하러 가기</button><button class="alt">다른 부적 고르기</button></div>`;$('.go').onclick=()=>go('save');$('.alt').onclick=()=>go('amulet',true);
  try{const x=await charm(S,'amulet',{bare:true,k:1});if(g!==gen)return;x.canvas.className='gift';x.canvas.setAttribute('role','img');x.canvas.setAttribute('aria-label',`${a.drawing}. ${a.comment}`);$('#gf').append(x.canvas)}catch{if(g===gen)$('#gf').textContent=a.comment}},
save(){const om=S.kind==='kuji',fr=Object.entries(FRAMES).filter(([k])=>om||k!=='omikuji');S.frame??=fr[0][0];S.aframe??='amulet';if(!S.amu)S.what='sheet';let url,job=0,blob,name;const g=gen;
  const W={sheet:'운세 종이',amu:'부적',pair:'세트'};
  app.innerHTML=`<h2>간직할 모양을 골라 주세요</h2><div class="save"><div class="view busy"><img alt="저장할 그림 미리보기"></div><div>${nameBox('적을 이름')}<fieldset id="w"><legend>담을 것</legend><div class="opts"></div></fieldset><fieldset id="f"><legend>편지 틀</legend><div class="opts"></div></fieldset><fieldset id="a"><legend>부적 틀</legend><div class="opts"></div></fieldset><button class="go" disabled>그림으로 저장하기</button><p class="hint">저장이 안 되면 그림을 길게 눌러 저장해 주세요.</p></div></div><div class="acts">${S.meta.amu.length?`<button class="alt" id="more">${S.amu?'다른 부적 고르기':'부적도 받기'}</button>`:''}<button class="alt" id="again">운세 다시 뽑기</button></div>`;
  if($('#more'))$('#more').onclick=()=>go('amulet');$('#again').onclick=()=>go('char');
  const row=(id,o,key)=>{$(`#${id} .opts`).innerHTML=o.map(([k,n])=>`<button data-v="${k}" aria-pressed="${S[key]===k}">${n}</button>`).join('');$$(`#${id} button`).forEach(b=>b.onclick=()=>{S[key]=b.dataset.v;$$(`#${id} button`).forEach(x=>x.setAttribute('aria-pressed',x===b));render()})};
  row('w',Object.entries(W).filter(([k])=>S.amu||k==='sheet'),'what');row('f',fr,'frame');row('a',Object.entries(AFRAMES),'aframe');
  const render=async()=>{const j=++job,v=$('.view'),b=$('.save .go');v.classList.add('busy');b.disabled=true;$('#f').hidden=S.what==='amu';$('#a').hidden=S.what==='sheet';
    try{const x=await(S.what==='sheet'?sheet(S,S.frame):S.what==='amu'?charm(S,S.aframe):pair(S,S.frame,S.aframe));const bl=await new Promise(r=>x.canvas.toBlob(r,'image/png'));if(j!==job||g!==gen)return;if(!bl)throw 0;blob=bl;name=`새해운세_${S.char.name.replace(/ /g,'')}_${S.kw.name.replace(/ /g,'')}_${W[S.what].replace(/ /g,'')}.png`;const old=url;url=URL.createObjectURL(bl);$('.view img').src=url;if(old)URL.revokeObjectURL(old);v.classList.remove('busy');b.disabled=false}
    catch(e){if(j===job&&g===gen){console.error(e);say('그림을 만들지 못했어요. 다른 틀을 눌러 다시 해 주세요.')}}};
  $('.save .go').onclick=async()=>{try{const d=await dl;if(d){await d.save({filename:name,data:blob});return}}catch{say('저장이 취소되었어요.');return}const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();say('그림을 저장했어요.')};bindName(render);render()}
};
const dl=window.claude?.use?Promise.race([window.claude.use('downloads').catch(()=>null),wait(8000).then(()=>null)]):Promise.resolve(null);
function result(no){S.kw=IDX.keywords[no-1];S.gi=pick(S.char.greetings.length);S.ai=pick(S.char.advice[S.kw.branch].length);S.ci=pick(S.char.cheer[S.kw.branch].length);pic(`img/k/${S.kind==='kuji'?'ink':'color'}/${pad2(no)}.webp`).catch(()=>{});document.fonts.load(`20px "f-${S.char.id}"`,'가').catch(()=>{})}
const face=()=>`<div class="face-card"><img src="img/k/color/${pad2(S.kw.no)}.webp" alt=""><b>${S.kw.name}</b></div>`;
function toLetter(){$('#stage .acts').innerHTML='<button class="go">편지 읽기</button>';const b=$('#stage .go');b.onclick=()=>{S.locked=false;go('letter')};b.focus({preventScroll:true})}

function kuji(){const g=gen,h=THEMES[S.theme].hole*100;pic('img/ring.webp').catch(()=>{});
  app.innerHTML=`<h2>통을 눌러 흔들어 주세요</h2><div class="kuji" style="--h:${h/100}"><button class="box" aria-label="통 흔들기"><img src="${D()}box.webp" alt=""></button><div class="slot" style="top:${h}%"><div class="stick"></div></div></div><div class="acts" style="min-height:54px"></div>`;
  const k=$('.kuji');$('.box').onclick=async()=>{if(k.dataset.on)return;k.dataset.on=1;result(1+pick(40));k.classList.add('shake');navigator.vibrate?.([60,50,60,50,90]);await wait(1300);if(g!==gen)return;k.classList.remove('shake');$('.stick').innerHTML=['제',...String(S.kw.no),'번'].map(c=>`<span>${c}</span>`).join('');k.classList.add('up');await wait(900);if(g!==gen)return;$('h2').textContent=`제${S.kw.no}번 막대가 나왔어요`;$('.acts').innerHTML='<button class="go">운세 종이 펼치기</button>';$('.acts .go').onclick=()=>go('letter')}}

function paper(){const order=shuffle(IDX.keywords.map(k=>k.no)),cv=shuffle(Array.from({length:40},(_,i)=>i%8+1));
  app.innerHTML=`<h2>한\u00a0장만 골라 뜯어 주세요</h2><div class="covers">${cv.map((c,i)=>`<button style="--i:${i};--a:${(R()*7-3.5).toFixed(1)}deg;background-image:url(${D()}c${c}.webp)" aria-label="${i+1}번째 종이"></button>`).join('')}</div>`;
  $$('.covers button').forEach((b,i)=>b.onclick=()=>{result(order[i]);tear(`${D()}c${cv[i]}.webp`)})}

async function tear(src){S.locked=true;stage.hidden=false;stage.innerHTML=`<p>모서리를 잡고 끌어서 뜯어 보세요</p><div class="tear">${face()}<canvas></canvas><div class="grab"></div></div><div class="acts"><button class="alt">한 번에 뜯기</button></div>`;
  const box=$('.tear'),card=$('.face-card'),cv=$('canvas',box),x=cv.getContext('2d'),grab=$('.grab'),g=gen;card.style.visibility='hidden';const im=await pic(src);if(g!==gen)return;
  const w=box.clientWidth,h=box.clientHeight,k=Math.min(devicePixelRatio||1,2),ox=w*.6,oy=h*.6;cv.width=w*2.2*k;cv.height=h*2.2*k;
  // 풀칠된 가장자리만 남기고 울퉁불퉁하게 뜯길 모양
  const E=[],m=w*.045,j=()=>(R()-.5)*w*.022+(R()<.12?(R()-.5)*w*.045:0),st=w*.02;for(let a=m;a<w-m;a+=st)E.push([a,m+j()]);for(let a=m;a<h-m;a+=st)E.push([w-m+j(),a]);for(let a=w-m;a>m;a-=st)E.push([a,h-m+j()]);for(let a=h-m;a>m;a-=st)E.push([m+j(),a]);
  const path=P=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath()};
  const half=(P,M,n,s)=>{const o=[],q=p=>s*((p[0]-M[0])*n[0]+(p[1]-M[1])*n[1]);P.forEach((a,i)=>{const b=P[(i+1)%P.length],u=q(a),v=q(b);if(u>=0)o.push(a);if(u*v<0){const t=u/(u-v);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}});return o};
  let C=null,P=null,done=false;const diag=Math.hypot(w,h);
  const img=()=>{x.save();x.beginPath();x.roundRect?x.roundRect(0,0,w,h,9):x.rect(0,0,w,h);x.clip();x.drawImage(im,0,0,w,h);x.restore()};
  function draw(){x.setTransform(k,0,0,k,ox*k,oy*k);x.clearRect(-ox,-oy,w*2.2,h*2.2);const dx=P?P[0]-C[0]:0,dy=P?P[1]-C[1]:0,L=Math.hypot(dx,dy);if(L<2){img();return}
    const n=[dx/L,dy/L],M=[C[0]+dx/2,C[1]+dy/2],off=half(E,M,n,-1);
    x.save();x.beginPath();x.rect(-ox,-oy,w*2.2,h*2.2);E.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.clip('evenodd');path(half([[-9,-9],[w+9,-9],[w+9,h+9],[-9,h+9]],M,n,-1));x.clip();img();x.restore();
    if(off.length>2){x.save();path(half([[-9,-9],[w+9,-9],[w+9,h+9],[-9,h+9]],M,n,-1));x.clip();path(E);x.lineJoin='round';x.strokeStyle='#fffdf7';x.lineWidth=w*.014;x.stroke();x.restore()}
    {const q=half([[-9,-9],[w+9,-9],[w+9,h+9],[-9,h+9]],M,n,1);if(q.length>2){x.save();path(q);x.clip();img();x.restore()}}
    if(off.length>2){const F=off.map(p=>{const d=2*((p[0]-M[0])*n[0]+(p[1]-M[1])*n[1]);return[p[0]-d*n[0],p[1]-d*n[1]]});let mx=1;for(const p of F)mx=Math.max(mx,(p[0]-M[0])*n[0]+(p[1]-M[1])*n[1]);const gr=x.createLinearGradient(M[0],M[1],M[0]+n[0]*mx,M[1]+n[1]*mx);gr.addColorStop(0,'#cfc4ae');gr.addColorStop(.1,'#fffaf0');gr.addColorStop(.35,'#efe5d2');gr.addColorStop(1,'#fbf4e6');x.save();x.shadowColor='#0007';x.shadowBlur=22*k;x.shadowOffsetX=n[0]*8;x.shadowOffsetY=n[1]*8+4;path(F);x.fillStyle=gr;x.fill();x.restore();x.strokeStyle='#ffffffb0';x.lineWidth=1.5;x.stroke()}}
  draw();card.style.visibility='';
  const pt=e=>{const r=box.getBoundingClientRect();return[(e.clientX-r.left),(e.clientY-r.top)]};let s0=null,p0=null;
  const near=p=>[p[0]<w/2?w*.045:w*.955,p[1]<h/2?w*.045:h-w*.045];
  grab.onpointerdown=e=>{if(done)return;grab.setPointerCapture(e.pointerId);s0=pt(e);if(!C){C=near(s0);P=[...C]}p0=[...P]};
  grab.onpointermove=e=>{if(!s0||done)return;const p=pt(e);P=[p0[0]+p[0]-s0[0],p0[1]+p[1]-s0[1]];draw();if(Math.hypot(P[0]-C[0],P[1]-C[1])>diag*.95)finish()};
  grab.onpointerup=grab.onpointercancel=()=>{if(!s0||done)return;s0=null;if(Math.hypot(P[0]-C[0],P[1]-C[1])>diag*.55)finish()};
  function finish(){if(done)return;done=true;grab.remove();$('#stage .acts').innerHTML='';const a=[...P],in0=[w-C[0]*2,h-C[1]*2],dir=Math.hypot(P[0]-C[0],P[1]-C[1])>20?[P[0]-C[0],P[1]-C[1]]:in0,q=Math.hypot(...dir),to=[C[0]+dir[0]/q*diag*2.3,C[1]+dir[1]/q*diag*2.3],T=1000,t0=performance.now();navigator.vibrate?.(40);
    const f=now=>{if(g!==gen)return;const t=Math.min(1,(now-t0)/T),e=t<.5?2*t*t:1-(2-2*t)**2/2;P=[a[0]+(to[0]-a[0])*e,a[1]+(to[1]-a[1])*e+Math.sin(e*3.1)*h*.06];draw();if(t<1)requestAnimationFrame(f);else{cv.style.zIndex=1;$('#stage p').textContent='올해의 운세가 나왔어요';box.classList.add('halo');toLetter()}};requestAnimationFrame(f)}
  $('#stage .alt').onclick=()=>{if(!C){C=near([w,h]);P=[...C]}finish()}}

function tarot(){const order=shuffle(IDX.keywords.map(k=>k.no));app.innerHTML=`<h2>끌리는 카드를 한\u00a0장 골라 주세요</h2><div class="fan">${order.map((_,i)=>`<button style="--i:${i};background-image:url(${D()}back.webp)" aria-label="${i+1}번째 카드"></button>`).join('')}</div>`;
  const fan=$('.fan'),bs=$$('button',fan),lay=()=>{if(!fan.isConnected){removeEventListener('resize',lay);return}const W=app.clientWidth-36,cols=W<560?8:W<900?10:14,cw=W<560?W*.215:Math.min(132,W*.13),rows=Math.ceil(40/cols),rh=cw*(W<560?1.02:1.18),sag=W<560?12:34;fan.style.height=rows*rh+cw*.7+sag+'px';
    bs.forEach((b,i)=>{const r=i/cols|0,n=Math.min(cols,40-r*cols),c=i%cols,u=n>1?c/(n-1)*2-1:0,span=(W-cw)*(n/cols),x=(W-span-cw)/2+(u+1)/2*span;b.style.cssText+=`;width:${cw}px;left:${x}px;top:${r*rh+u*u*sag}px;--a:${(u*(W<560?5:9)).toFixed(1)}deg`})};lay();addEventListener('resize',lay);
  bs.forEach((b,i)=>b.onclick=async()=>{if(S.locked)return;S.locked=true;const g=gen,r=b.getBoundingClientRect();result(order[i]);stage.hidden=false;stage.innerHTML=`<p></p><div class="flip"><div><img class="bk" src="${D()}back.webp" alt="">${face()}</div></div><div class="acts"></div>`;const f=$('.flip'),q=f.getBoundingClientRect();b.style.visibility='hidden';
    f.animate([{transform:`translate(${r.left+r.width/2-q.left-q.width/2}px,${r.top+r.height/2-q.top-q.height/2}px) scale(${r.width/q.width})`},{transform:'none'}],{duration:700,easing:'cubic-bezier(.2,.8,.3,1)'});await wait(850);if(g!==gen)return;f.classList.add('on');await wait(1150);if(g!==gen)return;f.classList.add('halo');$('#stage p').textContent='올해의 운세가 나왔어요';toLetter()})}

theme(S.theme);
fetch('data/index.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{IDX=d;go('home',true)}).catch(()=>{app.innerHTML='<h2>운세를 불러오지 못했어요</h2><p class="lead">새로고침해 주세요.</p>'});
}
