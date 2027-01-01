'use strict';
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
/* home/img/icons.png 안의 순서 */
const IK=["vampire", "bottle", "gun", "lamp", "torii", "oni", "ring", "katana", "lily", "bamboo", "ladder", "dice", "mic", "camera", "heart", "people", "skull", "gear", "crown", "star", "moon", "book", "letter", "ghost", "adult"];
let L=[],kind='',work='*',use='',T=[],N=2,view='home',cat='';
const col=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#6a72c4',pic=s=>/^home\/img\/[\w-]+\.(webp|png|jpg)$/.test(s||'')?s:'',url=u=>/^https:\/\//.test(u||'')?u:'',of=k=>T.filter(t=>t.k===k&&t.on),day=g=>/^\d{4}-\d\d-\d\d$/.test(g)?g.slice(5).replace('-','.'):'';
/* home/img/boos.png: 가로 = 모자, 세로 = 표정(0 보통 1 웃음 2 놀람 3 윙크 4 하트 5 뾰로통 6 눈감음) */
const HAT=['마법사 모자','고깔','밀짚모자','왕관','리본','갓','산타 모자','새싹','신사 모자','학사모'];
const boo=(h,c='')=>`<button type="button" class="boo ${c}" style="--h:${h};--d:${-(h*.7)}s" aria-label="${HAT[h]} 쓴 유령"><i></i></button>`,head=(t,h)=>`<div class="hd"><h2>${t}</h2>${boo(h)}</div>`;
const ico=e=>`<i class="ic" style="--n:${Math.max(0,IK.indexOf(e))}"></i>`,img=t=>pic(t.i)?`<img alt="" src="${pic(t.i)}" style="object-position:50% ${+t.y||50}%">`:'';
const card=t=>{const i=T.indexOf(t);return`<article class="cd" style="--c:${col(t.c)}"><a class="im" href="${esc(url(t.u))}" data-w="${i}" tabindex="-1" aria-hidden="true">${img(t)}</a><div class="tx">${t.cat?`<span class="ct">${esc(t.cat)}</span>`:''}<h3>${esc(t.t)}</h3><p>${esc(t.d)}</p></div><div class="pg">${(t.e||[]).map(e=>`<div class="pi"><span>${ico(e[0])}</span><b>${esc(e[1])}</b></div>`).join('')}</div><div class="st">${(t.p||[]).filter(p=>p[0]).map(p=>url(p[1])?`<a class="pl" target="_blank" rel="noopener" href="${esc(p[1])}">${esc(p[0])}</a>`:`<span class="pl">${esc(p[0])}</span>`).join('')}${L.some(x=>x.w===t.u)?`<button class="btn lb" data-l="${esc(t.u)}">자료 ${L.filter(x=>x.w===t.u).length}</button>`:''}<a class="btn go" href="${esc(url(t.u))}" data-w="${i}" aria-label="${esc(t.t)} 입장">입장</a></div></article>`};
const small=t=>`<a class="sm" href="${esc(url(t.u))}" data-w="${T.indexOf(t)}" style="--c:${col(t.c)}"><span class="im">${img(t)}</span><span><strong>${esc(t.t)}</strong>${(t.p||[]).filter(p=>p[0]).map(p=>esc(p[0])).join(', ')||esc(t.cat)}<span class="mi">${(t.e||[]).map(e=>`<span title="${esc(e[1])}">${ico(e[0])}</span>`).join('')}</span></span></a>`;
const toy=t=>`<a class="toy" href="${esc(url(t.u))}" data-w="${T.indexOf(t)}"><img class="px" alt="" src="home/img/${/\/bindery\/$/.test(t.u)&&t.a==='tent'?'book':['gacha','mail','tent'].includes(t.a)?t.a:'tent'}.png"><span><strong>${esc(t.t)}</strong>${esc(t.d)}</span></a>`;
$('logo').innerHTML=[...'NanHae'].map((c,i)=>`<span aria-hidden="true" style="--i:${i};--c:${['#ff7fa5','#ffd166','#8ed9a5','#8fd3ff','#c9a6ff','#ffab73'][i]}">${c}</span>`).join('');
function draw(){const all=of('작품').sort((a,b)=>String(b.g).localeCompare(String(a.g))),cs=[...new Set(all.map(t=>t.cat).filter(Boolean))],p=of('놀거리'),n=of('소식');
 if(!cs.includes(cat))cat='';if(view==='play'&&!p.length||view==='lib'&&!L.length)view='home';
 $('nav').innerHTML=[['home','작품'],...(p.length?[['play','놀거리']]:[]),...(L.length?[['lib','자료실']]:[])].map(([v,l])=>`<button class="btn" data-v="${v}" aria-current="${v===view}">${l}</button>`).join('');
 $('home').hidden=view!=='home';$('play').hidden=view!=='play';$('lib').hidden=view!=='lib';if(view==='lib')lib();
 $('cat').innerHTML=['',...cs].map(c=>`<button class="btn" data-c="${esc(c)}" aria-pressed="${c===cat}">${esc(c)||'전체'}</button>`).join('');
 const m=t=>!cat||t.cat===cat,r=all.slice(0,N).filter(m),o=all.slice(N).filter(m),g=[...new Set(o.map(t=>t.cat||'기타'))];
 $('works').innerHTML=(r.length?`${head('최근 작품',3)}<div class="new">${r.map(card).join('')}</div>`:'')+(o.length?head('이전 작품',4)+g.map(c=>(cat||g.length<2?'':`<p class="gr">${esc(c)}</p>`)+`<div class="old">${o.filter(t=>(t.cat||'기타')===c).map(small).join('')}</div>`).join(''):'');
 $('toys').innerHTML=p.map(toy).join('');
 $('bd').innerHTML=n.map(t=>`<div><time>${day(t.g)}</time><h3>${esc(t.t)}</h3>${t.d?`<p>${esc(t.d)}</p>`:''}</div>`).join('');$('news').hidden=!n.length}
/* 자료실: 종류, 작품, 쓰임새로 거르고 펼쳐서 복사한다 */
const KD=[['OOC','OOC 모음','mic'],['유저 노트','유저 노트','letter'],['페르소나','페르소나 예시','people'],['설정 비화','설정 비화','book']];
const lpic=s=>/^[\w-]+\/img\/[\w-]+\.(webp|png|jpg)$/.test(s||'')?s:'',wn=u=>T.find(t=>t.u===u)?.t||'';
const chip=(a,v,l,on,x='')=>`<button class="btn" data-${a}="${esc(v)}" aria-pressed="${on}">${x}${esc(l)}</button>`;
function lib(){const ks=KD.filter(k=>L.some(x=>x.s===k[0]&&(work==='*'||x.w===work)));if(!ks.some(k=>k[0]===kind))kind=ks[0]?.[0]||'';
 const a=L.filter(x=>x.s===kind),ws=[...new Set(a.map(x=>x.w))],m=a.filter(x=>work==='*'||x.w===work),us=[...new Set(m.map(x=>x.c).filter(Boolean))];if(!us.includes(use))use='';
 $('lk').innerHTML=ks.map(k=>chip('k',k[0],k[1],k[0]===kind,ico(k[2]))).join('');
 $('lw').innerHTML=work!=='*'||ws.length>1?['*',...new Set([...ws,...(work==='*'?[]:[work])])].sort((p,q)=>(p==='*'?0:p?2:1)-(q==='*'?0:q?2:1)).map(w=>chip('wk',w,w==='*'?'모든 작품':w?wn(w):'공용',w===work)).join(''):'';
 $('lu').innerHTML=us.length>1?['',...us].map(u=>chip('u',u,u||'전체',u===use)).join(''):'';
 $('ll').innerHTML=m.filter(x=>!use||x.c===use).map(x=>{const t=T.find(t=>t.u===x.w);return`<details class="lx" style="--c:${col(t?.c)}"><summary>${lpic(x.i)?`<img alt="" src="${lpic(x.i)}" loading="lazy">`:''}<span><strong>${esc(x.t)}</strong>${esc(x.d)}</span><em>${t?`<b>${esc(t.t)}</b>`:''}${x.c?`<b class="u">${esc(x.c)}</b>`:''}</em></summary><div class="lt"><pre>${esc(x.x)}</pre>${kind==='설정 비화'?'':`<div class="lc"><span>${x.x.length}자</span><button class="btn go" data-copy="${L.indexOf(x)}">복사</button></div>`}</div></details>`}).join('')}
async function copy(s){try{await navigator.clipboard.writeText(s);return true}catch{const a=document.createElement('textarea');a.value=s;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}}
$('lib').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.copy){const ok=await copy(L[+d.copy].x);b.textContent=ok?'복사했습니다':'글을 직접 선택해 주세요';clearTimeout(b.t);b.t=setTimeout(()=>{b.textContent='복사'},1800);return}
 const a=['k','wk','u'].find(k=>d[k]!==undefined);if(!a)return;if(a==='k')kind=d.k;if(a==='wk')work=d.wk;if(a==='u')use=d.u;lib();$('lib').querySelector(`[data-${a}][aria-pressed=true]`)?.focus()};
$('works').onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;work=b.dataset.l;kind='';view='lib';draw();$('lib').scrollIntoView();$('lk').querySelector('button').focus({preventScroll:true})};
/* 입장: 거친 도트에서 원래 그림으로 또렷해진 뒤 페이지로 이동 */
let going=false;
function enter(t){const to=()=>{location.href=url(t.u)},G=$('go'),src=pic(t.f)||pic(t.i);if(!src){to();return}
 const c=G.querySelector('canvas'),x=c.getContext('2d'),W=innerWidth,H=innerHeight,im=new Image(),S=[10,18,32,56,100,190,Math.min(W*devicePixelRatio,1600)];im.onerror=to;
 im.onload=()=>{G.classList.add('on');let i=0;const st=()=>{const w=Math.round(S[i]),h=Math.max(1,Math.round(w*H/W)),k=Math.max(w/im.width,h/im.height);c.width=w;c.height=h;x.drawImage(im,(w-im.width*k)/2,(h-im.height*k)*.3,im.width*k,im.height*k);if(++i<S.length)setTimeout(st,170);else setTimeout(to,250)};st()};im.src=src}
document.addEventListener('click',e=>{const a=e.target.closest('a[data-w]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();const t=T[+a.dataset.w];if(going||!t||!url(t.u))return;going=true;const c=a.closest('.cd');if(c){c.classList.add('torn');setTimeout(()=>enter(t),560)}else enter(t)});
addEventListener('pageshow',e=>{if(e.persisted){going=false;$('go').classList.remove('on');draw()}});
$('nav').onclick=e=>{const v=e.target.dataset.v;if(v){view=v;if(v==='lib')work='*';draw();$('nav').querySelector(`[data-v=${v}]`).focus()}};
$('cat').onclick=e=>{const c=e.target.dataset.c;if(c!==undefined){cat=c;draw();$('cat').querySelector('[aria-pressed=true]').focus()}};
const I='#3a2230',calm=matchMedia('(prefers-reduced-motion:reduce)');
/* 도트 배경: 작은 캔버스에 그려 3배로 늘린다 */
const cv=$('sky'),cx=cv.getContext('2d');let W,H,bg,ST=[],BL=[],HZ;const SP=[['tent',.64,-52,0],['mush',.31,2,0],['cat',.38,2,0]].map(([f,...a])=>{const m=new Image();m.onload=()=>W&&frame();m.src=`home/img/${f}.png`;return[m,...a]});
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w,h)},disc=(g,X,Y,r,c)=>{for(let y=-r;y<=r;y++){const w=Math.floor(Math.sqrt(r*r-y*y+r*.8));R(g,X-w,Y+y,w*2+1,1,c)}};
const line=(g,a,b,c,d,k)=>{const n=Math.max(Math.abs(c-a),Math.abs(d-b))|0;for(let i=0;i<=n;i++)R(g,Math.round(a+(c-a)*i/n),Math.round(b+(d-b)*i/n),1,1,k)};
const track=x=>HZ-26-Math.round(20*Math.sin(x/17)+9*Math.sin(x/7.3));
function tree(g,x,y,s,c,d){R(g,x-1,y-6,3,6,'#7a4a3a');disc(g,x,y-6-s,s,I);disc(g,x,y-6-s,s-1,c);disc(g,x-1,y-7-s,Math.max(1,s-4),d)}
function size(){const r=cv.getBoundingClientRect(),k=3;W=Math.ceil(r.width/k);H=Math.ceil(r.height/k);cv.width=W;cv.height=H;HZ=H-34;
 bg=document.createElement('canvas');bg.width=W;bg.height=H;const g=bg.getContext('2d'),C=['#2f2a66','#443a80','#66509c','#9763ae','#d07fb0','#ffa9a3','#ffd0a0'],M=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 for(let y=0;y<HZ;y++){const f=y/HZ*(C.length-1),n=f|0,p=(f-n)*16;R(g,0,y,W,1,C[n]);g.fillStyle=C[n+1];for(let x=0;x<W;x++)if(M[(y%4)*4+x%4]<p-1)g.fillRect(x,y,1,1)}
 {const X=W*(W>300?.8:.9)|0,Y=H*(W>300?.3:.42)|0;for(let y=-11;y<=11;y++)for(let x=-11;x<=11;x++)if(x*x+y*y<125&&(x-5)**2+(y+3)**2>84)R(g,X+x,Y+y,1,1,'#fff3d9')}
 for(let i=0;i<W/70;i++){const x=(i*83+20)%W,y=H*(.2+.17*((i*7)%5)/5)|0;R(g,x,y,26,4,'#f3b6cf');R(g,x+5,y-3,13,3,'#ffd3df');R(g,x+3,y+4,18,2,'#c98bbd')}
 for(let x=0;x<W;x++){const y=HZ-16-Math.round(9*Math.sin(x/31)+5*Math.sin(x/13+2));R(g,x,y,1,HZ-y,'#8a5a9e')}
 if(W>300)for(let x=Math.round(W*.72);x<W;x++){const y=track(x);R(g,x,y,1,2,I);R(g,x,y+3,1,1,'#ff7fa5');if(x%8===0)R(g,x,y+4,1,HZ-y-4,'#4b3a72')}
 for(let x=0;x<W;x++){const y=HZ-5-Math.round(4*Math.sin(x/23+1));R(g,x,y,1,HZ-y,'#4f8f78')}
 R(g,0,HZ,W,H-HZ,'#8ed9a5');R(g,0,HZ,W,1,'#c4f0c8');for(let i=0;i<W*(H-HZ)/90;i++){const x=(i*47)%W,y=HZ+3+(i*29)%(H-HZ);R(g,x,y,2,1,'#7ccb95');R(g,x+1,y-1,1,1,'#7ccb95')}
 const pw=Math.min(70,W*.3);for(let y=HZ;y<H;y++){const w=pw+(y-HZ)*1.1;R(g,W/2-w/2,y,w,1,'#f7d9a8');R(g,W/2-w/2,y,2,1,'#d9ad78');R(g,W/2+w/2-2,y,2,1,'#d9ad78')}
 [[.03,8],[.075,10],[.25,8],[.29,6],[.71,7],[.76,9],[.93,10],[.975,7]].forEach(([x,s],i)=>tree(g,W*x|0,HZ+5+i%3*3,s,i%3?'#4fa87a':'#f08fb0',i%3?'#7ccb95':'#ffb9cc'));
 ST=Array.from({length:Math.round(W/5)},(_,i)=>[(i*61.7)%W|0,(i*37.3)%(HZ*.5)|0,i%7]);BL=[.12,.22,.8,.9].map((x,i)=>[x*W,HZ-i*40,['#ff7fa5','#ffd166','#8fd3ff','#c9a6ff'][i]]);frame()}
let n=0;function frame(){const g=cx;g.drawImage(bg,0,0);
 ST.forEach(([x,y,p])=>{const b=(n/3+p|0)%7;if(b){R(g,x,y,1,1,b>4?'#fff':'#cdb8f0');if(b===6){R(g,x-1,y,3,1,'#fff');R(g,x,y-1,1,3,'#fff')}}});
 const F=W>300?.76:.62,fx=Math.round(W*(W>300?.135:.12)),r=Math.round(37*F),fy=HZ-r-12;
 line(g,fx,fy,fx-15,HZ+3,I);line(g,fx,fy,fx+15,HZ+3,I);line(g,fx+1,fy,fx+16,HZ+3,'#ff7fa5');line(g,fx-1,fy,fx-16,HZ+3,'#ff7fa5');
 for(let a=0;a<64;a++){const A=a/64*6.283;R(g,Math.round(fx+Math.cos(A)*r),Math.round(fy+Math.sin(A)*r),2,2,a%4===(n>>2)%4?'#fff3b0':'#ff9abb')}
 for(let i=0;i<8;i++){const A=i/8*6.283+n*.012,x=Math.round(fx+Math.cos(A)*r),y=Math.round(fy+Math.sin(A)*r);line(g,fx,fy,x,y,'#6d5aa8');R(g,x-4,y,9,8,I);R(g,x-3,y+1,7,6,['#ff7fa5','#ffd166','#8ed9a5','#8fd3ff'][i%4]);R(g,x-2,y+2,5,2,'#fff')}disc(g,fx,fy,4,I);disc(g,fx,fy,2,'#ffd166');
 if(W>300){const a=W*.72,l=W-a,x=a+(n*.9)%(l+40)-20;for(let i=0;i<3;i++){const X=Math.round(x-i*9);if(X>a&&X<W){const y=track(X);R(g,X-4,y-6,8,6,I);R(g,X-3,y-5,6,4,['#ffd166','#8fd3ff','#ff7fa5'][i]);R(g,X-1,y-9,3,3,'#ffe0c2')}}}
 const N=Math.max(3,Math.round(W/90)),w=W/N;for(let s=0;s<N;s++)for(let x=0;x<w;x++){const y=2+Math.round(Math.sin(x/w*3.14)*9);R(g,s*w+x,y,1,1,I);if((x|0)%11===5){const k=((x/11|0)+(n>>2))%4;R(g,s*w+x-1,y+1,3,3,['#ffd166','#ff7fa5','#8fd3ff','#8ed9a5'][((x/11)|0)%4]);if(!k)R(g,s*w+x-1,y+1,2,2,'#fff')}}
 BL.forEach((b,i)=>{const y=Math.round(HZ-((n*.35+i*70)%(HZ+30))),x=Math.round(b[0]+3*Math.sin(n/14+i));line(g,x,y+5,x,y+13,I);disc(g,x,y,5,I);disc(g,x,y,4,b[2]);R(g,x-2,y-2,2,2,'#fff')});
 SP.forEach(([m,x,y],i)=>{if(W<300&&i<2||!m.complete||!m.naturalWidth)return;g.drawImage(m,Math.round((W<300?[0,0,.2][i]:x)*W),HZ+y)})}
/* 유령: 누르면 폴짝 뛰며 표정이 바뀌고, 가끔 눈을 깜빡인다 */
$('top').insertAdjacentHTML('beforeend',boo(0,'b3 path')+boo(1,'b3 air')+boo(2,'b3 field'));
$('home').insertAdjacentHTML('beforeend',boo(6,'b3 left')+boo(8,'b3 right'));
$('newsh').innerHTML=head('소식',5);$('playh').innerHTML=head('놀거리',7);$('libh').innerHTML=head('자료실',9);
const face=(b,f,ms)=>{b.style.setProperty('--f',f);clearTimeout(b.t);b.t=setTimeout(()=>{b.style.setProperty('--f',0);b.t=0},ms)};
document.addEventListener('click',e=>{const b=e.target.closest('.boo');if(!b)return;b.k=b.k?b.k%5+1:1+Math.random()*5|0;face(b,b.k,2600);b.classList.remove('hop');void b.offsetWidth;b.classList.add('hop')});
setInterval(()=>{if(document.hidden)return;const a=[...document.querySelectorAll('.boo')].filter(b=>!b.t&&b.offsetParent),b=a[Math.random()*a.length|0];if(b)face(b,6,170)},900);
let seen=true,tk=0;setInterval(()=>{if(!seen||document.hidden||$('go').classList.contains('on')||calm.matches&&++tk%2)return;n++;frame()},90);
const ro=new ResizeObserver(size);ro.observe(cv);const io=new IntersectionObserver(e=>{seen=e[0].isIntersecting});io.observe(cv);


fetch('home/list.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{T=d.items;N=d.recent||2;draw();fetch('home/lib.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{items:[]}).then(d=>{L=d.items.filter(x=>x.on&&(!x.w||T.some(t=>t.u===x.w&&t.on)));if(L.length)draw()}).catch(()=>{})}).catch(()=>{$('works').innerHTML='<p>목록을 불러오지 못했습니다. 새로고침해 주세요.</p>'});
}
