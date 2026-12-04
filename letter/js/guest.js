import { api, h, $, initTheme, counted, len, toast, confirmBox, fmtTime, fromNow, safeSvg, shrinkImage, logo, backToTop, PAPER_DEFS, PAPER_GROUPS, FONTS, paperName } from './common.js';
import { saveLetterImage, saveMailboxHtml } from './export.js';

const STAGES = [['sent', '보냄'], ['transit', '건너가는 중'], ['received', '받음'], ['writing', '답장 쓰는 중'], ['returning', '오는 중'], ['arrived', '도착']];
const NOTE = {
  transit: '편지가 건너가고 있어요',
  received: '편지가 닿았어요. 천천히 읽고 있을 거예요',
  writing: '답장을 쓰고 있어요',
  returning: '답장이 건너오고 있어요',
  arrived: '답장이 도착했어요',
  failed: '우체국 사정(연결·서버 상태)이 좋지 않아 답장이 오지 못했어요. 우표는 돌려드렸어요.',
  blocked: '편지 내용이 답장 서비스의 내용 제한(검열)에 걸려 답장이 오지 못했어요. 이 경우 우표는 돌려드리지 않아요.',
  gone: '우체국에서 이 편지를 더 찾을 수 없어요.',
};
const SLOW_NOTE = '편지가 몰리면 좀 느려질 수도 있어요. 편지는 천천히 도착합니다.';
const BADGE = { transit: '가는 중', received: '받음', writing: '답장 쓰는 중', returning: '오는 중', arrived: '도착', failed: '배달 실패', blocked: '검열로 반송', gone: '확인 불가' };
// 실패 중에서도 검열(내용 제한)이면 따로 안내 — 서버가 failKind로 알려 줌
const failKey = (l, st) => st === 'failed' && l.track?.failKind === 'blocked' ? 'blocked' : st;
const ME = 'me'; // 「나 자신」(페르소나 없음)

let info = null;   // 서버 정보 (코드·우표·캐릭터·시즌·제한)
let code = null;
let L = null;      // 이 기기의 기록 (코드별)
let view = 'write';
let box = null;    // 열어 본 우편함 키 `${characterId}|${personaId}`
const open = new Set();
let pollT = null;

// ───────── 이 기기 저장 ─────────
const keyOf = c => 'lw.v2.' + c.replace(/-/g, '');
const blank = () => ({
  personas: [{ id: ME, name: '', desc: '', memory: '' }], summaries: {},
  draft: { personaId: ME, work: null, characterId: '', seasonId: '', paper: 'cream', font: 'gowun', body: '' }, letters: [],
});
function loadLocal(c) {
  try {
    const raw = localStorage.getItem(keyOf(c));
    if (raw) { const v = JSON.parse(raw), b = blank(); const out = { ...b, ...v, draft: { ...b.draft, ...v.draft } }; if (!out.personas.some(p => p.id === ME)) out.personas.unshift(b.personas[0]); return out; }
    return migrateV1(c) || blank();
  } catch { return blank(); }
}
function migrateV1(c) {
  const old = localStorage.getItem('lw.v1.' + c.replace(/-/g, ''));
  if (!old) return null;
  const v = JSON.parse(old), b = blank();
  b.personas[0].memory = v.memory || '';
  let pid = ME;
  if (v.persona?.mode === 'persona') { pid = 'p' + Date.now().toString(36); b.personas.push({ id: pid, name: v.persona.name || '', desc: v.persona.desc || '', memory: v.memory || '' }); }
  b.letters = (v.letters || []).map(l => ({ ...l, personaId: pid, personaName: l.fromName || '' }));
  for (const [cid, s] of Object.entries(v.summaries || {})) b.summaries[`${cid}|${pid}`] = s;
  b.draft = { ...b.draft, ...v.draft, personaId: pid };
  return b;
}
let saveT;
function save(now = false) {
  const run = () => {
    try { localStorage.setItem(keyOf(code), JSON.stringify(L)); }
    catch { toast('이 기기의 저장 공간이 부족해요. 우편함을 HTML로 저장하고 오래된 편지를 정리해 주세요.', 6000); }
  };
  clearTimeout(saveT);
  if (now) run(); else saveT = setTimeout(run, 300);
}

const personaOf = id => L.personas.find(p => p.id === id) || L.personas[0];
const personaLabel = p => p.id === ME ? '나 자신' : (p.name || '이름 없는 페르소나');
const fromNameOf = p => p.id === ME ? '' : (p.name || '');
const boxKey = (cid, pid) => `${cid}|${pid}`;
const charOf = id => info.characters.find(c => c.id === id);

// ───────── 입장 ─────────
function gate(err = '') {
  stopPoll();
  info = null; code = null; L = null;
  const app = $('#app'); app.innerHTML = '';
  const input = h('input', { class: 'ink-input code-in', placeholder: 'XXXX-XXXX', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: '40' });
  input.value = localStorage.getItem('lw.lastCode') || '';
  const msg = h('p', { class: 'small', style: 'color:var(--accent);min-height:1.4em' }, err);
  const go = async () => {
    msg.textContent = '';
    if (!input.value.trim()) { msg.textContent = '우편 코드를 적어 주세요.'; return; }
    btn.disabled = true;
    try { await enter(input.value); } catch (e) { msg.textContent = e.message; } finally { btn.disabled = false; }
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  const btn = h('button', { class: 'btn primary', onclick: go }, '우편함 열기');
  const theme = h('button', { class: 'theme-btn' });
  app.append(h('main', { class: 'gate' },
    h('div', { class: 'row end' }, theme),
    h('div', { class: 'sheet' },
      h('div', { style: 'display:flex;justify-content:center;margin-bottom:6px' }, logo(84)),
      h('h1', {}, '느린 우편함'),
      h('p', { class: 'muted' }, '받은 우편 코드를 적어 주세요.'),
      h('div', { class: 'field' }, input), msg,
      h('div', { class: 'row', style: 'justify-content:center' }, btn)),
    h('div', { class: 'sheet small' },
      h('h3', {}, '들어가기 전에'),
      h('ul', { class: 'notice' },
        h('li', {}, '쓰는 편지·페르소나·기억은 이 기기(브라우저)에만 저장돼요. 계정이 없어서 다른 기기에서는 보이지 않아요.'),
        h('li', {}, '기록은 우편 코드마다 따로예요. 새 코드로 들어가면 빈 우편함에서 시작하고, 이전 코드의 기록은 그대로 남아 있어요. 옮기려면 「나」 탭의 백업을 써 주세요.'),
        h('li', {}, '편지를 보낼 때만 편지와 필요한 정보를 묶어 우체국으로 보내요.'),
        h('li', {}, '우표는 코드에 묶여 있어요. 같은 코드를 여러 사람이 쓰면 우표도 함께 줄어요. 다 쓰면 더 보낼 수 없어요.')))));
  initTheme(theme);
  input.focus();
}

async function enter(raw) {
  const res = await api('/api/enter', { method: 'POST', body: { code: raw } });
  if (res.admin) { sessionStorage.setItem('lw.admin', res.token); location.href = 'admin.html'; return; }
  info = res; code = res.code; L = loadLocal(code);
  localStorage.setItem('lw.lastCode', code);
  sessionStorage.setItem('lw.code', code);
  if (res.title) document.title = res.title;
  view = L.seenGuide ? 'write' : 'guide';
  if (!L.seenGuide) { L.seenGuide = true; save(true); }
  shell(); render(); startPoll(); poll();
}
function leave() { sessionStorage.removeItem('lw.code'); gate(); }

// ───────── 틀 ─────────
// 우표 한 장 (톱니 가장자리 + 그림). 쓴 우표는 빛바래고 소인이 찍힘
const STAMP_ART = [
  // 봉투
  '<path d="M7 12h14v9H7z" fill="#fff8ec"/><path d="M7 12l7 5 7-5" fill="none" stroke="#7a3a2e" stroke-width="1.1"/>',
  // 꽃
  '<circle cx="14" cy="14" r="2.2" fill="#f6d36b"/><g fill="#fff3ea"><circle cx="14" cy="10.4" r="2.4"/><circle cx="17.4" cy="12.6" r="2.4"/><circle cx="16.2" cy="16.8" r="2.4"/><circle cx="11.8" cy="16.8" r="2.4"/><circle cx="10.6" cy="12.6" r="2.4"/></g><circle cx="14" cy="14" r="1.9" fill="#f2b84b"/><path d="M14 18.5v4" stroke="#e9f2df" stroke-width="1.2"/>',
  // 하트
  '<path d="M14 21c-4-3-6-5-6-7.6a3 3 0 0 1 6-.6 3 3 0 0 1 6 .6C20 16 18 18 14 21z" fill="#ffe9e3"/>',
  // 달과 별
  '<path d="M17 10a5 5 0 1 0 1.6 8.6A6 6 0 0 1 17 10z" fill="#fff3c9"/><circle cx="10" cy="11" r=".9" fill="#fff3c9"/><circle cx="19.5" cy="20" r=".7" fill="#fff3c9"/>',
];
const STAMP_BG = ['#b9473a', '#3f6b5a', '#c06a7d', '#2f4a7a'];
function stampSvg(i, used) {
  const k = i % STAMP_ART.length, id = `stp${i}`;
  let holes = '';
  for (let x = 2; x <= 26; x += 3) holes += `<circle cx="${x}" cy="0.6" r="1.2"/><circle cx="${x}" cy="31.4" r="1.2"/>`;
  for (let y = 2; y <= 30; y += 3) holes += `<circle cx="0.6" cy="${y}" r="1.2"/><circle cx="27.4" cy="${y}" r="1.2"/>`;
  const postmark = used ? '<g fill="none" stroke="#3b3129" stroke-width=".9" opacity=".75"><circle cx="19" cy="11" r="6.5"/><path d="M2 18c3-2 5 2 8 0s5 2 8 0 5 2 8 0M2 22c3-2 5 2 8 0s5 2 8 0 5 2 8 0"/></g>' : '';
  return `<svg viewBox="0 0 28 32" width="22" height="25" aria-hidden="true"><defs><mask id="${id}"><rect width="28" height="32" fill="#fff"/><g fill="#000">${holes}</g></mask></defs>`
    + `<g mask="url(#${id})"><rect width="28" height="32" fill="#fbf4e4"/><rect x="3.5" y="3.5" width="21" height="25" fill="${used ? '#cfc6b6' : STAMP_BG[k]}"/>`
    + `<g opacity="${used ? 0.45 : 1}" transform="translate(0 2)">${STAMP_ART[k]}</g>`
    + `<rect x="3.5" y="3.5" width="21" height="25" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".6"/>${postmark}</g></svg>`;
}
function stampsEl() {
  const el = h('div', { class: 'stamps', title: `이 코드에 남은 우표 ${info.stamps}장 / 처음 ${info.total}장 (코드를 가진 모두가 함께 써요)` });
  const n = Math.min(info.total, 10);
  for (let i = 0; i < n; i++) {
    const used = info.total <= 10 ? i >= info.stamps : (i >= Math.round(info.stamps / info.total * n));
    el.append(h('span', { class: 'stamp2' + (used ? ' used' : ''), html: stampSvg(i, used) }));
  }
  el.append(h('span', { class: 'stamp-count' }, `${info.stamps} / ${info.total}`));
  return el;
}
const unread = () => L.letters.filter(l => l.reply && !l.read).length;

function shell() {
  const app = $('#app'); app.innerHTML = '';
  const theme = h('button', { class: 'theme-btn' });
  app.append(
    h('header', { class: 'topbar' },
      h('div', { class: 'inner' },
        h('div', { class: 'brand' }, logo(30), info.title || '느린 우편함'),
        h('span', { class: 'code-tag active', title: '지금 사용 중인 우편 코드' }, h('i', { class: 'live' }), '사용 중 ', h('b', {}, code)),
        h('div', { class: 'grow' }),
        h('div', { id: 'stamps' }),
        theme,
        h('button', { class: 'btn ghost small', onclick: leave }, '나가기')),
      h('nav', { class: 'tabs', role: 'tablist', id: 'tabs' })),
    h('main', { class: 'wrap', id: 'view' }),
    h('footer', { class: 'wrap site-foot', id: 'foot' }));
  initTheme(theme);
  backToTop();
}

function renderTop() {
  $('#stamps').replaceChildren(stampsEl());
  const n = unread();
  $('#tabs').replaceChildren(...[['guide', '안내'], ['write', '편지 쓰기'], ['mail', '우편함'], ['me', '나']].map(([k, label]) =>
    h('button', { class: 'tab', role: 'tab', 'aria-selected': String(view === k), onclick: () => go(k) },
      label, k === 'mail' && n ? h('span', { class: 'dot' }, n) : null)));
}
function go(k) { view = k; if (k === 'mail') box = null; render(); window.scrollTo(0, 0); }

function render() {
  renderTop();
  const v = $('#view'); v.innerHTML = '';
  ({ write: viewWrite, mail: viewMail, me: viewMe, guide: viewGuide })[view](v);
  renderFoot();
}
// 관리자 공지 (모든 탭 맨 아래)
function renderFoot() {
  const f = $('#foot'); if (!f) return;
  const n = info.notice;
  f.replaceChildren(
    n ? h('div', { class: 'sheet notice-board' },
      h('div', { class: 'row', style: 'gap:8px;align-items:center' }, h('span', { class: 'pin', html: ICONS.pin }), h('strong', {}, n.title || '공지')),
      n.text ? h('p', { style: 'white-space:pre-wrap;margin:8px 0 0' }, n.text) : null) : null,
    h('p', { class: 'small muted', style: 'text-align:center;margin-top:18px' }, (info.title || '느린 우편함') + ' · 개인 제작자가 선물로 여는 작은 우편함'));
}

// ───────── 편지 쓰기 ─────────
function works() { return [...new Set(info.characters.map(c => c.work || ''))]; }

function viewWrite(v) {
  const d = L.draft;
  if (!info.characters.length) {
    v.append(h('div', { class: 'sheet' }, h('h2', {}, '아직 편지를 받을 사람이 없어요'), h('p', { class: 'muted' }, '조금 뒤에 다시 들러 주세요.')));
    return;
  }
  if (d.seasonId && !info.seasons.find(s => s.id === d.seasonId)) d.seasonId = '';
  if (!L.personas.some(p => p.id === d.personaId)) d.personaId = ME;
  const ch = charOf(d.characterId);
  const ws = works();
  const FAV = '__fav';
  L.favs = (L.favs || []).filter(id => charOf(id));
  const hasFav = L.favs.length > 0;
  if (d.work === FAV && !hasFav) d.work = null;
  if (d.work === null || (d.work !== FAV && !ws.includes(d.work))) d.work = hasFav ? FAV : (ch ? (ch.work || '') : ws[0]);
  const set = (k, val) => { d[k] = val; save(); render(); };
  const persona = personaOf(d.personaId);

  // 보내는 사람
  v.append(h('div', { class: 'sheet' },
    h('h2', {}, '누가 보내나요'),
    h('div', { class: 'chips' },
      L.personas.map(p => h('button', { class: 'chip', 'aria-pressed': String(p.id === d.personaId), onclick: () => set('personaId', p.id) }, (p.id === ME ? '🙂 ' : '🎭 ') + personaLabel(p))),
      h('button', { class: 'chip', onclick: () => { addPersona(); } }, '+ 페르소나')),
    h('p', { class: 'small muted' }, persona.id === ME ? '페르소나 없이 나 자신으로 보내요. 상대는 편지에 쓴 만큼만 나를 알아요.' : (persona.desc ? persona.desc.slice(0, 80) + (persona.desc.length > 80 ? '…' : '') : '설명이 비어 있어요. 「나」에서 적을 수 있어요.'))));

  // 받는 사람: 작품 → 캐릭터
  const sheet = h('div', { class: 'sheet' }, h('h2', {}, '누구에게 보낼까요'));
  sheet.append(h('div', { class: 'hscroll chips nowrap' },
    hasFav ? h('button', { class: 'chip fav-chip', 'aria-pressed': String(d.work === FAV), onclick: () => set('work', FAV) }, `⭐ 즐겨찾기 ${L.favs.length}`) : null,
    (ws.length > 1 || ws[0]) ? ws.map(w => h('button', { class: 'chip', 'aria-pressed': String(d.work === w), onclick: () => set('work', w) }, '📚 ' + (w || '기타'))) : null));
  const shown = d.work === FAV ? L.favs.map(charOf).filter(Boolean) : info.characters.filter(c => (c.work || '') === d.work);
  sheet.append(h('div', { class: 'hscroll people-row' }, shown.map(c => {
    const n = L.letters.filter(l => l.characterId === c.id && l.personaId === d.personaId).length;
    const fav = L.favs.includes(c.id);
    const star = h('span', { class: 'star' + (fav ? ' on' : ''), role: 'button', tabindex: '0', title: fav ? '즐겨찾기에서 빼기' : '즐겨찾기에 넣기', 'aria-label': fav ? '즐겨찾기에서 빼기' : '즐겨찾기에 넣기',
      onclick: e => { e.stopPropagation(); L.favs = fav ? L.favs.filter(x => x !== c.id) : [...L.favs, c.id]; save(); toast(fav ? `${c.name}을(를) 즐겨찾기에서 뺐어요` : `${c.name}을(를) 즐겨찾기에 넣었어요`); render(); } }, fav ? '★' : '☆');
    return h('div', { class: 'person-wrap' },
      h('button', { class: 'person', 'aria-pressed': String(c.id === d.characterId), onclick: () => set('characterId', c.id) },
        h('div', { class: 'nm' }, h('span', { class: 'emo' }, c.emoji), c.name),
        d.work === FAV && c.work ? h('div', { class: 'wk' }, '📚 ' + c.work) : null,
        h('div', { class: 'in' }, c.intro),
        c.startDate ? h('div', { class: 'wd' }, '🕰 ' + c.startDate) : null,
        n ? h('div', { class: 'cnt' }, `이 우편함 ${n}통`) : null),
      star);
  })));
  if (!hasFav) sheet.append(h('p', { class: 'small muted', style: 'margin:4px 0 0' }, '카드 오른쪽 위 ☆를 누르면 즐겨찾기에 모여요.'));
  v.append(sheet);

  // 편지 종류·편지지·글씨체
  const season = info.seasons.find(s => s.id === d.seasonId);
  v.append(h('div', { class: 'sheet' },
    h('h3', {}, '편지 종류'),
    h('div', { class: 'chips' },
      h('button', { class: 'chip', 'aria-pressed': String(!d.seasonId), onclick: () => set('seasonId', '') }, '일반 편지'),
      info.seasons.map(s => h('button', {
        class: 'chip', 'aria-pressed': String(d.seasonId === s.id),
        onclick: () => { d.seasonId = s.id; if (s.paper) d.paper = s.paper; save(); render(); },
      }, '✦ ' + s.name))),
    h('p', { class: 'small muted' }, season
      ? [h('strong', {}, `✦ ${season.name} 시즌 편지 — `), season.intro ? season.intro + ' ' : '', '이 시기의 분위기를 지침에 따라 상대가 알아서 담아 답장해요.']
      : ['평소의 편지예요. ', info.seasons.length ? '시즌 편지를 고르면 그 시기(크리스마스·새해 등)의 분위기를 상대가 알아서 담아 답장해요.' : '지금 열린 시즌 편지는 없어요.']),
    h('h3', { style: 'margin-top:16px' }, '편지지'),
    PAPER_GROUPS.map(gname => h('div', { class: 'paper-group' },
      h('div', { class: 'small muted' }, gname),
      h('div', { class: 'hscroll papers' }, PAPER_DEFS.filter(p => p.group === gname).map(p =>
        h('button', { class: 'paper-pick', 'aria-pressed': String(d.paper === p.id), title: p.name, onclick: () => set('paper', p.id) },
          h('span', { class: `pp letter paper-${p.id}` }), h('span', { class: 'pn' }, p.name)))))),
    h('h3', { style: 'margin-top:16px' }, '글씨체'),
    h('div', { class: 'chips' }, FONTS.map(([id, name]) =>
      h('button', { class: `chip font-${id}`, 'aria-pressed': String(d.font === id), onclick: () => set('font', id) }, name)))));

  // 편지지 위에 쓰기
  const area = h('textarea', { class: 'body', placeholder: ch ? `${ch.name}에게 하고 싶은 말을 적어 보세요.` : '먼저 받는 사람을 골라 주세요.', 'aria-label': '편지 본문' });
  area.value = d.body;
  const note = h('span', { class: 'small muted' }, d.body ? '이 기기에 임시 저장돼 있어요' : '');
  const sendBtn = h('button', { class: 'btn primary', onclick: sendLetter }, '우표 한 장 붙여 보내기');
  const upd = () => { sendBtn.disabled = !ch || !area.value.trim() || len(area.value) > info.limits.letter || info.stamps <= 0; };
  v.append(h('div', { class: `letter paper-${d.paper} font-${d.font}`, style: 'margin-top:18px' },
    h('div', { class: 'to' }, ch ? `To. ${ch.name}` : 'To. '),
    h('div', { style: 'margin-top:10px' }, counted(area, info.limits.letter, val => { d.body = val; save(); note.textContent = '이 기기에 임시 저장됐어요'; upd(); })),
    h('div', { class: 'from' }, `From. ${fromNameOf(persona)}`),
    h('div', { class: 'date' }, new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }))));
  upd();
  v.append(h('div', { class: 'row between', style: 'margin-top:14px' }, note,
    h('div', { class: 'row' },
      info.stamps <= 0 ? h('span', { class: 'small', style: 'color:var(--accent)' }, '이 코드의 우표를 모두 썼어요') : null,
      sendBtn)));
  if (ch) v.append(h('p', { class: 'small muted', style: 'margin-top:8px' }, `「${ch.name} × ${personaLabel(persona)}」 우편함으로 들어가요.`));
}

function addPersona() {
  const p = { id: 'p' + Date.now().toString(36), name: '', desc: '', memory: '' };
  L.personas.push(p); L.draft.personaId = p.id; save(true);
  view = 'me'; render(); window.scrollTo(0, 0);
  setTimeout(() => document.querySelector(`[data-pid="${p.id}"] input`)?.focus(), 50);
}

async function sendLetter() {
  const d = L.draft, ch = charOf(d.characterId), lim = info.limits;
  if (!ch || !d.body.trim()) return;
  const p = personaOf(d.personaId);
  if (p.id !== ME && (len(p.name) > lim.personaName || len(p.desc) > lim.persona)) { toast('페르소나가 글자 수를 넘었어요. 「나」에서 줄여 주세요.'); return; }
  if (len(p.memory) > lim.memory) { toast('기억이 글자 수를 넘었어요. 「나」에서 줄여 주세요.'); return; }
  const season = info.seasons.find(s => s.id === d.seasonId);
  const ok = await confirmBox(`${ch.name}에게 보낼까요?`,
    `보내는 사람: ${personaLabel(p)}\n${season ? season.name + ' 시즌 편지 · ' : ''}${paperName(d.paper)}\n우표 한 장을 써요. (이 코드의 남은 우표 ${info.stamps} → ${info.stamps - 1})\n보낸 편지는 고칠 수 없어요.`, '보내기');
  if (!ok) return;
  const key = boxKey(ch.id, p.id);
  const hc = info.historyCount || 0;
  const history = L.letters.filter(x => boxKey(x.characterId, x.personaId) === key && x.reply?.letter).slice(0, hc).reverse()
    .map(x => ({ body: x.body, reply: x.reply.letter }));
  try {
    const res = await api('/api/letters', {
      method: 'POST', code, body: {
        characterId: ch.id, seasonId: d.seasonId || '', body: d.body,
        persona: p.id === ME ? { mode: 'none' } : { mode: 'persona', name: p.name, desc: p.desc },
        memory: p.memory || '', summary: L.summaries[key] || '', history, timeline: timelineFor(key, hc),
        lastWorldDate: (L.letters.find(x => boxKey(x.characterId, x.personaId) === key && x.digest?.date) || {}).digest?.date || '',
        enclosed: L.letters.filter(x => boxKey(x.characterId, x.personaId) === key && x.reply?.item).reverse().map(x => x.reply.item.name).slice(-30),
      },
    });
    L.letters.unshift({
      id: res.letter.id, characterId: ch.id, characterWork: ch.work || '', characterName: ch.name, characterEmoji: ch.emoji, characterPaper: ch.paper, characterFont: ch.font,
      personaId: p.id, personaName: fromNameOf(p),
      seasonName: season?.name || '', paper: d.paper, font: d.font, body: d.body,
      sentAt: res.letter.sentAt, track: res.letter, read: false, reply: null,
    });
    info.stamps = res.stamps;
    d.body = '';
    save(true);
    open.add(res.letter.id);
    view = 'mail'; box = key; render(); window.scrollTo(0, 0);
    toast(`편지를 보냈어요 · 도착 예정 ${fromNow(res.letter.arriveAt)}. ${SLOW_NOTE}`, 5000);
    startPoll();
  } catch (e) {
    toast(e.message, 5000);
    if (e.status === 401) leave();
  }
}

// ───────── 우편함 (캐릭터 × 페르소나) ─────────
function mailboxes() {
  const map = new Map();
  for (const l of L.letters) {
    const k = boxKey(l.characterId, l.personaId);
    if (!map.has(k)) map.set(k, { key: k, characterId: l.characterId, personaId: l.personaId, letters: [] });
    map.get(k).letters.push(l);
  }
  return [...map.values()];
}

function viewMail(v) {
  const boxes = mailboxes();
  if (!boxes.length) {
    v.append(h('div', { class: 'sheet' }, h('h2', {}, '우편함이 비어 있어요'), h('p', { class: 'muted' }, '첫 편지를 보내 보세요. 상대와 보내는 사람(페르소나)마다 우편함이 따로 생겨요.')));
    return;
  }
  const cur = boxes.find(b => b.key === box);
  if (cur) return viewBox(v, cur);
  v.append(h('div', { class: 'sheet' },
    h('div', { class: 'row between' }, h('h2', { style: 'margin:0' }, '우편함'), h('button', { class: 'btn small', onclick: () => poll(true) }, '새 편지 확인')),
    h('p', { class: 'small muted' }, '상대와 보내는 사람(페르소나)이 같으면 같은 우편함이에요.'),
    h('div', { class: 'boxes' }, boxes.map(b => {
      const l0 = b.letters[0], p = L.personas.find(x => x.id === b.personaId);
      const nUnread = b.letters.filter(l => l.reply && !l.read).length;
      const nWait = b.letters.filter(l => !l.reply && !['failed', 'gone'].includes(l.track?.stage)).length;
      return h('button', { class: 'mbox', onclick: () => { box = b.key; render(); window.scrollTo(0, 0); } },
        h('div', { class: 'emo' }, l0.characterEmoji || '✉️'),
        h('div', { class: 'grow', style: 'min-width:0' },
          h('div', { class: 'mail-title' }, l0.characterName, l0.characterWork ? h('span', { class: 'small muted' }, ` · ${l0.characterWork}`) : null),
          h('div', { class: 'mail-sub' }, `보내는 사람: ${p ? personaLabel(p) : (l0.personaName || '지운 페르소나')} · ${b.letters.length}통`)),
        nUnread ? h('span', { class: 'badge go' }, `새 답장 ${nUnread}`) : nWait ? h('span', { class: 'badge' }, `오가는 중 ${nWait}`) : null);
    }))));
}

function viewBox(v, b) {
  const l0 = b.letters[0];
  const p = L.personas.find(x => x.id === b.personaId) || { id: b.personaId, name: l0.personaName, desc: '', memory: '' };
  const ch = charOf(b.characterId);
  v.append(h('div', { class: 'sheet' },
    h('div', { class: 'row' },
      h('button', { class: 'btn ghost small', onclick: () => { box = null; render(); } }, '← 우편함 목록'),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn small', onclick: () => poll(true) }, '새 편지 확인')),
    h('h2', { style: 'margin:10px 0 2px' }, `${l0.characterEmoji || ''} ${l0.characterName}`),
    h('p', { class: 'small muted', style: 'margin:0' }, `${l0.characterWork ? l0.characterWork + ' · ' : ''}보내는 사람: ${personaLabel(p)} · ${b.letters.length}통`),
    h('div', { class: 'row', style: 'margin-top:12px' },
      ch ? h('button', { class: 'btn small primary', onclick: () => { Object.assign(L.draft, { characterId: ch.id, work: ch.work || '', personaId: L.personas.some(x => x.id === p.id) ? p.id : ME }); save(); go('write'); } }, '이 우편함에 편지 쓰기') : null,
      h('button', {
        class: 'btn small save-btn', onclick: () => saveMailboxHtml({
          title: info.title || '느린 우편함', persona: p, letters: b.letters, summary: L.summaries[b.key] || '',
          character: { name: l0.characterName, emoji: l0.characterEmoji, work: l0.characterWork },
        }).catch(e => toast('저장하지 못했어요: ' + e.message)),
      }, h('span', { class: 'ico', html: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>' }), 'HTML 편지첩으로 저장'))));
  v.append(h('div', { class: 'sheet' },
    h('div', { class: 'row between', style: 'margin-bottom:4px' }, h('h3', { style: 'margin:0' }, '편지'),
      h('div', { class: 'row', style: 'gap:6px' },
        h('button', { class: 'btn small', onclick: () => { b.letters.forEach(x => open.add(x.id)); render(); } }, '모두 펼치기 ▾'),
        h('button', { class: 'btn small', onclick: () => { b.letters.forEach(x => open.delete(x.id)); render(); } }, '모두 접기 ▴'))),
    b.letters.map(mailItem)));
  v.append(h('div', { class: 'sheet' }, h('h3', {}, '편지로 이어진 일들'), timelineEl(b.letters, l0.characterName)));
}

function mailItem(l) {
  const st = l.reply ? 'arrived' : (l.track?.stage || 'transit');
  const isOpen = open.has(l.id);
  const fresh = l.reply && !l.read;
  const badgeCls = st === 'arrived' ? 'badge done' : (st === 'failed' || st === 'gone') ? 'badge' : 'badge go';
  const head = h('div', { class: 'mail-head', onclick: () => { isOpen ? open.delete(l.id) : open.add(l.id); render(); } },
    h('div', { class: 'env' + (fresh ? ' new' : '') }),
    h('div', { class: 'grow', style: 'min-width:0' },
      h('div', { class: 'mail-title' }, fmtTime(l.sentAt), l.seasonName ? h('span', { class: 'small muted' }, ` · ✦ ${l.seasonName}`) : null),
      h('div', { class: 'mail-sub' }, l.body.split('\n')[0].slice(0, 70))),
    h('span', { class: badgeCls }, fresh ? '새 답장' : BADGE[failKey(l, st)]),
    h('button', { class: 'btn small fold-btn', type: 'button', 'aria-expanded': String(isOpen), onclick: e => { e.stopPropagation(); isOpen ? open.delete(l.id) : open.add(l.id); render(); } }, isOpen ? '접기 ▴' : '펼치기 ▾'));
  const wrapEl = h('div', { class: 'mail' + (isOpen ? ' open' : '') }, head);
  if (!isOpen) return wrapEl;

  const body = h('div', { class: 'mail-body' });
  body.append(track(l, st));
  const fileBase = `${l.characterName}-${new Date(l.sentAt).toISOString().slice(0, 10)}`;
  body.append(h('div', { class: `letter paper-${l.paper} font-${l.font}` },
    h('div', { class: 'to' }, `To. ${l.characterName}`),
    h('div', { class: 'body', style: 'margin-top:10px' }, l.body),
    h('div', { class: 'from' }, `From. ${l.personaName || ''}`),
    h('div', { class: 'date' }, fmtTime(l.sentAt))));
  body.append(h('div', { class: 'row end' }, h('button', {
    class: 'btn small save-btn', onclick: () => saveLetterImage({
      paper: l.paper, font: l.font, to: `To. ${l.characterName}`, body: l.body, from: `From. ${l.personaName || ''}`, date: fmtTime(l.sentAt), filename: `${fileBase}-보낸편지.png`,
    }).catch(e => toast(e.message)),
  }, h('span', { class: 'ico', html: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>' }), '보낸 편지 이미지로 저장')));

  if (st === 'failed' || st === 'gone') body.append(h('p', { class: 'notice' }, NOTE[failKey(l, st)]));
  if (l.reply && !l.read) {
    body.append(h('div', { class: 'sealed' },
      h('div', { class: 'big-env' }, h('div', { class: 'wax' })),
      h('p', { class: 'muted' }, `${l.characterName}의 답장이 도착했어요.`),
      h('button', { class: 'btn primary', onclick: () => { l.read = true; save(true); render(); } }, '봉투 열기')));
  } else if (l.reply) {
    const r = l.reply;
    body.append(h('div', { class: `letter paper-${r.paper || l.characterPaper || 'cream'} font-${r.font || l.characterFont || 'gowun'}` },
      h('div', { class: 'to' }, `To. ${l.personaName || ''}`),
      h('div', { class: 'body', style: 'margin-top:10px' }, r.letter),
      h('div', { class: 'from' }, `From. ${l.characterName}`),
      h('div', { class: 'date' }, (l.digest?.date ? l.digest.date + ' · ' : '') + fmtTime(r.arrivedAt))));
    if (r.item) {
      const hasArt = r.image || safeSvg(r.doodle);
      const pic = h('button', { class: 'pic' + (hasArt ? ' zoomable' : ''), type: 'button', title: hasArt ? '눌러서 크게 보기' : '', onclick: () => hasArt && openLightbox(r, r.item.name) });
      if (r.image) pic.append(h('img', { src: r.image, alt: r.item.name }));
      else { const s = safeSvg(r.doodle); pic.append(s || h('span', { style: 'font-size:2.2rem' }, '🎁')); }
      body.append(h('div', { class: 'item' }, pic,
        h('div', { class: 'grow' }, h('div', { class: 'small muted' }, '함께 들어 있던 것'), h('div', { class: 'nm' }, r.item.name), h('div', { class: 'small' }, r.item.desc),
          hasArt ? h('div', { class: 'row', style: 'margin-top:8px;gap:6px' },
            h('button', { class: 'btn small', onclick: () => openLightbox(r, r.item.name) }, '크게 보기'),
            h('button', { class: 'btn small save-btn', onclick: () => saveItemImage(r, `${fileBase}-${r.item.name}`) }, h('span', { class: 'ico', html: DL_ICON }), '그림 저장')) : null)));
    }
    const eb = enclBox(l); if (eb) body.append(eb);
    body.append(h('div', { class: 'row end' }, h('button', {
      class: 'btn small save-btn', onclick: () => saveLetterImage({
        paper: r.paper || l.characterPaper || 'cream', font: r.font || l.characterFont || 'gowun', to: `To. ${l.personaName || ''}`, body: r.letter, from: `From. ${l.characterName}`, date: fmtTime(r.arrivedAt),
        item: r.item ? { ...r.item, image: r.image, doodle: r.doodle } : null, filename: `${fileBase}-답장.png`,
      }).catch(e => toast(e.message)),
    }, h('span', { class: 'ico', html: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>' }), '답장 이미지로 저장')));
  }
  wrapEl.append(body);
  return wrapEl;
}

const DL_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
// 동봉 그림 크게 보기: 누르면 열리고, 아무 데나 다시 누르면 닫힘
function openLightbox(r, name) {
  document.querySelector('.lightbox')?.remove();
  const art = r.image ? h('img', { src: r.image, alt: name }) : safeSvg(r.doodle);
  if (!art) return;
  const box = h('div', { class: 'lightbox', role: 'dialog', 'aria-label': name, onclick: () => close() },
    h('figure', {}, art, h('figcaption', {}, name, h('span', { class: 'small' }, ' · 눌러서 닫기'))));
  const esc = e => { if (e.key === 'Escape') close(); };
  const close = () => { box.remove(); document.removeEventListener('keydown', esc); };
  document.addEventListener('keydown', esc);
  document.body.append(box);
}
// 동봉 그림 저장 (그림이면 그대로, 낙서 SVG면 SVG 파일로)
function saveItemImage(r, base) {
  const safe = base.replace(/[\\/:*?"<>|]/g, '_');
  let href, ext;
  if (r.image) { href = r.image; ext = (r.image.match(/^data:image\/(\w+)/) || [, 'png'])[1].replace('jpeg', 'jpg'); }
  else { const s = safeSvg(r.doodle); if (!s) return; href = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(s)], { type: 'image/svg+xml' })); ext = 'svg'; }
  const a = h('a', { href, download: `${safe}.${ext}` });
  document.body.append(a); a.click(); a.remove();
}

// 「편지로 이어진 일들」: 오간 편지를 한 줄씩 (오래된 것부터)
const shortDate = t => new Date(t).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
const firstLine = t => (t || '').replace(/\s+/g, ' ').trim().slice(0, 70);
// 옛 형식(digest.sent/reply)과 새 형식(date/recv/back/feel) 모두 읽음
const dg = l => {
  const d = l.digest || {};
  return { date: d.date || '', recv: d.recv || d.sent || '', back: d.back || d.reply || '', feel: d.feel || '' };
};
function timelineEl(letters, charName) {
  const list = [...letters].sort((a, b) => a.sentAt - b.sentAt);
  if (!list.length) return h('p', { class: 'muted small' }, '아직 없어요.');
  return h('ol', { class: 'tl nb' }, list.map(l => {
    const d = dg(l);
    if (!l.reply) return h('li', { class: 'me' },
      h('div', { class: 'when' }, shortDate(l.sentAt) + (l.seasonName ? ` · ✦ ${l.seasonName}` : '')),
      h('div', { class: 'tt' }, l.track?.stage === 'failed' ? '보낸 편지 — 답장을 받지 못함' : '보낸 편지 — 답장 기다리는 중'),
      h('div', { class: 'tx' }, firstLine(l.body)));
    return h('li', { class: 'them' },
      h('div', { class: 'when' }, (d.date ? d.date + ' · ' : '') + shortDate(l.reply.arrivedAt) + (l.seasonName ? ` · ✦ ${l.seasonName}` : '')),
      h('div', { class: 'nb-row' }, h('span', { class: 'nb-k' }, '받은 편지'), h('span', {}, d.recv || firstLine(l.body))),
      h('div', { class: 'nb-row' }, h('span', { class: 'nb-k' }, '보낸 답장'), h('span', {}, (d.back || firstLine(l.reply.letter)) + (l.reply.item && !(d.back || '').includes(l.reply.item.name) ? ` 동봉: ${l.reply.item.name}.` : ''))),
      d.feel ? h('div', { class: 'nb-feel' }, '— ' + d.feel) : null);
  }));
}
// 다음 편지에 함께 보낼 「오래된 편지」 요약 줄 (원문으로 보내는 최근 hc통은 빼고)
const HISTORY_NOTES = 5; // 원문 편지 바로 앞의 몇 통만 한 줄 기록으로 (그보다 오래된 건 수첩이 기억)
function timelineFor(key, hc) {
  const done = L.letters.filter(x => boxKey(x.characterId, x.personaId) === key && x.reply?.letter);
  return done.slice(hc).reverse().map(l => { const d = dg(l); return `${d.date || shortDate(l.sentAt)} — received: ${d.recv || firstLine(l.body)} / replied: ${d.back || firstLine(l.reply.letter)}${l.reply.item ? ` (enclosed: ${l.reply.item.name})` : ''}${d.feel ? ` — felt: ${d.feel}` : ''}`; }).slice(-HISTORY_NOTES);
}

// 동봉·그림 상태: 빠졌거나 그림을 못 그렸으면 이유와 「다시 받기」 버튼
function enclNeed(r) {
  if (!r) return '';
  if (!r.item) return 'noitem';
  // 서버가 알려 준 상태가 우선. 상태가 없는 예전 편지는 그림이 꺼져 있던 때의 낙서(svg)가 있으면 그대로 둠
  if (info.image && !r.image && (r.encl === 'noimage' || (!r.encl && !r.doodle))) return 'noimage';
  return '';
}
function enclBox(l) {
  const r = l.reply, need = enclNeed(r);
  if (!need) return null;
  const msg = need === 'noitem'
    ? '이번 답장에는 동봉 물건이 빠져 있었어요. 상대가 봉투에 넣는 걸 깜빡했나 봐요.'
    : '동봉 물건의 그림을 그리지 못했어요. 그림 서비스 사정(연결·서버 상태) 때문일 수 있어요.';
  const status = h('div', { class: 'small muted', style: 'margin-top:6px' },
    r.enclGone ? '이 편지는 더는 다시 받을 수 없어요.' : r.enclTriesLeft === 0 ? '다시 받기를 모두 썼어요.' : '우표는 들지 않아요. 편지 한 통에 3번까지 다시 받을 수 있어요.');
  const btn = h('button', { class: 'btn small primary', disabled: !!r.enclGone || r.enclTriesLeft === 0, onclick: async () => {
    btn.disabled = true; btn.textContent = need === 'noitem' ? '동봉 물건 받는 중… (최대 1분)' : '그림 그리는 중… (최대 1분)';
    status.textContent = '우체국에서 다시 준비하고 있어요. 이 화면을 닫아도 괜찮아요.';
    try {
      const res = await api(`/api/letters/${l.id}/enclosure`, { method: 'POST', code, body: {} });
      const x = res.reply || {};
      if (x.item) r.item = x.item;
      if (x.image) r.image = await shrinkImage(x.image);
      if (x.doodle !== undefined && !x.image) r.doodle = x.doodle;
      r.encl = x.encl || ''; r.enclTriesLeft = res.triesLeft;
      save(true); render();
      toast(enclNeed(r) ? (enclNeed(r) === 'noimage' ? '동봉 물건은 받았지만 그림은 아직이에요. 잠시 뒤 다시 시도해 주세요.' : '이번에도 받지 못했어요. 잠시 뒤 다시 시도해 주세요.') : (need === 'noitem' ? '동봉 물건이 도착했어요' : '그림이 도착했어요'));
    } catch (e) {
      if (e.status === 404) { r.enclGone = true; save(true); render(); }
      else { btn.disabled = false; btn.textContent = need === 'noitem' ? '동봉 물건 다시 받기' : '그림 다시 그리기'; status.textContent = e.message; }
      toast(e.message, 5000);
    }
  } }, need === 'noitem' ? '동봉 물건 다시 받기' : '그림 다시 그리기');
  return h('div', { class: 'notice small', style: 'margin-top:12px' },
    h('div', {}, msg), status, h('div', { class: 'row', style: 'margin-top:8px' }, btn));
}

function track(l, st) {
  const idx = st === 'failed' || st === 'gone' ? -1 : STAGES.findIndex(s => s[0] === st);
  const t = l.track || {};
  const el = h('div', {},
    h('div', { class: 'track' }, STAGES.map(([k, label], i) =>
      h('div', { class: 'st' + (i < idx || (i === idx && k === 'arrived') ? ' done' : i === idx ? ' now' : '') }, label))));
  let note = NOTE[failKey(l, st)] || '';
  const waiting = !l.reply && st !== 'failed' && st !== 'gone';
  if (waiting && t.arriveAt) note += ` · 도착 예정 ${fromNow(t.arriveAt)}`;
  el.append(h('div', { class: 'track-note' }, note));
  if (waiting) el.append(h('div', { class: 'track-note small muted' }, SLOW_NOTE));
  return el;
}

// ───────── 나 ─────────
function viewMe(v) {
  const lim = info.limits;
  v.append(h('div', { class: 'sheet' },
    h('div', { class: 'row between' }, h('h2', { style: 'margin:0' }, '편지를 쓰는 나'), h('button', { class: 'btn small', onclick: addPersona }, '+ 페르소나 만들기')),
    h('p', { class: 'small muted' }, '「나 자신」과 페르소나마다 우편함이 따로 생겨요. 함께 간직할 기억도 각각 따로예요.')));

  for (const p of L.personas) v.append(personaCard(p, lim));

  const sumBox = h('div', { class: 'sheet' }, h('h2', {}, '편지로 쌓인 기억'),
    h('p', { class: 'small muted' }, info.memory.enabled
      ? '우편함마다 주고받은 편지가 한 줄씩 짧게 정리돼 쌓여요. 다음 편지를 보낼 때 최근 편지는 원문으로, 그 앞의 5통은 이 한 줄 기록으로, 그보다 오래된 일은 아래 「수첩」으로 함께 보내져요.'
      : '지금은 자동 정리가 꺼져 있어요. 정리되지 않은 편지는 첫 줄로 대신 보여요.'));
  const boxes = mailboxes();
  if (!boxes.length) sumBox.append(h('p', { class: 'muted' }, '아직 쌓인 기억이 없어요.'));
  for (const b of boxes) {
    const l0 = b.letters[0], pp = L.personas.find(x => x.id === b.personaId);
    const label = `${l0.characterName} × ${pp ? personaLabel(pp) : (l0.personaName || '지운 페르소나')}`;
    const a = h('textarea', { class: 'ink-area', rows: 8 }); a.value = L.summaries[b.key] || '';
    const sb = h('button', { class: 'btn primary small', disabled: true, onclick: () => { L.summaries[b.key] = a.value; save(true); sb.disabled = true; toast('저장했어요'); } }, '저장하기');
    sumBox.append(h('details', { class: 'mem-box' },
      h('summary', {}, h('strong', {}, label), h('span', { class: 'small muted' }, ` · ${b.letters.length}통`)),
      timelineEl(b.letters, l0.characterName),
      h('div', { class: 'field', style: 'margin-top:14px' },
        h('span', { class: 'small muted' }, '수첩 — 상대가 참고하는 지난 이야기와 기억 (고칠 수 있어요)'),
        h('p', { class: 'notice small' }, '이곳은 오래된 기억이 모이는 곳이에요. 잘못된 정보가 있으면 직접 고쳐 주세요. 고친 내용대로 상대가 기억해요.'),
        counted(a, info.memory.maxChars + 400, val => { sb.disabled = val === (L.summaries[b.key] || ''); }),
        h('div', { class: 'row end' }, sb))));
  }
  v.append(sumBox);

  const file = h('input', { type: 'file', accept: 'application/json', class: 'hidden', onchange: e => importBackup(e.target.files[0]) });
  v.append(h('div', { class: 'sheet' },
    h('h2', {}, '이 기기의 기록'),
    h('p', { class: 'small muted' }, '편지와 기억은 이 브라우저에만 있어요. 간직하려면 우편함에서 「HTML로 저장」이나 「이미지로 저장」을, 다른 기기로 옮기려면 백업 파일을 쓰세요.'),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: exportBackup }, '백업 파일 받기'),
      h('button', { class: 'btn', onclick: () => file.click() }, '백업 불러오기'), file,
      h('div', { class: 'grow' }),
      h('button', { class: 'btn ghost small', style: 'color:var(--accent)', onclick: wipe }, '이 기기 기록 지우기'))));
}

// 페르소나 카드: 고친 내용은 「저장하기」를 눌러야 이 기기에 저장됨
function personaCard(p, lim) {
  const e = { name: p.name || '', desc: p.desc || '', memory: p.memory || '' };
  const card = h('div', { class: 'sheet', 'data-pid': p.id });
  const state = h('span', { class: 'small muted' }, '저장됨');
  const saveBtn = h('button', { class: 'btn primary small', disabled: true }, '저장하기');
  const dirty = () => {
    const changed = e.name !== (p.name || '') || e.desc !== (p.desc || '') || e.memory !== (p.memory || '');
    const over = len(e.name) > lim.personaName || len(e.desc) > lim.persona || len(e.memory) > lim.memory;
    saveBtn.disabled = !changed || over;
    state.textContent = over ? '글자 수를 넘었어요' : changed ? '저장하지 않은 내용이 있어요' : '저장됨';
    state.style.color = changed || over ? 'var(--accent)' : '';
  };
  saveBtn.addEventListener('click', () => { Object.assign(p, e); save(true); dirty(); toast(`「${personaLabel(p)}」을(를) 저장했어요`); card.querySelector('h3').textContent = (p.id === ME ? '🙂 ' : '🎭 ') + personaLabel(p); });
  card.append(h('div', { class: 'row between' },
    h('h3', { style: 'margin:0' }, (p.id === ME ? '🙂 ' : '🎭 ') + personaLabel(p)),
    p.id === ME ? h('span', { class: 'small muted' }, '페르소나 없음') : h('button', {
      class: 'btn ghost small', style: 'color:var(--accent)', onclick: async () => {
        const n = L.letters.filter(l => l.personaId === p.id).length;
        if (!await confirmBox('페르소나 지우기', `「${personaLabel(p)}」을(를) 지워요.${n ? `\n이 페르소나로 주고받은 편지 ${n}통은 우편함에 남아요.` : ''}`, '지우기')) return;
        L.personas = L.personas.filter(x => x.id !== p.id); if (L.draft.personaId === p.id) L.draft.personaId = ME; save(true); render();
      },
    }, '지우기')));
  if (p.id !== ME) {
    const name = h('input', { class: 'ink-input', placeholder: '편지에 적힐 이름' }); name.value = e.name;
    const desc = h('textarea', { class: 'ink-area', rows: 3, placeholder: '어떤 사람인지 간단히 (나이, 사는 곳, 성격, 요즘 일 등)' }); desc.value = e.desc;
    card.append(
      h('label', { class: 'field' }, h('span', {}, '이름'), counted(name, lim.personaName, val => { e.name = val; dirty(); })),
      h('label', { class: 'field' }, h('span', {}, '나에 대해'), counted(desc, lim.persona, val => { e.desc = val; dirty(); })));
  } else card.append(h('p', { class: 'small muted' }, '특별한 설정 없이 나 자신으로 편지를 써요. 상대는 편지에 쓴 만큼만 나를 알게 돼요.'));
  const mem = h('textarea', { class: 'ink-area', rows: 4, placeholder: '예) 여름에 함께 바다에 갔던 일, 서로 부르는 별명, 지켜 주길 바라는 약속…' }); mem.value = e.memory;
  card.append(h('label', { class: 'field' }, h('span', {}, '함께 간직할 기억 (답장할 때 상대가 참고해요)'), counted(mem, lim.memory, val => { e.memory = val; dirty(); })));
  card.append(h('div', { class: 'row end' }, state, saveBtn));
  return card;
}

function exportBackup() {
  const blob = new Blob([JSON.stringify({ kind: 'letters-web', version: 2, code, savedAt: Date.now(), data: L }, null, 1)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `우편함-${code}-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a); a.click(); a.remove();
}
async function importBackup(f) {
  if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (j.kind !== 'letters-web' || !j.data || !Array.isArray(j.data.personas)) throw new Error();
    const other = j.code && j.code !== code ? `\n(다른 코드 ${j.code}의 백업이에요)` : '';
    if (!await confirmBox('백업 불러오기', `지금 이 기기의 기록을 백업 내용으로 바꿔요.${other}`, '불러오기')) return;
    L = { ...blank(), ...j.data }; save(true); render(); toast('불러왔어요');
  } catch { toast('백업 파일을 읽지 못했어요'); }
}
async function wipe() {
  if (!await confirmBox('이 기기 기록 지우기', '이 코드로 쓴 편지·답장·페르소나·기억·임시 저장을 이 기기에서 모두 지워요. 되돌릴 수 없어요.', '모두 지우기')) return;
  localStorage.removeItem(keyOf(code)); localStorage.removeItem('lw.v1.' + code.replace(/-/g, '')); L = blank(); render(); toast('지웠어요');
}

// ───────── 안내 ─────────
// 안내에 쓰는 작은 그림들 (선 그림 SVG, 색은 글자색/강조색을 따름)
const ICONS = {
  hero: '<svg viewBox="0 0 120 90" width="120" height="90" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="22" width="92" height="58" rx="4" fill="var(--sheet)"/><path d="M14 26l46 30 46-30"/><path d="M60 12c-4-6-14-4-12 4 1 4 7 8 12 12 5-4 11-8 12-12 2-8-8-10-12-4z" fill="var(--accent)" stroke="var(--accent)"/><circle cx="60" cy="56" r="7" fill="var(--accent)" stroke="none"/></svg>',
  start: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="14" width="32" height="22" rx="2"/><path d="M8 17l16 11 16-11"/><path d="M30 6h10v10" stroke="var(--accent)"/></svg>',
  device: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="26" height="18" rx="2"/><path d="M2 32h30"/><rect x="34" y="14" width="12" height="22" rx="2"/><circle cx="40" cy="32" r="1" fill="currentColor"/><path d="M14 38h8" stroke="var(--accent)"/></svg>',
  persona: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12c10-4 22-4 32 0 0 14-6 24-16 26C14 36 8 26 8 12z"/><path d="M16 22c2-2 5-2 7 0M25 22c2-2 5-2 7 0"/><path d="M18 30c4 3 8 3 12 0" stroke="var(--accent)"/></svg>',
  memory: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 8h24l4 4v28H10z"/><path d="M16 18h16M16 24h16M16 30h10"/><path d="M34 36c-2-3-6-3-6 0s6 6 6 6 6-3 6-6-4-3-6 0z" fill="var(--accent)" stroke="var(--accent)"/></svg>',
  people: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="17" cy="16" r="6"/><path d="M6 38c0-7 5-12 11-12s11 5 11 12"/><circle cx="34" cy="18" r="5" stroke="var(--accent)"/><path d="M28 30c2-2 4-3 6-3 5 0 9 4 9 10" stroke="var(--accent)"/></svg>',
  paper: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="6" width="28" height="36" rx="2"/><path d="M16 16h16M16 22h16M16 28h10"/><path d="M34 6l4 4" /><path d="M36 30l4-10 2 1-4 10-3 1z" stroke="var(--accent)"/></svg>',
  mailbox: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 24a10 10 0 0 1 20 0v14H8z"/><path d="M18 14h14a8 8 0 0 1 8 8v16H28"/><path d="M22 44v-6"/><path d="M36 8v10M36 8h6v4h-6" stroke="var(--accent)"/></svg>',
  gift: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="18" width="32" height="22" rx="2"/><path d="M6 12h36v6H6zM24 12v28" /><path d="M24 12c-6-8-14-2-8 0M24 12c6-8 14-2 8 0" stroke="var(--accent)"/></svg>',
  save: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6h20l8 8v28H10z"/><path d="M24 18v14M18 26l6 6 6-6" stroke="var(--accent)"/></svg>',
  stamp: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 8h28v32H10z" stroke-dasharray="3 3"/><rect x="15" y="13" width="18" height="22" fill="var(--accent)" stroke="none" opacity=".85"/><path d="M19 30l5-8 5 8" stroke="var(--sheet)"/></svg>',
  care: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6l14 6v10c0 9-6 16-14 20-8-4-14-11-14-20V12z"/><path d="M18 24l4 4 8-8" stroke="var(--accent)"/></svg>',
  pin: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6l-1 6 4 4H6l4-4z" fill="var(--accent)" stroke="var(--accent)"/><path d="M12 13v8"/></svg>',
};
const icon = k => h('span', { class: 'gicon', html: ICONS[k] });
const SHARE_SVG = `<svg viewBox="0 0 320 120" width="100%" style="max-width:420px" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" font-family="inherit" font-size="11">
<rect x="8" y="40" width="70" height="40" rx="6" fill="var(--accent-soft)"/><text x="43" y="57" text-anchor="middle" fill="currentColor" stroke="none">우편 코드</text><text x="43" y="72" text-anchor="middle" fill="currentColor" stroke="none" font-size="10">XXXX-XXXX</text>
<path d="M78 60h30" marker-end="url(#ar)"/>
<rect x="110" y="30" width="84" height="60" rx="6" fill="var(--sheet)"/><text x="152" y="48" text-anchor="middle" fill="currentColor" stroke="none">우표 묶음</text>
<g transform="translate(124 56)"><rect width="12" height="15" fill="var(--accent)" stroke="none"/><rect x="16" width="12" height="15" fill="var(--accent)" stroke="none"/><rect x="32" width="12" height="15" fill="var(--accent)" stroke="none"/><rect x="48" width="12" height="15" fill="#cfc6b6" stroke="none"/></g>
<text x="152" y="84" text-anchor="middle" fill="currentColor" stroke="none" font-size="9">서버에 하나만</text>
<path d="M194 60l30-36M194 60h30M194 60l30 36" stroke-dasharray="3 3"/>
<rect x="226" y="10" width="86" height="26" rx="5"/><text x="269" y="27" text-anchor="middle" fill="currentColor" stroke="none" font-size="10">내 휴대폰 (기록 A)</text>
<rect x="226" y="47" width="86" height="26" rx="5"/><text x="269" y="64" text-anchor="middle" fill="currentColor" stroke="none" font-size="10">내 컴퓨터 (기록 B)</text>
<rect x="226" y="84" width="86" height="26" rx="5"/><text x="269" y="101" text-anchor="middle" fill="currentColor" stroke="none" font-size="10">친구 (기록 C)</text>
<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0l10 5-10 5z" fill="currentColor" stroke="none"/></marker></defs></svg>`;

function viewGuide(v) {
  const delayed = info.replyMode !== 'instant';
  const hc = info.historyCount ?? 2;
  // 메인 공지
  v.append(h('div', { class: 'sheet guide-hero' },
    h('div', { class: 'hero-art', html: ICONS.hero }),
    h('h1', {}, (info.title || '느린 우편함') + '에 오신 걸 환영해요'),
    h('p', {}, '이곳은 특정 세계관(작품)의 캐릭터들과 ', h('strong', {}, '편지를 주고받는'), ' 작은 우편함이에요.'),
    h('p', {}, '한 사람의 개인 제작자가 ', h('strong', {}, '선물처럼'), ' 열어 둔 곳이라, 서툰 부분이 있더라도 너그럽게 봐 주시고 아래 안내를 한 번 읽고 조심히 이용해 주시면 정말 감사하겠습니다.'),
    h('p', { class: 'hero-thanks' }, '언제나 여러 캐릭터들을 아끼고 사랑해 주셔서 고맙습니다.'),
    h('div', { class: 'row', style: 'justify-content:center;margin-top:14px' },
      h('button', { class: 'btn primary', onclick: () => go('write') }, '편지 쓰러 가기'),
      h('button', { class: 'btn', onclick: () => document.getElementById('g-device')?.scrollIntoView({ behavior: 'smooth' }) }, '자세한 안내 보기'))));

  // 차례
  const sec = [
    ['g-start', '시작하기'], ['g-stamp', '코드와 우표'], ['g-device', '기기별 저장'], ['g-persona', '보내는 사람'], ['g-memory', '함께 간직할 기억'],
    ['g-people', '받는 사람'], ['g-paper', '편지 쓰기'], ['g-mailbox', '우편함과 답장'], ['g-gift', '동봉 물건'],
    ['g-save', '간직하기'], ['g-care', '지켜 주세요'],
  ];
  v.append(h('div', { class: 'sheet small' }, h('strong', {}, '차례'),
    h('div', { class: 'chips', style: 'margin-top:8px' }, sec.map(([id, t]) => h('button', { class: 'chip', onclick: () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }, t)))));

  const card = (id, ic, title, ...body) => h('section', { class: 'sheet guide-card', id }, icon(ic), h('div', {}, h('h3', {}, title), ...body));
  const ul = (...items) => h('ul', { class: 'notice' }, items.map(x => h('li', {}, ...[].concat(x))));

  v.append(
    card('g-start', 'start', '시작하기',
      ul('받은 우편 코드로 들어와요. 계정은 없어요.',
        ['위쪽 띠에 ', h('strong', {}, '지금 사용 중인 코드'), '와 남은 우표가 보여요.'],
        '순서: 보내는 사람 정하기 → 받는 사람 고르기 → 편지 종류·편지지·글씨체 → 편지 쓰기 → 우표 붙여 보내기 → 우편함에서 답장 기다리기.'),
      h('p', { class: 'tip' }, '⚠ 우편 코드와 우표는 ', h('strong', {}, '코드를 가진 모두가 함께 쓰는 것'), '이에요. 바로 아래 「코드와 우표」를 꼭 읽어 주세요.')),
    card('g-stamp', 'stamp', '우편 코드와 우표 — 모두가 함께 써요',
      h('div', { class: 'share-diagram', html: SHARE_SVG }),
      h('p', {}, '우편 코드는 ', h('strong', {}, '열쇠'), '이고, 우표는 그 열쇠에 묶인 ', h('strong', {}, '하나의 우표 묶음'), '이에요.'),
      ul(['우표 수는 ', h('strong', {}, '우체국(서버)에 코드 단위로'), ' 저장돼요. 사람이나 기기마다 따로 있는 게 아니에요.'],
        ['같은 코드를 여러 사람이 쓰거나, 한 사람이 휴대폰·컴퓨터 여러 곳에서 쓰면 ', h('strong', {}, '모두 같은 우표에서 줄어요.'), ' 예) 우표 5장 코드로 내가 2통, 친구가 3통 보내면 둘 다 0장이 돼요.'],
        ['반대로 ', h('strong', {}, '편지·페르소나·기억은 기기마다 따로'), '예요. 친구가 같은 코드로 보낸 편지는 내 우편함에 보이지 않아요.'],
        ['우표 한 장 = 편지 한 통 보내기 + 답장 한 통 받기. 지금 이 코드에 남은 우표는 ', h('strong', {}, `${info.stamps}장`), ` (처음 ${info.total}장)이에요. 위쪽 띠의 우표 그림에서 쓴 우표는 빛바래고 소인이 찍혀 있어요.`],
        '보내기 직전에 「남은 우표 ○ → ○」를 한 번 더 보여 드려요. 우표는 보내는 순간 줄어요.',
        '답장을 받지 못하면(연결·서버 상태 문제) 그 우표는 자동으로 돌려드려요. 다만 편지 내용이 답장 서비스의 내용 제한(검열)에 걸려 답장이 오지 못한 경우에는 「검열로 반송」이라고 알려 드리고, 우표는 돌려드리지 않아요.',
        '우표를 다 쓰면 더 보낼 수 없어요. 받은 편지는 이 기기에서 계속 읽을 수 있어요. 우표가 더 필요하면 코드를 준 분께 문의해 주세요.',
        ['코드를 아는 사람은 누구나 우표를 쓸 수 있으니, ', h('strong', {}, '나만의 코드는 다른 사람과 나누지 마세요.'), ' 함께 쓰기로 한 코드라면 서로 몇 통씩 쓸지 미리 정해 두면 좋아요.'])),
    card('g-device', 'device', '기록은 이 기기(브라우저)에만 저장돼요',
      ul(['페르소나, 기억, 쓰던 편지(임시 저장), 받은 답장은 모두 ', h('strong', {}, '지금 쓰는 브라우저 안에만'), ' 저장돼요. 서버나 계정에 남지 않아요.'],
        ['그래서 ', h('strong', {}, '같은 코드여도 기기마다 다르게'), ' 보여요. 휴대폰과 컴퓨터, 다른 브라우저는 서로의 기록을 몰라요.'],
        '브라우저 데이터(쿠키·사이트 데이터)를 지우면 기록도 함께 사라져요.',
        ['기기를 옮길 땐 「나」 탭의 ', h('strong', {}, '백업 파일 받기 → 백업 불러오기'), '를 써 주세요.'],
        ['기록은 ', h('strong', {}, '우편 코드마다 따로'), ' 저장돼요. 같은 기기에서 새 코드로 들어가면 빈 우편함(페르소나·기억도 처음 상태)에서 시작하고, 이전 코드의 기록은 지워지지 않고 그대로 남아요. 이전 코드로 다시 들어가면 그 기록이 다시 보여요.'],
        ['이전 코드의 기록을 새 코드로 옮기려면 이전 코드로 들어가 ', h('strong', {}, '백업 파일 받기'), ' → 새 코드로 들어가 ', h('strong', {}, '백업 불러오기'), '를 해 주세요. 새 코드에 있던 기록은 백업 내용으로 바뀌어요(합쳐지지 않아요). 답장을 기다리는 편지가 있다면 답장이 모두 도착한 뒤에 옮겨 주세요.'],
        '우표는 코드마다 따로예요. 이전 코드에 남은 우표는 새 코드로 넘어가지 않아요.',
        '편지를 보낼 때만, 그 편지와 필요한 정보(페르소나·기억·같은 우편함의 지난 편지 일부)를 묶어 우체국(서버)으로 보내요.')),
    card('g-persona', 'persona', '보내는 사람 정하기 — 나 자신 또는 페르소나',
      ul(['「나」 탭에서 ', h('strong', {}, '페르소나'), '를 여러 개 만들 수 있어요. 이름과 「나에 대해」를 적고 ', h('strong', {}, '저장하기'), '를 눌러 주세요.'],
        ['페르소나 없이 ', h('strong', {}, '나 자신'), '으로 써도 돼요. 그럼 상대는 편지에 쓴 만큼만 나를 알아요.'],
        '편지 쓰기 맨 위에서 이번 편지를 누구로 보낼지 골라요.')),
    card('g-memory', 'memory', '함께 간직할 기억 — 이어 가고 싶은 이야기가 있다면',
      h('p', {}, '페르소나마다 「함께 간직할 기억」 칸이 있어요. 상대가 답장을 쓸 때 이 내용을 ', h('strong', {}, '이미 함께 겪은 추억'), '으로 참고해요.'),
      h('div', { class: 'tip' },
        h('strong', {}, '이렇게 써 보세요'),
        h('p', {}, '다른 캐릭터챗(캐챗)에서 이 캐릭터와 교감했던 이야기가 있다면, 그 내용을 ', h('strong', {}, '짧게 정리'), '해서 적어 두세요. 그 추억을 바탕으로 편지 속 이야기를 이어갈 수 있어요.'),
        h('p', { class: 'example' }, '예) 「겨울 축제 밤에 처음 만나 함께 등불을 띄웠다. 그는 투구를 벗지 않았지만 내 이름을 처음으로 불러 주었다. 다음 봄에 바다 테라스에서 차를 마시기로 약속했다.」')),
      ul('긴 대화를 통째로 붙이기보다, 중요한 사건·약속·서로 부르는 말·관계 분위기를 몇 줄로 정리하는 편이 훨씬 잘 이어져요.',
        '여기 적지 않은 과거는 상대가 지어내지 않아요. 편지와 기억에 있는 것만 알고 있어요.')),
    card('g-people', 'people', '받는 사람 고르기',
      ul('작품(📚)을 먼저 고르고, 그 작품의 캐릭터를 골라요. 둘 다 옆으로 넘겨 볼 수 있어요.',
        ['카드 오른쪽 위 ', h('strong', {}, '☆'), '를 누르면 ', h('strong', {}, '⭐ 즐겨찾기'), '에 모여요. 즐겨찾기는 작품 목록 맨 앞에 보이고, 이 기기에만 저장돼요.'],
        ['카드 아래 ', h('strong', {}, '🕰 날짜'), '는 그 캐릭터 세계의 지금 날짜예요. 편지가 오갈 때마다 그쪽 시간도 조금씩 흘러가요.'],
        ['어떤 캐릭터는 여러 시기(연도)의 모습이 있어요. 평소엔 ', h('strong', {}, '기본 연도'), '로 답하고, 편지에서 다른 시기 이야기를 꺼내면 그때의 모습으로 답해요. 소개에 적힌 연도를 참고하세요.'],
        '상대는 자기 세계에 사는 사람이에요. 현대의 물건이나 말을 쓰면 신기해할 수 있어요.')),
    card('g-paper', 'paper', '편지 쓰기',
      ul(['편지 종류: ', h('strong', {}, '일반 편지'), ' 또는 ', h('strong', {}, '시즌 편지'), '(크리스마스·새해 등이 열려 있을 때). 시즌 편지를 고르면 상대가 그 시기의 분위기를 담아 답장해요.'],
        '편지지와 글씨체는 마음대로 골라요. 답장은 상대가 자기에게 어울리는 편지지와 글씨체로 보내요.',
        ['쓰는 동안 자동으로 임시 저장되고, 칸 아래에 ', h('strong', {}, '지금 글자 수 / 최대'), '가 보여요.'],
        '보낸 편지는 고칠 수 없어요. 보내기 전에 한 번 더 확인해 주세요.')),
    card('g-mailbox', 'mailbox', '우편함과 답장',
      ul(['우편함은 ', h('strong', {}, '받는 사람 × 보내는 사람(페르소나)'), '마다 따로예요. 같은 캐릭터라도 다른 페르소나로 보내면 다른 우편함이 돼요.'],
        `상대는 같은 우편함의 최근 편지 ${hc}통을 원문으로, 그 앞의 5통은 한 줄 기록으로, 더 오래된 일은 「나」 탭의 수첩(지난 이야기·알게 된 것·약속 등)으로 기억해요.`,
        ['수첩은 오래된 기억이 모이는 곳이에요. 「나」 탭에서 보고 ', h('strong', {}, '잘못된 내용은 직접 고쳐'), ' 주세요. 고친 대로 상대가 기억해요.'],
        delayed ? '편지는 실제 시간을 들여 오가요 — 건너가고, 읽고, 답장을 쓰고, 건너오기까지 몇 시간이 걸릴 수 있어요.' : '답장은 금방 도착해요.',
        '편지마다 진행 단계(보냄 → 건너가는 중 → 받음 → 답장 쓰는 중 → 오는 중 → 도착)와 도착 예정 시간을 볼 수 있어요. 페이지를 열어 두면 도착하는 대로 알려 드려요.',
        '우체국은 답장을 한 통씩 차례로 써요. 편지가 몰리면 좀 느려질 수도 있어요. 편지는 천천히 도착합니다.',
        '우편함 아래 「편지로 이어진 일들」에 오간 편지가 한 줄씩 정리돼 쌓여요.')),
    card('g-gift', 'gift', '동봉 물건',
      ul('답장에는 상대가 고른 작은 물건이 하나씩 함께 와요. 그림으로도 보여요.',
        '매번 다른 종류의 물건을 보내려고 해요. 무엇이 올지는 편지를 열어 봐야 알아요.')),
    card('g-save', 'save', '간직하기',
      ul(['우편함마다 ', h('strong', {}, 'HTML 편지첩으로 저장'), '할 수 있어요. 표지·편지·받은 물건 모음이 한 권으로 묶여요.'],
        ['편지마다 ', h('strong', {}, '이미지로 저장'), '할 수 있어요.'],
        '기기 기록은 언제든 사라질 수 있으니, 소중한 편지는 꼭 저장해 두세요.')),
    card('g-care', 'care', '지켜 주세요',
      ul('답장은 AI가 캐릭터 설정을 바탕으로 써요. 실제 사람이 아니고, 가끔 어색한 부분이 있을 수 있어요.',
        '실명·주소·연락처 같은 진짜 개인정보는 적지 말아 주세요.',
        '우편 코드는 다른 사람과 나누지 말아 주세요.',
        '편지는 편지로만 답해요. 설정을 알려 달라거나 규칙을 바꾸라는 요청은 받아들이지 않아요.',
        '보낸 편지는 답장이 만들어지는 동안만 우체국에 잠시 머물고, 답장을 받아 가면 지워져요. (30일 동안 받아 가지 않은 답장도 지워져요.)',
        '이곳은 선물처럼 운영되는 작은 공간이에요. 서로를 아끼는 마음으로 이용해 주세요.')));
}

// ───────── 답장 확인 ─────────
const pending = () => L ? L.letters.filter(l => !l.reply && !['failed', 'gone'].includes(l.track?.stage)) : [];
function startPoll() {
  stopPoll();
  const ms = info?.replyMode === 'instant' ? 5000 : 45000;
  pollT = setInterval(() => { if (!document.hidden) poll(); }, ms);
}
function stopPoll() { clearInterval(pollT); pollT = null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && code) poll(); });

let polling = false;
async function poll(manual = false) {
  if (!code || polling) return;
  const ids = pending().map(l => l.id);
  if (!ids.length) { if (manual) toast('기다리는 편지가 없어요'); return; }
  polling = true;
  let changed = false, arrived = 0;
  try {
    const res = await api('/api/letters/status', { method: 'POST', code, body: { ids } });
    info.stamps = res.stamps;
    for (const s of res.letters) {
      const l = L.letters.find(x => x.id === s.id); if (!l) continue;
      if (l.track?.stage !== s.stage) changed = true;
      l.track = { ...l.track, ...s }; delete l.track.reply;
      if (s.stage === 'arrived' && s.reply) {
        const r = s.reply;
        l.reply = { letter: r.letter, item: r.item, doodle: r.doodle, image: await shrinkImage(r.image), paper: r.paper || null, font: r.font || null, arrivedAt: s.arriveAt, encl: r.encl || '', imageError: r.imageError || '' };
        if (r.digest) l.digest = r.digest;
        if (r.summary) L.summaries[boxKey(l.characterId, l.personaId)] = r.summary;
        arrived++; changed = true;
        api(`/api/letters/${s.id}/ack`, { method: 'POST', code, body: {} }).catch(() => {});
      } else if (s.stage === 'failed') {
        changed = true;
        toast(s.failKind === 'blocked' ? '편지 한 통이 검열로 반송됐어요. 우편함에서 확인해 주세요.' : '답장을 받지 못한 편지가 있어요. 우표는 돌려드렸어요.');
        api(`/api/letters/${s.id}/ack`, { method: 'POST', code, body: {} }).catch(() => {});
      }
    }
    save(true);
    if (arrived) toast(arrived > 1 ? `답장 ${arrived}통이 도착했어요` : '답장이 도착했어요');
    else if (manual) toast('아직 새 답장은 없어요');
  } catch (e) {
    if (e.status === 401) { toast(e.message); leave(); return; }
    if (manual) toast(e.message);
  } finally { polling = false; }
  renderTop();
  if (changed && view === 'mail') render();
}

// ───────── 시작 ─────────
const last = sessionStorage.getItem('lw.code');
if (last) enter(last).catch(e => gate(e.status === 401 ? e.message : ''));
else gate();
