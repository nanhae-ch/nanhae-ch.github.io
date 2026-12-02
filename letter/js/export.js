// 편지를 그림(PNG)으로, 우편함을 한 권의 HTML로 저장
import { safeSvg, h } from './common.js';
import { paperDef, tileUrl, paperCss } from './papers.js';

const FONT = {
  gowun: ["'Gowun Batang'", 1], myeongjo: ["'Nanum Myeongjo'", 1], dodum: ["'Gowun Dodum'", 1],
  pen: ["'Nanum Pen Script'", 1.4], gaegu: ["'Gaegu'", 1.15], melody: ["'Hi Melody'", 1.2], poor: ["'Poor Story'", 1.1],
};

function wrap(ctx, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    if (!para) { out.push(''); continue; }
    let line = '';
    for (const word of para.split(/(\s+)/)) {
      if (ctx.measureText(line + word).width <= maxW) { line += word; continue; }
      if (line.trim()) { out.push(line.trimEnd()); line = ''; }
      // 한 낱말이 너무 길면 글자 단위로
      for (const ch of word.replace(/^\s+/, '')) {
        if (ctx.measureText(line + ch).width > maxW) { out.push(line); line = ''; }
        line += ch;
      }
    }
    out.push(line);
  }
  return out;
}

async function svgToImage(svgEl) {
  const src = new XMLSerializer().serializeToString(svgEl);
  const url = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' }));
  try { const img = new Image(); img.src = url; await img.decode(); return img; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}

// 편지 한 장을 PNG로
export async function saveLetterImage({ paper, font, to, body, from, date, item, filename }) {
  const P = paperDef(paper);
  const [family, scale] = FONT[font] || FONT.gowun;
  const W = 900, pad = 72, lineH = 58, fs = Math.round(26 * scale), maxW = W - pad * 2;
  await document.fonts.load(`${fs}px ${family}`, to + body + from).catch(() => {});
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = `${fs}px ${family}, serif`;
  const lines = wrap(ctx, body, maxW);
  let itemImg = null;
  if (item) {
    if (item.image) { try { itemImg = new Image(); itemImg.src = item.image; await itemImg.decode(); } catch { itemImg = null; } }
    else if (item.doodle) { const s = safeSvg(item.doodle); if (s) { s.setAttribute('width', '240'); s.setAttribute('height', '240'); itemImg = await svgToImage(s).catch(() => null); } }
  }
  ctx.font = `15px 'Gowun Batang', serif`;
  const descLines = item ? wrap(ctx, item.desc || '', maxW - 190) : [];
  const itemH = item ? Math.max(170, 60 + descLines.length * 24) + 30 : 0;
  const H = pad + 50 + lines.length * lineH + 50 + 30 + 40 + itemH + pad - 20;
  const dpr = 2;
  c.width = W * dpr; c.height = H * dpr; ctx.scale(dpr, dpr);

  // 종이
  ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
  if (P.tile) {
    try { const t = new Image(); t.src = tileUrl(P); await t.decode(); ctx.fillStyle = ctx.createPattern(t, 'repeat'); ctx.fillRect(0, 0, W, H); } catch { /* 무늬 없이 */ }
  }
  if (P.id === 'airmail') {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(12, 12, W - 24, H - 24); ctx.clip('evenodd');
    const cols = ['#c8423b', P.bg, '#2f5e9e', P.bg], ws = [10, 8, 10, 8];
    for (let x = -H, i = 0; x < W + H; i++) { const c = cols[i % 4], w = ws[i % 4]; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w * 1.41, 0); ctx.lineTo(x + w * 1.41 + H, H); ctx.lineTo(x + H, H); ctx.fill(); x += w * 1.41; }
    ctx.restore();
  }
  if (P.id === 'newyear') { ctx.fillStyle = '#b8323a'; ctx.fillRect(0, 0, W, 6); ctx.fillStyle = '#c9a24a'; ctx.fillRect(0, 9, W, 2); }
  // 종이 결 (가벼운 얼룩)
  for (let i = 0; i < 1400; i++) { ctx.fillStyle = `rgba(90,70,40,${Math.random() * 0.035})`; ctx.fillRect(Math.random() * W, Math.random() * H, 1.4, 1.4); }

  ctx.fillStyle = P.ink; ctx.textBaseline = 'alphabetic';
  ctx.font = `${fs}px ${family}, serif`;
  let y = pad + 20;
  ctx.fillText(to, pad, y);
  y += 40;
  ctx.strokeStyle = P.line; ctx.lineWidth = 1;
  for (const ln of lines) {
    ctx.fillText(ln, pad, y + lineH - 18);
    ctx.beginPath(); ctx.moveTo(pad, y + lineH); ctx.lineTo(W - pad, y + lineH); ctx.stroke();
    y += lineH;
  }
  y += 50;
  ctx.textAlign = 'right'; ctx.fillText(from, W - pad, y);
  ctx.font = `15px 'Gowun Batang', serif`; ctx.globalAlpha = .7; ctx.fillText(date, W - pad, y + 30); ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  y += 60;
  if (item) {
    ctx.setLineDash([6, 5]); ctx.strokeStyle = P.line; ctx.strokeRect(pad, y, maxW, itemH - 30); ctx.setLineDash([]);
    if (itemImg) ctx.drawImage(itemImg, pad + 16, y + 16, 140, 140);
    else { ctx.font = '70px serif'; ctx.fillText('🎁', pad + 50, y + 110); }
    ctx.font = `13px 'Gowun Batang', serif`; ctx.globalAlpha = .7; ctx.fillText('함께 들어 있던 것', pad + 176, y + 34); ctx.globalAlpha = 1;
    ctx.font = `bold 19px 'Gowun Batang', serif`; ctx.fillText(item.name, pad + 176, y + 62);
    ctx.font = `15px 'Gowun Batang', serif`;
    descLines.forEach((ln, i) => ctx.fillText(ln, pad + 176, y + 90 + i * 24));
  }
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  download(blob, filename);
}

export function download(blob, filename) {
  const a = h('a', { href: URL.createObjectURL(blob), download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dt = t => t ? new Date(t).toLocaleString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

function itemPic(r) {
  if (r.image) return `<img src="${esc(r.image)}" alt="${esc(r.item?.name)}">`;
  const s = safeSvg(r.doodle);
  return s ? new XMLSerializer().serializeToString(s) : '<span style="font-size:2.4rem">🎁</span>';
}

// 우편함 하나를 책처럼 한 장의 HTML로
export async function saveMailboxHtml({ title, character, persona, letters, summary }) {
  const css = await fetch('css/paper.css').then(r => r.text()).catch(() => '');
  const list = [...letters].sort((a, b) => a.sentAt - b.sentAt);
  const items = list.filter(l => l.reply?.item);
  const who = persona.id === 'me' ? '나 자신' : (persona.name || '이름 없는 페르소나');
  const first = list[0]?.sentAt, last = list[list.length - 1]?.reply?.arrivedAt || list[list.length - 1]?.sentAt;

  const letterHtml = list.map(l => {
    const mine = `<div class="divider"><span>${esc(dt(l.sentAt))} · 보냄${l.seasonName ? ` · ✦ ${esc(l.seasonName)}` : ''}</span></div>
<article class="letter paper-${esc(l.paper)} font-${esc(l.font)}"><div class="to">To. ${esc(l.characterName)}</div><div class="body">${esc(l.body)}</div><div class="from">From. ${esc(l.personaName || '')}</div></article>`;
    if (!l.reply) return mine + `<p class="wait">${l.track?.stage === 'failed' ? '답장을 받지 못한 편지' : '아직 답장을 기다리는 중'}</p>`;
    const r = l.reply;
    return mine + `<div class="divider"><span>${esc(dt(r.arrivedAt))} · 받음</span></div>
<article class="letter paper-${esc(r.paper || l.characterPaper || 'cream')} font-${esc(r.font || l.characterFont || 'gowun')}"><div class="to">To. ${esc(l.personaName || '')}</div><div class="body">${esc(r.letter)}</div><div class="from">From. ${esc(l.characterName)}</div></article>
${r.item ? `<div class="item"><div class="pic">${itemPic(r)}</div><div><div class="small muted">함께 들어 있던 것</div><div class="nm">${esc(r.item.name)}</div><div class="small">${esc(r.item.desc)}</div></div></div>` : ''}`;
  }).join('\n');

  const html = `<!doctype html>
<html lang="ko" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(character.name)} × ${esc(who)} — ${esc(title)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&family=Gowun+Dodum&family=Nanum+Myeongjo:wght@400;700&family=Nanum+Pen+Script&family=Gaegu&family=Hi+Melody&family=Poor+Story&display=swap">
<style>${css}
${paperCss()}
.book{max-width:720px;margin:0 auto;padding:28px 14px 60px;display:grid;gap:18px}
.cover{text-align:center;padding:42px 24px}
.cover .emo{font-size:3rem}
.cover h1{font-size:1.8rem;margin:.2em 0}
.divider{text-align:center;font-size:.8rem;color:var(--ink-soft);margin:14px 0 -4px}
.divider span{background:var(--desk);padding:0 10px}
.divider{background:linear-gradient(var(--line),var(--line)) center/100% 1px no-repeat}
.wait{text-align:center;color:var(--ink-soft);font-size:.85rem}
.album{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.album figure{margin:0;text-align:center}
.album .pic{width:100%;aspect-ratio:1;display:grid;place-items:center;background:#fffdf6;border:1px solid var(--line);border-radius:3px;overflow:hidden}
.album .pic img,.album .pic svg{width:100%;height:100%;object-fit:contain}
.album figcaption{font-size:.85rem;margin-top:4px}
.prose{white-space:pre-wrap}
nav.toc{display:flex;gap:14px;justify-content:center;font-size:.9rem}
@media print{.letter{break-inside:avoid}}
</style></head><body>
<main class="book">
<section class="sheet cover">
 <div class="emo">${esc(character.emoji || '✉️')}</div>
 ${character.work ? `<div class="muted small">${esc(character.work)}</div>` : ''}
 <h1>${esc(character.name)}에게 보낸 편지</h1>
 <p class="muted">보낸 이 · ${esc(who)}</p>
 <p class="small muted">${esc(dt(first))} ~ ${esc(dt(last))} · 편지 ${list.length}통 · 답장 ${list.filter(l => l.reply).length}통</p>
 <nav class="toc"><a href="#letters">편지</a>${items.length ? '<a href="#album">모음</a>' : ''}<a href="#me">나</a></nav>
</section>
<section id="letters" style="display:grid;gap:14px">${letterHtml}</section>
${items.length ? `<section id="album" class="sheet"><h2>함께 받은 것 · ${items.length}</h2><div class="album">${items.map(l => `<figure><div class="pic">${itemPic(l.reply)}</div><figcaption><b>${esc(l.reply.item.name)}</b></figcaption></figure>`).join('')}</div></section>` : ''}
<section id="me" class="sheet"><h2>나</h2>
 <p><strong>${esc(who)}</strong></p>
 ${persona.desc ? `<p class="prose">${esc(persona.desc)}</p>` : ''}
 ${persona.memory ? `<h3>함께 간직한 기억</h3><p class="prose">${esc(persona.memory)}</p>` : ''}
 ${summary ? `<h3>편지로 쌓인 기억</h3><p class="prose">${esc(summary)}</p>` : ''}
</section>
<p class="small muted" style="text-align:center">${esc(title)} · ${esc(dt(Date.now()))}에 저장</p>
</main></body></html>`;
  download(new Blob([html], { type: 'text/html' }), `${character.name}-${who}-편지첩.html`);
}
