// 게스트·관리자 공용
export const API = window.LETTERS_API;

export { PAPERS, PAPER_DEFS, PAPER_GROUPS, paperDef } from './papers.js';
import { paperDef as _pd } from './papers.js';
export const FONTS = [
  ['gowun', '고운바탕'], ['myeongjo', '나눔명조'], ['dodum', '고운돋움'], ['pen', '나눔손글씨 펜'],
  ['gaegu', '개구'], ['melody', '하이멜로디'], ['poor', '푸어스토리'],
];
export const paperName = id => _pd(id).name;

export async function api(path, { method = 'GET', body, code, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (code) headers['X-Mail-Code'] = code;
  if (token) headers.Authorization = 'Bearer ' + token;
  let r;
  try {
    r = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw Object.assign(new Error('우체국에 닿지 않아요. 잠시 뒤 다시 시도해 주세요.'), { status: 0 });
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || `오류 ${r.status}`), { status: r.status });
  return j;
}

// 느린 우편함 로고 (우체통 + 봉투 + 달팽이 소인)
export const LOGO_SVG = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<rect x="29" y="38" width="6" height="20" rx="1.5" fill="#6b5340"/>
<path d="M18 58h28" stroke="#6b5340" stroke-width="2.5" stroke-linecap="round"/>
<path d="M12 40V26a13 13 0 0 1 13-13h18a11 11 0 0 1 11 11v16z" fill="#a3453a"/>
<path d="M12 40V26a13 13 0 0 1 26 0v14z" fill="#86352c"/>
<rect x="17" y="21" width="16" height="11" rx="1.5" fill="#fbf6ea" transform="rotate(-8 25 26)"/>
<path d="M17.4 22.2l7.8 5.2 7.4-7.4" fill="none" stroke="#c9b48f" stroke-width="1.3" transform="rotate(-8 25 26)"/>
<circle cx="25.6" cy="28.6" r="2.4" fill="#c45a4c"/>
<rect x="48.5" y="12" width="2.4" height="17" rx="1" fill="#6b5340"/>
<path d="M50.9 12h9l-2.4 3.2 2.4 3.2h-9z" fill="#d9a441"/>
<path d="M40 33.5c0-3 2.4-5 5-5s4.6 2 4.6 4.3c0 1.8-1.4 3.2-3.2 3.2" fill="none" stroke="#f3dccb" stroke-width="1.6" stroke-linecap="round"/>
<path d="M38 36.5h12" stroke="#f3dccb" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;
export const logo = (size = 28) => { const s = h('span', { class: 'logo', style: `width:${size}px;height:${size}px;display:inline-block;flex:none` }); s.innerHTML = LOGO_SVG; return s; };

// 화면 테마
export function initTheme(btn) {
  const saved = localStorage.getItem('lw.theme');
  const sys = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const set = t => { document.documentElement.dataset.theme = t; if (btn) btn.textContent = t === 'dark' ? '☀' : '☾'; if (btn) btn.title = t === 'dark' ? '밝게' : '어둡게'; };
  set(saved || sys);
  btn?.addEventListener('click', () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('lw.theme', t); set(t);
  });
}

// 작은 DOM 도우미
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);

export const len = s => [...(s || '')].length;
// 글자 수 표시 붙이기
export function counted(input, max, onInput) {
  const c = h('div', { class: 'counter' });
  const upd = () => { const n = len(input.value); c.textContent = `${n.toLocaleString()} / ${max.toLocaleString()}자`; c.classList.toggle('over', n > max); };
  input.addEventListener('input', () => { upd(); onInput?.(input.value); });
  upd();
  return h('div', {}, input, c);
}

let toastT;
export function toast(msg, ms = 3200) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t);
  clearTimeout(toastT); toastT = setTimeout(() => t.remove(), ms);
}

export function confirmBox(title, text, okLabel = '확인') {
  return new Promise(res => {
    const d = h('dialog', {},
      h('div', { class: 'sheet' }, h('h3', {}, title), h('p', { class: 'muted', style: 'white-space:pre-wrap' }, text),
        h('div', { class: 'row end' },
          h('button', { class: 'btn', onclick: () => { d.close(); res(false); } }, '그만두기'),
          h('button', { class: 'btn primary', onclick: () => { d.close(); res(true); } }, okLabel))));
    d.addEventListener('close', () => { d.remove(); res(false); });
    document.body.append(d); d.showModal();
  });
}

export const fmtTime = t => new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
export function fromNow(t) {
  const d = t - Date.now();
  if (d <= 60_000) return '곧';
  const m = Math.round(d / 60_000);
  if (m < 60) return `약 ${m}분 뒤`;
  const hr = Math.round(m / 60);
  if (hr < 24) return `약 ${hr}시간 뒤`;
  return `약 ${Math.round(hr / 24)}일 뒤`;
}

// AI가 그린 SVG를 안전하게 정리 (허용한 도형·속성만 남김)
const SVG_TAGS = new Set(['svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon']);
const SVG_ATTRS = new Set(['viewBox', 'width', 'height', 'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'points', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'fill-opacity', 'stroke-opacity', 'transform', 'xmlns']);
export function safeSvg(src) {
  if (!src) return null;
  const doc = new DOMParser().parseFromString(src, 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || root.nodeName !== 'svg' || doc.querySelector('parsererror')) return null;
  const walk = el => {
    for (const c of [...el.children]) {
      if (!SVG_TAGS.has(c.nodeName)) { c.remove(); continue; }
      walk(c);
    }
    for (const a of [...el.attributes]) {
      if (!SVG_ATTRS.has(a.name) || /url\(|javascript|expression/i.test(a.value)) el.removeAttribute(a.name);
    }
  };
  walk(root);
  root.removeAttribute('width'); root.removeAttribute('height');
  if (!root.getAttribute('viewBox')) root.setAttribute('viewBox', '0 0 120 120');
  return document.importNode(root, true);
}

// 받은 그림을 작게 줄여 (localStorage 용량 아끼기)
export async function shrinkImage(dataUrl, max = 360) {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  try {
    const img = new Image();
    img.src = dataUrl; await img.decode();
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const out = c.toDataURL('image/webp', 0.82);
    return out.startsWith('data:image/webp') ? out : c.toDataURL('image/jpeg', 0.82);
  } catch { return null; }
}

// 맨 위로 버튼 (한 번만 만들어 둠)
export function backToTop() {
  if (document.querySelector('.back-top')) return;
  const b = h('button', { class: 'back-top', title: '맨 위로', 'aria-label': '맨 위로', onclick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) });
  b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V6M6 12l6-6 6 6"/></svg>';
  document.body.append(b);
  const upd = () => b.classList.toggle('show', window.scrollY > 320);
  window.addEventListener('scroll', upd, { passive: true }); upd();
}
