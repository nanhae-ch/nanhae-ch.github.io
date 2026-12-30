// 별, 은하수 가루, 빛무리, 등불, 별똥별. 화면이 넓을수록 수도 늘어난다. 윈도우 애니메이션 효과가 꺼져 있어도 그대로 보인다(느리고 잔잔한 움직임뿐)
const Sky=(()=>{
  const c=document.getElementById('fx'),x=c.getContext('2d'),R=Math.random;let W,H,d,st=[],mw=[],gl=[],la=[],shoot=null,nextShoot=4,acc='#f9bd4a',last=0;
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  const glow=(col,s=128)=>{const k=document.createElement('canvas');k.width=k.height=s;const y=k.getContext('2d'),g=y.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2),[r,v,b]=rgb(col);g.addColorStop(0,`rgba(${r},${v},${b},.85)`);g.addColorStop(.25,`rgba(${r},${v},${b},.32)`);g.addColorStop(1,`rgba(${r},${v},${b},0)`);y.fillStyle=g;y.fillRect(0,0,s,s);return k};
  const lamp=(()=>{const k=document.createElement('canvas');k.width=120;k.height=150;const y=k.getContext('2d'),g=y.createLinearGradient(0,10,0,140);g.addColorStop(0,'#e9783a');g.addColorStop(.55,'#ffb95c');g.addColorStop(1,'#fff0b8');y.fillStyle=g;y.beginPath();y.moveTo(34,14);y.quadraticCurveTo(60,2,86,14);y.quadraticCurveTo(116,60,92,134);y.quadraticCurveTo(60,146,28,134);y.quadraticCurveTo(4,60,34,14);y.fill();y.strokeStyle='#b9502a88';y.lineWidth=2;for(const q of[-18,0,18]){y.beginPath();y.moveTo(60+q*.7,9);y.quadraticCurveTo(60+q*1.7,64,60+q,139);y.stroke()}y.fillStyle='#a8482688';y.beginPath();y.ellipse(60,136,32,7,0,0,7);y.fill();return k})();
  let gs=glow('#ffffff'),ga=glow(acc),gw=glow('#ffb65c');
  function size(){d=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;c.width=W*d;c.height=H*d;const A=W*H;
    st=Array.from({length:Math.min(420,Math.max(110,A/4600|0))},()=>({x:R()*W,y:R()**1.3*H*.9,r:R()**3*1.7+.5,p:R()*7,s:.5+R()*1.6,big:R()<.09}));
    mw=Array.from({length:Math.min(420,A/4200|0)},()=>{const t=R(),q=(R()+R()+R()-1.5)*.17;return{x:t*W,y:(.55-t*.5+q)*H*(W<H?.62:1),p:R()*7,s:.4+R(),r:R()*.9+.3}});
    gl=Array.from({length:Math.round(10+Math.min(16,A/120000))},()=>({x:R()*W,y:H*(.25+R()*.75),r:40+R()*120,p:R()*7,v:.05+R()*.12,a:.10+R()*.16,w:R()<.5}));
    la=Array.from({length:W<700?5:Math.min(12,W/150|0)},()=>({x:R()*W,y:R()*H,s:.12+R()**2*.26,p:R()*7,v:4+R()*7}))}
  function draw(ms){requestAnimationFrame(draw);if(ms-last<32||document.hidden)return;const dt=Math.min(.1,(ms-last)/1000);last=ms;const t=ms/1000;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';
    for(const g of gl){g.x+=Math.sin(t*g.v+g.p)*.18;x.globalAlpha=g.a*(.6+.4*Math.sin(t*.5+g.p));const r=g.r,yy=g.y+Math.sin(t*g.v*2+g.p)*18;x.drawImage(g.w?gw:ga,g.x-r,yy-r,r*2,r*2)}
    x.fillStyle='#fff';for(const s of mw){x.globalAlpha=.12+.5*Math.max(0,Math.sin(t*s.s+s.p))**2;x.fillRect(s.x,s.y,s.r*1.5,s.r*1.5)}
    for(const s of st){const a=.25+.75*(.5+.5*Math.sin(t*s.s+s.p))**2;x.globalAlpha=a;if(s.big){const r=9+a*9;x.drawImage(gs,s.x-r,s.y-r,r*2,r*2);const l=3+a*7;x.fillRect(s.x-l,s.y-.45,l*2,.9);x.fillRect(s.x-.45,s.y-l,.9,l*2)}else x.fillRect(s.x-s.r/2,s.y-s.r/2,s.r,s.r)}
    for(const l of la){l.y-=l.v*dt;if(l.y<-90){l.y=H+60;l.x=R()*W}const X=l.x+Math.sin(t*.25+l.p)*22,w=120*l.s,h=150*l.s,f=.8+.2*Math.sin(t*2.1+l.p);x.globalCompositeOperation='lighter';x.globalAlpha=.55*f;x.drawImage(gw,X-w*1.7,l.y-w*1.5,w*3.4,w*3.4);x.globalCompositeOperation='source-over';x.globalAlpha=.55+l.s;x.drawImage(lamp,X-w/2,l.y-h/2,w,h)}
    x.globalCompositeOperation='lighter';if(!shoot&&t>nextShoot){shoot={x:W*(.3+R()*.7),y:H*R()*.3,t:0};nextShoot=t+7+R()*9}
    if(shoot){shoot.t+=dt*1.1;const q=shoot.t,X=shoot.x-q*W*.35,Y=shoot.y+q*H*.22,g=x.createLinearGradient(X,Y,X+120,Y-60);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');x.globalAlpha=Math.max(0,Math.sin(Math.min(1,q)*Math.PI));x.strokeStyle=g;x.lineWidth=1.6;x.beginPath();x.moveTo(X,Y);x.lineTo(X+120,Y-60);x.stroke();if(q>1)shoot=null}
    x.globalAlpha=1}
  let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(innerWidth!==W||Math.abs(innerHeight-H)>120)size()},150)});size();requestAnimationFrame(draw);
  return{tint(h){ga=glow(h)}}
})();
