// 저장용 그림을 캔버스에 그린다. sheet()=운세 종이, charm()=부적, pair()=세트
const pics={};
// 파일을 받아 blob으로 읽어야 어디에 올려도 저장(toBlob)이 막히지 않는다
const pic=s=>pics[s]??=(async()=>{try{const r=await fetch(s);if(!r.ok)throw Error(s);const i=new Image;i.src=URL.createObjectURL(await r.blob());await i.decode();return i}catch(e){delete pics[s];throw e}})();
const pad2=n=>String(n).padStart(2,'0');
const canvas=(w,h,k)=>{const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const x=c.getContext('2d');x.scale(k,k);x.imageSmoothingQuality='high';x.W=w;x.H=h;return x};
const box=(r,w,h)=>({x:r[0]*w,y:r[1]*h,w:(r[2]-r[0])*w,h:(r[3]-r[1])*h});
function wrap(x,t,w){const o=[];let l='';for(const s of t.split(/\s+/)){const n=l?l+' '+s:s;if(l&&x.measureText(n).width>w){o.push(l);l=s}else l=n}if(l)o.push(l);return o}
const fam=c=>`"f-${c.id}","x-${c.id}",ui,serif`;
// 받는 사람 이름. 존댓말 쓰는 사람은 "님께", 나머지는 "에게"
const POLITE=new Set(['cassian','albrecht','genma','seomugeon','ivern','silia','elian','ian','odelia']);
const toName=S=>{const n=(S.to||'').trim();return!n?'':POLITE.has(S.char.id)?n.replace(/\s*님$/,'')+' 님께':n+'에게'};
const inkFont=async(S,t)=>{const c=S.char;await document.fonts.load(`30px "f-${c.id}"`,t+c.name);if(S.to)await document.fonts.load(`30px "x-${c.id}"`,toName(S))};
// 문단들을 상자 안에 꼭 맞는 가장 큰 글씨로 쓴다
function write(x,ps,b,c,ink,{max=34,rule=false,gap=.75,center=false,mid=false}={}){
  let s=max,ls,lh,H;const g=rule?1:gap;
  for(;s>12;s-=.5){x.font=`${s*c.z}px ${fam(c)}`;lh=s*1.62;ls=ps.map(p=>wrap(x,p,b.w));if(center)ls=ps.map((p,i)=>{let w=b.w,l=ls[i];while(w>b.w*.4){const q=wrap(x,p,w-=12);if(q.length>ls[i].length)break;l=q}return l});H=(ls.flat().length+g*(ps.length-1))*lh;if(H<=b.h)break}
  let y=b.y+(mid?(b.h-H)/2:0);x.fillStyle=ink;x.textBaseline='alphabetic';x.textAlign=center?'center':'left';
  const line=y=>{x.save();x.globalAlpha=.22;x.fillRect(b.x,y+lh*.93,b.w,1.2);x.restore()};
  ls.forEach((l,i)=>{l.forEach(t=>{if(rule)line(y);const X=center?b.x+b.w/2:b.x;x.fillText(t,X,y+lh*.7);if(c.id==='ivern'){x.save();x.strokeStyle=ink;x.lineWidth=.6;x.strokeText(t,X,y+lh*.7);x.restore()}y+=lh});if(i<ls.length-1){if(rule)line(y);y+=lh*g}});
  return{size:s,bottom:y}
}
function columns(name){const o=[''];for(const w of name.split(' ')){const l=o[o.length-1];if(l&&(l+w).length>5)o.push(w);else o[o.length-1]=l?l+' '+w:w}return o}
const vlen=c=>c.length-.55*(c.split(' ').length-1); // 세로쓰기 길이(띄어쓰기는 반 칸)
async function head(x,S,b,ink){
  const k=S.kw,im=await pic(`img/k/${S.kind==='kuji'?'ink':'color'}/${pad2(k.no)}.webp`);x.fillStyle=ink;x.textBaseline='middle';x.textAlign='center';
  if(S.kind==='kuji'){
    const ring=await pic('img/ring.webp'),cs=columns(k.name),n=Math.max(...cs.map(vlen)),d=Math.min(b.h,b.w*.72),f=Math.min(d*.18,d*.78/n/1.12),cw=f*1.25,gap=d*.12,W=d+gap+cw*cs.length,l=b.x+(b.w-W)/2,t=b.y+(b.h-d)/2;
    x.save();x.globalCompositeOperation='multiply';x.drawImage(im,l+d*.13,t+d*.13,d*.74,d*.74);x.restore();x.drawImage(ring,l,t,d,d);
    const X=l+d+gap+cw*(cs.length-.5),tag=f*.5,th=k.branch.length*tag*1.15+tag*.7,total=th+f*.4+n*f*1.12,y0=t+(d-total)/2;
    x.fillRect(X-tag*.85,y0,tag*1.7,th);x.save();x.fillStyle='#fdf6e8';x.font=`${tag}px ui`;[...k.branch].forEach((c,i)=>x.fillText(c,X,y0+tag*.95+i*tag*1.15));x.restore();
    x.font=`700 ${f}px ui`;cs.forEach((c,j)=>{let y=y0+th+f*.9;for(const h of c){x.fillText(h,l+d+gap+cw*(cs.length-.5-j),y);y+=f*(h===' '?.5:1.12)}})
  }else{
    const d=Math.min(b.w,b.h*.78),f=Math.min(b.h*.13,b.w/(k.name.length+1));x.save();x.globalCompositeOperation='multiply';x.drawImage(im,b.x+(b.w-d)/2,b.y,d,d);x.restore();
    x.font=`700 ${f}px ui`;x.fillText(k.name,b.x+b.w/2,b.y+d+f*.72)
  }
}
async function cover(x,src,w,h){const i=await pic(src),s=Math.max(w/i.width,h/i.height);x.drawImage(i,(w-i.width*s)/2,(h-i.height*s)/2,i.width*s,i.height*s)}
async function sheet(S,frame,{bare=false,k=1.5}={}){
  const T=THEMES[S.theme],c=S.char,ps=letterParts(S),D=`img/t/${S.theme}/`;if(toName(S))ps.unshift(toName(S));await inkFont(S,ps.join(''));await document.fonts.load('700 30px ui',S.kw.name);await document.fonts.load('30px ui',S.kw.branch);
  let x;
  if(frame==='omikuji'){
    x=canvas(1024,1720,k);const ink='#22355f';x.fillStyle='#fbf4e4';x.fillRect(0,0,1024,1720);x.strokeStyle=ink;x.lineWidth=4;x.strokeRect(44,44,936,1632);x.lineWidth=1.5;x.strokeRect(56,56,912,1608);
    await head(x,S,{x:110,y:104,w:804,h:470},ink);x.fillStyle=ink;x.globalAlpha=.4;x.fillRect(110,614,804,1.5);x.globalAlpha=1;
    write(x,ps,{x:118,y:656,w:788,h:900},c,ink,{max:46,mid:true});sign(x,c,906,1622,ink);return x
  }
  const p=spot(S.theme,frame),cut=toName(S)?3:2;
  if(frame==='letter'){x=canvas(1024,1536,k);x.drawImage(await pic(D+'letter.webp'),0,0,1024,1536)}
  if(frame==='postcard'){x=canvas(1536,1024,k);x.drawImage(await pic(D+'postcard.webp'),0,0,1536,1024)}
  if(frame==='scroll'||frame==='storybook'){
    const[w,h]=frame==='scroll'?[887,1774]:[1536,1024],m=bare?0:70;x=canvas(w+2*m,h+2*m,k);if(!bare)await cover(x,D+(w>h?'bg-pc':'bg-m')+'.webp',x.W,x.H);x.translate(m,m);x.save();x.shadowColor='#0007';x.shadowBlur=36*k;x.shadowOffsetY=12*k;x.drawImage(await pic(D+frame+'.webp'),0,0,w,h);x.restore();x.W=w;x.H=h
  }
  const at=r=>box(r,x.W,x.H);await head(x,S,at(p.head),T.ink);
  if(frame==='storybook'){write(x,ps.slice(0,cut),at(p.left),c,T.ink,{max:30});const r=at(p.right);signed(x,ps.slice(cut),r,c,T.ink,{max:31,mid:true})}
  else{const r=at(p.text);signed(x,ps,r,c,T.ink,{max:42,rule:frame==='letter',mid:frame!=='letter'})}
  return x
}
function signed(x,ps,r,c,ink,o){const w=write(x,ps,{...r,h:r.h-64},c,ink,o);sign(x,c,r.x+r.w,Math.min(w.bottom+58,r.y+r.h),ink)}
function toward(x,S,X,Y){const t=toName(S),c=S.char;if(!t)return;x.fillStyle=THEMES[S.theme].ink;x.textAlign='left';x.textBaseline='alphabetic';x.font=`${34*c.z}px ${fam(c)}`;x.fillText(t,X,Y,420);if(c.id==='ivern'){x.strokeStyle=x.fillStyle;x.lineWidth=.8;x.strokeText(t,X,Y,420)}}
function sign(x,c,X,Y,ink){x.fillStyle=ink;x.textAlign='right';x.textBaseline='alphabetic';x.font=`${34*c.z}px ${fam(c)}`;x.fillText(c.name,X,Y);if(c.id==='ivern'){x.strokeStyle=ink;x.lineWidth=.8;x.strokeText(c.name,X,Y)}}
async function drawing(x,S,cx,cy,d,round){ // round면 그림 중심에 맞춘 원으로 꽉 채움. 부적 그림이 아직 없으면 자리만 표시
  const a=S.amu;if(S.meta.amu.includes(a.type)){const i=await pic(`img/a/${S.char.id}/${a.type}${round?'-r':''}.webp`),k=x.getTransform().a;x.save();
    if(round){x.beginPath();x.arc(cx,cy,d/2,0,7);x.clip();x.drawImage(i,cx-d/2,cy-d/2,d,d);const g=x.createRadialGradient(cx,cy,d*.42,cx,cy,d*.5);g.addColorStop(0,'#3a240000');g.addColorStop(1,'#3a240026');x.fillStyle=g;x.fillRect(cx-d/2,cy-d/2,d,d)}
    else{const s=d/Math.max(i.width,i.height);x.shadowColor='#0005';x.shadowBlur=14*k;x.shadowOffsetY=5*k;x.drawImage(i,-i.width*s/2+cx,-i.height*s/2+cy,i.width*s,i.height*s)}
    x.restore();return}
  const ink=THEMES[S.theme].ink;x.save();x.strokeStyle=x.fillStyle=ink;x.globalAlpha=.4;x.lineWidth=2;x.setLineDash([10,12]);x.beginPath();x.arc(cx,cy,d*.36,0,7);x.stroke();x.globalAlpha=.8;x.textAlign='center';x.textBaseline='middle';const n=a.drawing;let f=Math.min(d*.075,d*.62/n.length);x.font=`700 ${f}px ui`;x.fillText(n,cx,cy-d*.02);x.font=`${d*.042}px ui`;x.fillText('그림 자리',cx,cy+d*.07);x.restore()
}
async function charm(S,frame,{bare=false,k=1.5}={}){
  const T=THEMES[S.theme],c=S.char,D=`img/t/${S.theme}/`;await inkFont(S,S.amu.comment);await document.fonts.load('30px ui',S.amu.drawing);await document.fonts.load('700 30px ui',S.amu.drawing);
  const x=canvas(1080,1440,k);if(!bare)await cover(x,D+'bg-m.webp',1080,1440);
  if(frame==='plain'){
    x.save();x.shadowColor='#0008';x.shadowBlur=40*k;x.shadowOffsetY=14*k;x.fillStyle=T.paper;x.fillRect(90,80,900,1280);x.restore();await drawing(x,S,540,540,800,false);
    write(x,[S.amu.comment],{x:150,y:975,w:780,h:260},c,T.ink,{max:46,mid:true,center:true});sign(x,c,930,1310,T.ink);toward(x,S,150,1310);return x
  }
  const p=spot(S.theme,'amulet'),d=960,X=60,Y=40;x.save();x.shadowColor='#0007';x.shadowBlur=36*k;x.shadowOffsetY=12*k;const has=S.meta.amu.includes(S.amu.type);if(has&&p.disc){x.fillStyle=T.paper;x.beginPath();x.arc(X+d*p.cx,Y+d*p.cy,d*p.fill,0,7);x.fill()}else x.drawImage(await pic(D+'amulet.webp'),X,Y,d,d);x.restore();
  await drawing(x,S,X+d*(p.cx||.5),Y+d*(p.cy||.5),d*(has?p.fill:p.r)*2,true);if(has){const t=await pic(D+'amulet-top.webp'),fx=S.theme==='lineflower'&&c.id==='mushi'&&S.amu.type==='wealth';x.save();if(fx){x.translate(2*(X+d*p.cx),0);x.scale(-1,1)}x.drawImage(t,X,Y,d,d);x.restore()}/* 무시의 셋째 물고기가 오른쪽 아래라 꽃을 왼쪽으로 */
  x.save();x.shadowColor='#0007';x.shadowBlur=26*k;x.shadowOffsetY=8*k;x.fillStyle=T.paper;x.fillRect(90,1050,900,320);x.restore();x.strokeStyle=T.acc;x.lineWidth=2;x.strokeRect(104,1064,872,292);
  write(x,[S.amu.comment],{x:150,y:1084,w:780,h:200},c,T.ink,{max:44,mid:true,center:true});sign(x,c,944,1330,T.ink);toward(x,S,136,1330);return x
}
async function pair(S,f,g){
  const a=(await sheet(S,f,{bare:true,k:1.25})).canvas,b=(await charm(S,g,{bare:true,k:1.25})).canvas,wide=a.width>a.height,m=60;let W,H,ra,rb;
  if(wide){W=1536;const w=W-2*m,h=w*a.height/a.width,bw=800,bh=bw*b.height/b.width;H=h+bh+3*m;ra=[m,m,w,h];rb=[(W-bw)/2,2*m+h,bw,bh]}
  else{H=1536;const h=H-2*m,w=h*a.width/a.height,bw=Math.min(860,h*b.width/b.height),bh=bw*b.height/b.width;W=w+bw+3*m;ra=[m,m,w,h];rb=[2*m+w,(H-bh)/2,bw,bh]}
  const x=canvas(Math.round(W),Math.round(H),1.25);await cover(x,`img/t/${S.theme}/${W>H?'bg-pc':'bg-m'}.webp`,W,H);
  x.save();x.shadowColor='#0007';x.shadowBlur=40;x.shadowOffsetY=12;x.drawImage(a,...ra);x.restore();x.drawImage(b,...rb);return x
}
const letterParts=S=>[S.char.greetings[S.gi],S.char.fortunes[S.kw.no-1],S.char.advice[S.kw.branch][S.ai],S.char.cheer[S.kw.branch][S.ci],S.char.closing];
