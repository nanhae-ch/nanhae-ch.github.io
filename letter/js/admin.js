import { api, h, $, initTheme, counted, toast, confirmBox, fmtTime, logo, backToTop, PAPERS, PAPER_DEFS, PAPER_GROUPS, FONTS } from './common.js';

let token = sessionStorage.getItem('lw.admin') || '';
let S = null;          // 서버 상태
let tab = 'notice';
let D = null;          // 설정 편집 사본
const keyTyped = {};   // 새로 적은 키
const models = {};     // `${provider}:${kind}` → 목록
let editing = null;    // 편집 중인 캐릭터/시즌
let lastMade = [];

const call = (path, opt = {}) => api(path, { ...opt, token }).catch(e => { if (e.status === 401 && path !== '/api/admin/login') { token = ''; sessionStorage.removeItem('lw.admin'); login(e.message); } throw e; });
const fail = e => toast(e.message, 5000);

// ───────── 로그인 ─────────
function login(err = '') {
  const app = $('#app'); app.innerHTML = '';
  const pw = h('input', { class: 'ink-input code-in', type: 'password', placeholder: '관리자 코드', autocomplete: 'off' });
  const msg = h('p', { class: 'small', style: 'color:var(--accent);min-height:1.4em' }, err);
  const go = async () => {
    try {
      const r = await api('/api/admin/login', { method: 'POST', body: { code: pw.value } });
      token = r.token; sessionStorage.setItem('lw.admin', token); await boot();
    } catch (e) { msg.textContent = e.message; }
  };
  pw.addEventListener('keydown', e => e.key === 'Enter' && go());
  const theme = h('button', { class: 'theme-btn' });
  app.append(h('main', { class: 'gate' }, h('div', { class: 'row end' }, theme),
    h('div', { class: 'sheet' }, h('div', { style: 'display:flex;justify-content:center;margin-bottom:6px' }, logo(72)),
      h('h1', {}, '관리자 모드'), h('p', { class: 'muted small' }, '우편함 입장 칸에 관리자 코드를 적어도 들어올 수 있어요.'), h('div', { class: 'field' }, pw), msg, h('button', { class: 'btn primary', onclick: go }, '들어가기'))));
  initTheme(theme); pw.focus();
}

async function boot() {
  S = await call('/api/admin/state');
  D = structuredClone(S.settings);
  shell(); render();
}

function shell() {
  const app = $('#app'); app.innerHTML = '';
  const theme = h('button', { class: 'theme-btn' });
  app.append(h('header', { class: 'topbar' },
    h('div', { class: 'inner' },
      h('div', { class: 'brand' }, logo(30), '우체국장실'),
      h('a', { href: './', class: 'small', target: '_blank' }, '게스트 화면 ↗'),
      h('div', { class: 'grow' }), theme,
      h('button', { class: 'btn ghost small', onclick: async () => { await call('/api/admin/logout', { method: 'POST', body: {} }).catch(() => {}); token = ''; sessionStorage.removeItem('lw.admin'); login(); } }, '나가기')),
    h('nav', { class: 'tabs', id: 'tabs' })),
  h('main', { class: 'wrap', id: 'view' }));
  initTheme(theme);
  backToTop();
}

const TABS = [['notice', '공지'], ['codes', '우편 코드'], ['jobs', '편지 현황'], ['chars', '캐릭터'], ['test', '답장 시험'], ['seasons', '시즌'], ['reply', '답장·지침'], ['conn', '연결'], ['limits', '글자 수']];
function render() {
  if (!S.adminCodeChanged) return firstCode();
  $('#tabs').replaceChildren(...TABS.map(([k, l]) => h('button', { class: 'tab', 'aria-selected': String(tab === k), onclick: () => { tab = k; editing = null; D = structuredClone(S.settings); render(); } }, l)));
  const v = $('#view'); v.innerHTML = '';
  ({ notice: vNotice, codes: vCodes, jobs: vJobs, chars: vChars, test: vTest, seasons: vSeasons, reply: vReply, conn: vConn, limits: vLimits })[tab](v);
}
function firstCode() {
  $('#tabs').replaceChildren();
  const v = $('#view'); v.innerHTML = '';
  const a = h('input', { class: 'ink-input code-in', type: 'password', autocomplete: 'new-password', placeholder: '새 관리자 코드' });
  const b = h('input', { class: 'ink-input code-in', type: 'password', autocomplete: 'new-password', placeholder: '한 번 더' });
  const msg = h('p', { class: 'small', style: 'color:var(--accent);min-height:1.4em' });
  const go = async () => {
    msg.textContent = '';
    if (a.value !== b.value) { msg.textContent = '두 칸이 서로 달라요.'; return; }
    if (!await confirmBox('관리자 코드 바꾸기', '이 코드는 처음 한 번만 바꿀 수 있어요. 잊지 않게 따로 적어 두세요.', '바꾸기')) return;
    try { setState(await call('/api/admin/code', { method: 'POST', body: { code: a.value } })); toast('관리자 코드를 바꿨어요. 다음부터는 새 코드로 들어와요.', 5000); }
    catch (e) { msg.textContent = e.message; }
  };
  v.append(h('div', { class: 'sheet', style: 'max-width:480px;margin:0 auto;text-align:center' },
    h('h2', {}, '처음 한 번, 관리자 코드를 바꿔 주세요'),
    h('p', { class: 'small muted' }, '지금 쓴 처음 코드는 공개된 기본값이라 누구나 알 수 있어요. 나만 아는 코드로 바꾸면 처음 코드는 더 쓸 수 없어요.'),
    h('ul', { class: 'notice small', style: 'text-align:left' },
      h('li', {}, '영문·숫자 10자 이상 (대소문자·하이픈은 구분하지 않아요)'),
      h('li', {}, '우편 입장 칸에 이 코드를 적으면 관리자 모드로 들어와요'),
      h('li', {}, '바꾼 뒤에는 화면에서 다시 바꿀 수 없어요')),
    h('div', { class: 'field' }, a), h('div', { class: 'field' }, b), msg,
    h('button', { class: 'btn primary', onclick: go }, '바꾸고 시작하기')));
  a.focus();
}
const setState = s => { S = s; D = structuredClone(S.settings); render(); };

// 입력 도우미
const field = (label, el, note) => h('label', { class: 'field' }, h('span', {}, label), el, note ? h('div', { class: 'opt-note' }, note) : null);
function inp(val, onv, attrs = {}) { const i = h('input', { class: 'ink-input', ...attrs }); i.value = val ?? ''; i.addEventListener('input', () => onv(i.value)); return i; }
function area(val, onv, max, rows = 5, ph = '') { const a = h('textarea', { class: 'ink-area', rows, placeholder: ph }); a.value = val ?? ''; return max ? counted(a, max, onv) : (a.addEventListener('input', () => onv(a.value)), a); }
function sel(val, opts, onv) { const s = h('select', { class: 'ink-input' }, opts.map(([v, l]) => h('option', { value: v }, l))); s.value = val ?? ''; s.addEventListener('change', () => onv(s.value)); return s; }
function sw(label, val, onv) { const c = h('input', { type: 'checkbox' }); c.checked = !!val; c.addEventListener('change', () => onv(c.checked)); return h('label', { class: 'switch' }, c, label); }
async function saveSettings(part) { try { setState(await call('/api/admin/settings', { method: 'PUT', body: part })); toast('저장했어요'); } catch (e) { fail(e); } }

// ───────── 공지 (게스트 화면 맨 아래에 뜸) ─────────
function vNotice(v) {
  const n = D.notice = D.notice || { enabled: false, title: '', text: '' };
  v.append(h('div', { class: 'sheet' },
    h('h2', {}, '게스트 공지'),
    h('p', { class: 'small muted' }, '켜 두면 게스트 화면 맨 아래(모든 탭)에 보여요. 점검·새 캐릭터·시즌 소식 같은 걸 적어 두세요. 비우거나 끄면 안 보여요.'),
    sw('공지 켜기', n.enabled, x => n.enabled = x),
    field('제목', inp(n.title, x => n.title = x, { maxlength: 80, placeholder: '예) 크리스마스 시즌 편지가 열렸어요' })),
    field('내용', area(n.text, x => n.text = x, 3000, 6, '줄바꿈 그대로 보여요.')),
    h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: () => saveSettings({ notice: n }) }, '저장'))));
}

// ───────── 우편 코드 ─────────
function vCodes(v) {
  const f = { stamps: 3, count: 1, memo: '' };
  v.append(h('div', { class: 'sheet' },
    h('h2', {}, '우편 코드 발급'),
    h('div', { class: 'grid2' },
      field('우표 수 (보낼 수 있는 편지 수)', inp(f.stamps, x => f.stamps = x, { type: 'number', min: 1, max: 999 })),
      field('몇 개 만들까요', inp(f.count, x => f.count = x, { type: 'number', min: 1, max: 50 }))),
    field('메모 (누구에게 줬는지 등, 게스트에게 안 보임)', inp('', x => f.memo = x, { maxlength: 100 })),
    h('div', { class: 'row end' }, h('button', {
      class: 'btn primary', onclick: async () => {
        try { const r = await call('/api/admin/codes', { method: 'POST', body: f }); lastMade = r.made; setState(r.state); } catch (e) { fail(e); }
      },
    }, '발급하기')),
    lastMade.length ? h('div', {}, h('p', { class: 'small muted' }, '새로 만든 코드 (눌러서 복사):'),
      h('div', { class: 'made', onclick: () => navigator.clipboard?.writeText(lastMade.join('\n')).then(() => toast('복사했어요')) }, lastMade.join('\n'))) : null));

  const rows = S.codes.map(c => h('tr', {},
    h('td', { class: 'mono' }, c.code, c.disabled ? h('div', { class: 'small', style: 'color:var(--accent)' }, '사용 중지') : null),
    h('td', {}, c.memo || h('span', { class: 'muted' }, '—')),
    h('td', {}, `${c.stamps} / ${c.total}`),
    h('td', { class: 'small' }, c.firstEnteredAt ? fmtTime(c.firstEnteredAt) : h('span', { class: 'muted' }, '아직')),
    h('td', { class: 'small' }, c.lastSentAt ? fmtTime(c.lastSentAt) : '—', c.jobs ? h('div', {}, `진행 중 ${c.jobs}`) : null),
    h('td', {}, h('div', { class: 'row', style: 'gap:4px' },
      h('button', { class: 'btn small', title: '우표 1장 더', onclick: () => patch(c, { addStamps: 1 }) }, '+1'),
      h('button', { class: 'btn small', title: '우표 1장 빼기', onclick: () => patch(c, { addStamps: -1 }) }, '−1'),
      h('button', { class: 'btn small', onclick: () => patch(c, { disabled: !c.disabled }) }, c.disabled ? '다시 쓰기' : '중지'),
      h('button', { class: 'btn small ghost', style: 'color:var(--accent)', onclick: async () => { if (await confirmBox('코드 삭제', `${c.code}를 지워요. 이 코드로 진행 중인 편지도 함께 지워지고, 게스트는 더 들어올 수 없어요.`, '삭제')) del(c); } }, '삭제')))));
  v.append(h('div', { class: 'sheet' }, h('h2', {}, `발급한 코드 (${S.codes.length})`),
    S.codes.length ? h('div', { style: 'overflow-x:auto' }, h('table', {}, h('tr', {}, ['코드', '메모', '우표', '처음 입장', '마지막 보냄', ''].map(t => h('th', {}, t))), rows))
      : h('p', { class: 'muted' }, '아직 없어요.')));
}
async function patch(c, body) { try { setState(await call(`/api/admin/codes/${c.code}`, { method: 'PATCH', body })); } catch (e) { fail(e); } }
async function del(c) { try { setState(await call(`/api/admin/codes/${c.code}`, { method: 'DELETE' })); } catch (e) { fail(e); } }

// ───────── 편지 현황 ─────────
const STAGE = { transit: '건너가는 중', received: '받음', writing: '답장 쓰는 중', returning: '오는 중', arrived: '도착(아직 안 받아 감)', failed: '실패' };
// 사용량: 글자 수·토큰·비용만 (편지 내용 없음)
async function usageSheet(v) {
  const box = h('div', { class: 'sheet' }, h('h2', {}, '쓴 토큰·비용'));
  v.append(box);
  try {
    const u = await call('/api/admin/usage');
    const rate = u.rate || 1327;
    const won = d => Math.round(d * rate).toLocaleString() + '원';
    const k = n => n >= 10000 ? (n / 1000).toFixed(1) + 'k' : n.toLocaleString();
    const card = (label, t) => h('div', { class: 'card', style: 'flex:1;min-width:150px;margin:4px 0' },
      h('div', { class: 'small muted' }, label), h('div', { style: 'font-size:1.3rem;font-weight:700' }, won(t.cost)),
      h('div', { class: 'small muted' }, `$${t.cost.toFixed(4)} · 편지 ${t.letters}통 · 시험 ${t.tests}번`),
      h('div', { class: 'small muted' }, `토큰 입력 ${k(t.in)} · 출력 ${k(t.out)} · 그림 ${t.images}장`));
    let rateIn = rate;
    box.append(
      h('div', { class: 'row', style: 'align-items:stretch' }, card('오늘', u.totals.today), card('이번 달', u.totals.month), card('전체', u.totals.all)),
      h('div', { class: 'row small muted', style: 'margin-top:6px' }, '환율 1달러 =',
        inp(rate, x => rateIn = x, { type: 'number', style: 'width:90px' }), '원',
        h('button', { class: 'btn small', onclick: async () => { try { await call('/api/admin/settings', { method: 'PUT', body: { krwRate: +rateIn } }); render(); } catch (e) { fail(e); } } }, '환율 저장')),
      h('p', { class: 'opt-note' }, '비용은 OpenRouter가 알려 준 실제 금액이에요(NanoGPT는 토큰만). 한 통 = 답장 + 요약(+그림).'));
    if (!u.records.length) { box.append(h('p', { class: 'muted' }, '아직 기록이 없어요.')); return; }
    const tk = x => x.calls ? `${k(x.in || 0)} / ${k(x.out || 0)}` : '—';
    box.append(h('div', { style: 'overflow-x:auto' }, h('table', {},
      h('tr', {}, ['때', '종류', '코드', '받는 이', '보낸 글자', '답장 글자', '답장 토큰(입/출)', '요약 토큰', '그림', '비용'].map(t => h('th', {}, t))),
      u.records.map(r => h('tr', {},
        h('td', { class: 'small' }, fmtTime(r.t)),
        h('td', { class: 'small' }, (r.kind === 'test' ? '시험' : r.kind === 'enclosure' ? '동봉·그림 다시 받기' : '편지') + (r.ok ? '' : ' (실패)') + (r.season ? ' ✦' : ''),
          r.ok ? null : h('div', { style: 'color:var(--accent)', title: r.reason || '' },
            (r.failKind === 'blocked' ? '검열(내용 제한)' : r.failKind === 'error' ? '상태 문제' : '이유 없음(예전 기록)')
            + (r.attempt ? ` · ${r.attempt}회째` : '') + (r.final ? (r.refunded ? ' · 최종, 우표 돌려줌' : r.kind === 'test' || r.kind === 'enclosure' ? ' · 최종' : ' · 최종, 우표 차감') : r.attempt ? ' · 다시 시도' : ''),
            r.reason ? h('div', { class: 'muted', style: 'max-width:260px;white-space:normal' }, r.reason.slice(0, 140)) : null)),
        h('td', { class: 'mono small' }, r.code || '—'),
        h('td', { class: 'small' }, r.character),
        h('td', { class: 'small' }, r.letterChars.toLocaleString() + '자'),
        h('td', { class: 'small' }, r.replyChars ? r.replyChars.toLocaleString() + '자' : '—'),
        h('td', { class: 'small', title: r.reply.model || '' }, tk(r.reply)),
        h('td', { class: 'small' }, tk(r.summary)),
        h('td', { class: 'small', title: r.image.model || '' }, r.image.calls ? `${r.image.calls}장` : '—'),
        h('td', { class: 'small' }, won(r.cost || 0)))))));
  } catch (e) { box.append(h('p', { style: 'color:var(--accent)' }, e.message)); }
}

async function vJobs(v) {
  usageSheet(v);
  const box = h('div', { class: 'sheet' }, h('div', { class: 'row between' }, h('h2', { style: 'margin:0' }, '오가는 편지'), h('button', { class: 'btn small', onclick: render }, '새로 고침')),
    h('p', { class: 'small muted' }, '게스트가 답장을 받아 가면 여기서 사라져요. 편지 내용은 보이지 않아요.'));
  v.append(box);
  try {
    const { jobs } = await call('/api/admin/jobs');
    if (!jobs.length) { box.append(h('p', { class: 'muted' }, '지금 오가는 편지가 없어요.')); return; }
    box.append(h('div', { style: 'overflow-x:auto' }, h('table', {},
      h('tr', {}, ['보낸 때', '코드', '받는 이', '단계', '도착 예정', ''].map(t => h('th', {}, t))),
      jobs.map(j => h('tr', {},
        h('td', { class: 'small' }, fmtTime(j.createdAt)),
        h('td', { class: 'mono small' }, j.code, j.memo ? h('div', { class: 'muted' }, j.memo) : null),
        h('td', {}, j.character, j.season ? h('div', { class: 'small muted' }, '✦ ' + j.season) : null),
        h('td', {}, STAGE[j.stage] || j.stage,
          j.failLabel ? h('div', { class: 'small' }, h('strong', {}, `이유: ${j.failLabel}`), j.stage === 'failed' ? (j.refunded ? ' · 우표 돌려줌' : ' · 우표 차감') : ' · 다시 시도 중') : null,
          j.error ? h('div', { class: 'small', style: 'color:var(--accent)' }, `${j.attempts}회 실패: ${j.error}`) : null),
        h('td', { class: 'small' }, j.arriveAt ? fmtTime(j.arriveAt) : (j.writeAt ? '답장 시작 ' + fmtTime(j.writeAt) : '')),
        h('td', {}, ['transit', 'received', 'writing', 'returning'].includes(j.stage)
          ? h('button', { class: 'btn small', title: '기다리지 않고 바로 진행 (시험용)', onclick: async () => { try { await call(`/api/admin/jobs/${j.id}/now`, { method: 'POST', body: {} }); toast('바로 진행해요'); setTimeout(render, 1500); } catch (e) { fail(e); } } }, '바로 진행') : null))))));
  } catch (e) { box.append(h('p', { style: 'color:var(--accent)' }, e.message)); }
}

// ───────── 캐릭터 ─────────
function vChars(v) {
  if (editing) return v.append(charForm(editing));
  v.append(h('div', { class: 'sheet' },
    h('div', { class: 'row between' }, h('h2', { style: 'margin:0' }, '캐릭터'), h('div', { class: 'row' }, importBtn(), h('button', { class: 'btn primary small', onclick: () => { editing = { active: true, emoji: '✉️', paper: 'cream', font: 'gowun' }; render(); } }, '새 캐릭터'))),
    h('p', { class: 'small muted' }, '게스트는 작품 → 캐릭터 순서로 골라요. 게스트에게는 작품·이름·이모지·소개만 보이고, 인물 정보와 문체는 답장을 쓸 때만 쓰여요.'),
    S.characters.length ? worksOf().map(w => h('div', {},
      h('div', { class: 'row between', style: 'margin:18px 0 4px' }, h('h3', { style: 'margin:0' }, '📚 ' + (w || '작품 없음')),
        w ? h('button', { class: 'btn small', onclick: () => editWorld(w) }, S.works?.[w]?.world ? '세계관 고치기' : '세계관 적기') : null),
      S.characters.filter(c => (c.work || '') === w).map(charCard)))
      : h('p', { class: 'muted' }, '아직 없어요.')));
}
const worksOf = () => [...new Set(S.characters.map(c => c.work || ''))];
const charCard = c => h('div', { class: 'card row' },
  h('span', { style: 'font-size:1.5rem' }, c.emoji || '✉️'),
  h('div', { class: 'grow' }, h('strong', {}, c.name), c.active === false ? h('span', { class: 'small muted' }, ' · 숨김') : null, h('div', { class: 'small muted' }, c.intro || '')),
  h('button', { class: 'btn small', onclick: () => { editing = structuredClone(c); render(); } }, '고치기'),
  h('button', { class: 'btn small ghost', style: 'color:var(--accent)', onclick: async () => { if (await confirmBox('캐릭터 삭제', `${c.name}을(를) 지울까요? 이미 오가는 편지는 그대로 답장이 와요.`, '삭제')) { try { setState(await call(`/api/admin/characters/${c.id}`, { method: 'DELETE' })); } catch (e) { fail(e); } } } }, '삭제'));
// 답장 편지지·글씨체 후보 (여러 개 체크 → 답장마다 AI가 어울리는 것 하나를 고름)
function pickMany(c) {
  if (!c.papers?.length) c.papers = [c.paper || 'cream'];
  if (!c.fonts?.length) c.fonts = [c.font || 'gowun'];
  const toggle = (arr, id, on) => { const i = arr.indexOf(id); if (on && i < 0) arr.push(id); if (!on && i >= 0 && arr.length > 1) arr.splice(i, 1); };
  const box = h('div');
  const draw = () => {
    box.replaceChildren(
      h('h3', { style: 'margin-top:16px' }, `답장 편지지 후보 (${c.papers.length})`),
      h('p', { class: 'opt-note' }, '여러 개 고르면 답장마다 내용·기분·계절에 맞춰 AI가 하나를 골라요. 하나만 고르면 늘 그 편지지예요.'),
      h('div', {}, PAPER_GROUPS.map(gn => h('div', { class: 'paper-group' }, h('div', { class: 'small muted' }, gn),
        h('div', { class: 'hscroll papers' }, PAPER_DEFS.filter(p => p.group === gn).map(p =>
          h('button', { class: 'paper-pick', type: 'button', 'aria-pressed': String(c.papers.includes(p.id)), onclick: () => { toggle(c.papers, p.id, !c.papers.includes(p.id)); draw(); } },
            h('span', { class: `pp letter paper-${p.id}` }), h('span', { class: 'pn' }, (c.papers.includes(p.id) ? '✓ ' : '') + p.name))))))),
      h('h3', { style: 'margin-top:16px' }, `답장 글씨체 후보 (${c.fonts.length})`),
      h('div', { class: 'chips' }, FONTS.map(([id, name]) => {
        const on = c.fonts.includes(id);
        return h('button', { type: 'button', class: `chip font-${id}`, 'aria-pressed': String(on), onclick: () => { toggle(c.fonts, id, !on); draw(); } }, (on ? '✓ ' : '') + name);
      })));
  };
  draw();
  return box;
}
function charForm(c) {
  return h('div', { class: 'sheet' },
    h('h2', {}, c.id ? `${c.name} 고치기` : '새 캐릭터'),
    field('작품 (게스트가 먼저 고르는 묶음)', h('div', {}, inp(c.work, x => c.work = x, { maxlength: 60, list: 'dl-works', placeholder: '예) 북쪽 등대 이야기' }),
      h('datalist', { id: 'dl-works' }, worksOf().filter(Boolean).map(w => h('option', { value: w }))))),
    h('div', { class: 'grid2' },
      field('이름', inp(c.name, x => c.name = x, { maxlength: 40 })),
      field('이모지 (목록에 보임)', inp(c.emoji, x => c.emoji = x, { maxlength: 8 }))),
    field('세계 날짜 (기본) — 첫 편지가 오가는 그 세계의 날짜', inp(c.startDate, x => c.startDate = x, { maxlength: 60, placeholder: '예) 제국력 305년 10월 17일 / 412년 4월 9일 / 2026년 9월 27일' }), '비워 두면 설정 속 연도로 짐작해요. 편지가 오갈 때마다 여기서부터 시간이 흘러가요.'),
    field('소개 (게스트에게 보임 · 60~120자 권장, 카드에 최대 6줄)', area(c.intro, x => c.intro = x, 300, 3, '예) 북쪽 바다가 보이는 성의 자작. 투구를 벗지 않지만 꽃병 하나도 조심스레 바로잡는 사람.'), '카드에서는 6줄을 넘으면 잘려요. 첫 문장에 가장 중요한 인상을 담아 주세요.'),
    field('인물 정보 (비공개 — 답장할 때 참고)', area(c.profile, x => c.profile = x, 12000, 10, '세계관, 나이, 성격, 말투, 사는 곳, 요즘 일, 보낸 사람과의 관계 등')),
    field('편지 문체 (비공개)', area(c.style, x => c.style = x, 3000, 4, '예) 존댓말, 짧은 문장, 날씨 이야기로 시작, 끝에 추신을 붙임')),
    pickMany(c),
    sw('게스트 목록에 보이기', c.active !== false, x => c.active = x),
    h('div', { class: 'row end', style: 'margin-top:16px' },
      h('button', { class: 'btn', onclick: () => { editing = null; render(); } }, '취소'),
      h('button', { class: 'btn primary', onclick: async () => { try { const s = await call('/api/admin/characters', { method: 'PUT', body: c }); editing = null; setState(s); toast('저장했어요'); } catch (e) { fail(e); } } }, '저장')));
}

// 작품 세계관 (그 작품 캐릭터의 답장 프롬프트에 [WORLD]로 붙음)
function editWorld(w) {
  let text = S.works?.[w]?.world || '';
  const d = h('dialog', {}, h('div', { class: 'sheet', style: 'width:min(92vw,640px)' },
    h('h3', {}, `📚 ${w} — 세계관`),
    h('p', { class: 'opt-note' }, '이 작품 캐릭터의 답장에 공통으로 붙어요. 영어로 적는 걸 권해요(답장은 보낸 사람의 언어로 나와요).'),
    area(text, x => text = x, 20000, 14),
    h('div', { class: 'row end', style: 'margin-top:10px' },
      h('button', { class: 'btn', onclick: () => d.close() }, '닫기'),
      h('button', { class: 'btn primary', onclick: async () => { try { setState(await call('/api/admin/works', { method: 'PUT', body: { name: w, world: text } })); d.close(); toast('저장했어요'); } catch (e) { fail(e); } } }, '저장'))));
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal();
}
// JSON 묶음 가져오기 (작품 세계관·캐릭터·시즌·공통 지침)
function importBtn() {
  const f = h('input', { type: 'file', accept: 'application/json', class: 'hidden', onchange: async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const j = JSON.parse(await file.text());
      const n = (j.characters || []).length, m = (j.seasons || []).length;
      if (!await confirmBox('JSON 가져오기', `캐릭터 ${n}명 · 시즌 ${m}개 · 작품 세계관 ${Object.keys(j.works || {}).length}개${typeof j.guide === 'string' ? ' · 공통 지침' : ''}\n같은 작품·이름의 캐릭터와 같은 이름의 시즌은 덮어써요.${j.replaceWork ? `\n「${j.replaceWork}」 작품에서 이 묶음에 없는 캐릭터는 지워요.` : ''}${j.imageGuide ? '\n그림 지침도 바꿔요.' : ''}`, '가져오기')) return;
      const r = await call('/api/admin/import', { method: 'POST', body: j }); setState(r.state); toast(`가져왔어요: 캐릭터 ${r.counts.characters} · 시즌 ${r.counts.seasons}${r.counts.removed ? ` · 정리 ${r.counts.removed}` : ''}`);
    } catch (err) { fail(err); }
  } });
  return h('span', {}, f, h('button', { class: 'btn small', onclick: () => f.click() }, 'JSON 가져오기'));
}

// ───────── 답장 시험 (우표·저장 없이, 숨긴 캐릭터도) ─────────
const T = { characterId: '', seasonId: '', mode: 'none', name: '', desc: '', memory: '', summary: '', body: '', withImage: false, withSummary: false };
let testOut = null, testBusy = false;
function vTest(v) {
  const chars = S.characters;
  v.append(h('div', { class: 'sheet' },
    h('h2', {}, '답장 시험'),
    h('p', { class: 'small muted' }, '게스트에게 보이지 않고, 우표도 쓰지 않아요. 저장된 연결로 바로 답장을 만들어요(실제 호출 비용이 들어요). 숨긴 캐릭터도 시험할 수 있어요.'),
    field('캐릭터', sel(T.characterId, [['', '— 고르기 —'], ...chars.map(c => [c.id, `${c.work ? c.work + ' · ' : ''}${c.name}${c.active === false ? ' (숨김)' : ''}`])], x => T.characterId = x)),
    field('편지 종류', sel(T.seasonId, [['', '일반 편지'], ...S.seasons.map(s => [s.id, '✦ ' + s.name + (s.active ? '' : ' (꺼짐)')])], x => T.seasonId = x)),
    h('div', { class: 'chips', style: 'margin:8px 0' },
      h('button', { class: 'chip', 'aria-pressed': String(T.mode === 'none'), onclick: () => { T.mode = 'none'; render(); } }, '나 자신'),
      h('button', { class: 'chip', 'aria-pressed': String(T.mode === 'persona'), onclick: () => { T.mode = 'persona'; render(); } }, '페르소나')),
    T.mode === 'persona' ? h('div', { class: 'grid2' }, field('이름', inp(T.name, x => T.name = x)), field('설명', inp(T.desc, x => T.desc = x))) : null,
    field('함께 간직할 기억 (선택)', area(T.memory, x => T.memory = x, 5000, 2)),
    field('지금까지의 요약 (선택)', area(T.summary, x => T.summary = x, 5000, 2)),
    field('편지', area(T.body, x => T.body = x, 20000, 7, '시험으로 보낼 편지')),
    h('div', { class: 'row' }, sw('그림도 그리기 (그림 연결이 켜져 있을 때)', T.withImage, x => T.withImage = x), sw('한 줄 정리·요약도 만들기', T.withSummary, x => T.withSummary = x)),
    h('div', { class: 'row end', style: 'margin-top:12px' }, h('button', {
      class: 'btn primary', disabled: testBusy, onclick: async () => {
        if (!T.characterId || !T.body.trim()) { toast('캐릭터와 편지를 적어 주세요'); return; }
        testBusy = true; testOut = null; render();
        try {
          testOut = await call('/api/admin/test-letter', { method: 'POST', body: { characterId: T.characterId, seasonId: T.seasonId, body: T.body, persona: { mode: T.mode, name: T.name, desc: T.desc }, memory: T.memory, summary: T.summary, withImage: T.withImage, withSummary: T.withSummary } });
        } catch (e) { fail(e); }
        testBusy = false; render();
      },
    }, testBusy ? '답장 쓰는 중…' : '시험 답장 받기'))));
  if (testOut) {
    const r = testOut.result, ch = chars.find(c => c.id === T.characterId);
    const pic = r.image ? h('img', { src: r.image, style: 'width:96px;height:96px;object-fit:contain' }) : null;
    v.append(h('div', { class: `letter paper-${r.paper || 'cream'} font-${r.font || 'gowun'}`, style: 'margin-top:18px' },
      h('div', { class: 'body' }, r.letter), h('div', { class: 'from' }, `From. ${ch?.name || ''}`)));
    v.append(h('div', { class: 'sheet small', style: 'margin-top:12px' },
      h('div', {}, `편지지: ${r.paper || '-'} · 글씨체: ${r.font || '-'}`),
      r.item ? h('div', { class: 'row', style: 'margin-top:8px' }, pic, h('div', {}, h('strong', {}, '동봉: ' + r.item.name), h('div', {}, r.item.desc))) : h('div', { class: 'muted' }, '동봉한 물건 없음'),
      r.imageError ? h('div', { style: 'color:var(--accent)' }, '그림 실패: ' + r.imageError) : null,
      testOut.usage ? h('div', { style: 'margin-top:8px' }, '이번 시험: ' + ['reply', 'summary', 'image'].filter(x => testOut.usage[x].calls).map(x => `${({ reply: '답장', summary: '요약', image: '그림' })[x]} ${testOut.usage[x].in ? testOut.usage[x].in + '/' + testOut.usage[x].out + '토큰 ' : ''}$${(testOut.usage[x].cost || 0).toFixed(4)}`).join(' · ')) : null,
      r.digest ? h('div', { style: 'margin-top:8px' }, `한 줄 정리 — 보냄: ${r.digest.sent} / 답장: ${r.digest.reply}`) : null,
      r.summary ? h('div', { style: 'margin-top:4px;white-space:pre-wrap' }, '요약: ' + r.summary) : null,
      h('details', { style: 'margin-top:10px' }, h('summary', {}, '보낸 지침(시스템 프롬프트) 보기'), h('pre', { style: 'white-space:pre-wrap;font-size:.78rem' }, testOut.system)),
      h('details', {}, h('summary', {}, '모델 원문 응답 보기'), h('pre', { style: 'white-space:pre-wrap;font-size:.78rem' }, testOut.raw))));
  }
}

// ───────── 시즌 ─────────
function vSeasons(v) {
  if (editing) return v.append(seasonForm(editing));
  v.append(h('div', { class: 'sheet' },
    h('div', { class: 'row between' }, h('h2', { style: 'margin:0' }, '시즌 편지'), h('button', { class: 'btn primary small', onclick: () => { editing = { active: true, paper: 'snow' }; render(); } }, '새 시즌')),
    h('div', { class: 'notice small' },
      h('p', { style: 'margin:0 0 6px' }, h('strong', {}, '시즌 편지란? '), '크리스마스·새해·벚꽃철처럼 특정 시기의 분위기를 담아 주고받는 편지예요.'),
      h('ul', { style: 'margin:0;padding-left:18px' },
        h('li', {}, '게스트가 편지 종류에서 시즌을 고르면, 여기 적은 「분위기 지침」이 답장 프롬프트에 붙어서 캐릭터가 그 시기의 느낌을 알아서 담아 답장해요.'),
        h('li', {}, '시즌을 고르면 기본 편지지가 그 시즌 편지지로 바뀌어요. (게스트가 다시 바꿀 수 있어요)'),
        h('li', {}, '켜져 있고 기간 안(한국 시간)일 때만 게스트에게 보여요. 기간을 비우면 켜 둔 동안 계속 보여요.'),
        h('li', {}, '일반 편지에는 시즌 지침이 붙지 않아요. 날짜는 늘 함께 전해져서 계절감은 조금 묻어날 수 있어요.'))),
    S.seasons.length ? S.seasons.map(s => h('div', { class: 'card row' },
      h('span', { class: `swatch letter paper-${s.paper || 'cream'}` }),
      h('div', { class: 'grow' }, h('strong', {}, s.name), h('span', { class: 'small muted' }, ` · ${s.active ? '켜짐' : '꺼짐'} · ${s.start || '…'} ~ ${s.end || '…'}`), h('div', { class: 'small muted' }, s.intro || '')),
      h('button', { class: 'btn small', onclick: () => { editing = structuredClone(s); render(); } }, '고치기'),
      h('button', { class: 'btn small ghost', style: 'color:var(--accent)', onclick: async () => { if (await confirmBox('시즌 삭제', `${s.name}을(를) 지울까요?`, '삭제')) { try { setState(await call(`/api/admin/seasons/${s.id}`, { method: 'DELETE' })); } catch (e) { fail(e); } } } }, '삭제')))
      : h('p', { class: 'muted' }, '아직 없어요. 예) 크리스마스 12-20 ~ 12-26, 새해 12-30 ~ 01-03')));
}
function seasonForm(s) {
  return h('div', { class: 'sheet' },
    h('h2', {}, s.id ? `${s.name} 고치기` : '새 시즌'),
    field('시즌 이름', inp(s.name, x => s.name = x, { maxlength: 40, placeholder: '크리스마스' })),
    field('소개 (게스트에게 보임)', area(s.intro, x => s.intro = x, 300, 2, '예) 눈 내리는 밤, 한 해의 마음을 담아 보내는 편지')),
    field('분위기 지침 (비공개 — 답장에 붙음)', area(s.mood, x => s.mood = x, 4000, 6, '예) 크리스마스 무렵. 답장에 겨울 풍경, 선물, 한 해를 돌아보는 마음을 자연스럽게 담는다. 동봉 물건은 계절에 어울리는 것.')),
    h('div', { class: 'grid2' },
      field('기본 편지지', sel(s.paper, PAPERS, x => s.paper = x)),
      h('div'),
      field('시작일', inp(s.start, x => s.start = x, { type: 'date' })),
      field('종료일', inp(s.end, x => s.end = x, { type: 'date' }))),
    sw('켜기', s.active, x => s.active = x),
    h('div', { class: 'row end', style: 'margin-top:16px' },
      h('button', { class: 'btn', onclick: () => { editing = null; render(); } }, '취소'),
      h('button', { class: 'btn primary', onclick: async () => { try { const r = await call('/api/admin/seasons', { method: 'PUT', body: s }); editing = null; setState(r); toast('저장했어요'); } catch (e) { fail(e); } } }, '저장')));
}

// ───────── 답장·지침 ─────────
function vReply(v) {
  setTimeout(() => modelGuidesSheet(v), 0);
  const r = D.reply;
  const range = (k, label) => h('div', { class: 'grid2' },
    field(`${label} — 최소(분)`, inp(r[k][0], x => r[k][0] = +x, { type: 'number', min: 0 })),
    field(`${label} — 최대(분)`, inp(r[k][1], x => r[k][1] = +x, { type: 'number', min: 0 })));
  v.append(h('div', { class: 'sheet' },
    h('h2', {}, '답장 방식'),
    field('사이트 이름', inp(D.siteTitle, x => D.siteTitle = x, { maxlength: 40 })),
    h('div', { class: 'chips', style: 'margin:8px 0' },
      h('button', { class: 'chip', 'aria-pressed': String(r.mode === 'delayed'), onclick: () => { r.mode = 'delayed'; render2(); } }, '시간 들여 도착'),
      h('button', { class: 'chip', 'aria-pressed': String(r.mode === 'instant'), onclick: () => { r.mode = 'instant'; render2(); } }, '바로 도착')),
    r.mode === 'delayed'
      ? h('div', {}, range('transit', '건너가는 데'), range('writing', '받고 답장 쓰기까지'), range('returning', '답장이 건너오는 데'),
        h('p', { class: 'opt-note' }, '각 구간은 최소~최대 사이에서 무작위로 정해져요. 1440분 = 하루.'))
      : field('단계마다 걸리는 시간(초)', inp(r.instantSeconds, x => r.instantSeconds = +x, { type: 'number', min: 1, max: 120 }), '바로 도착이어도 진행 단계는 짧게 보여 줘요. 답장 생성 시간은 따로 더해져요.'),
    field('지난 편지 원문 몇 통을 함께 보낼까요 (기본 2)', inp(D.historyCount, x => D.historyCount = +x, { type: 'number', min: 0, max: 20 }), '같은 캐릭터 × 같은 페르소나 우편함의 최근 편지만 원문으로 보내요. 그보다 오래된 편지는 한 줄 정리로 가요. 많을수록 맥락이 좋지만 비용이 늘어요.'),
    h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: () => saveSettings({ siteTitle: D.siteTitle, reply: D.reply, historyCount: D.historyCount, guide: D.guide, memory: D.memory, doodle: D.doodle, modelGuides: D.modelGuides }) }, '저장'))));
  v.append(h('div', { class: 'sheet' },
    h('h2', {}, '공통 지침'),
    h('p', { class: 'small muted' }, '모든 답장 프롬프트 앞에 붙어요. 캐릭터 정보·시즌 분위기·보낸 사람 정보는 따로 붙어요.'),
    area(D.guide, x => D.guide = x, 8000, 8),
    h('div', { class: 'row end' }, h('button', { class: 'btn small', onclick: () => { D.guide = S.recommended.guide; render2(); toast('추천 공통 지침을 넣었어요. 「저장」을 눌러 주세요.'); } }, '추천 공통 지침 넣기')),
    h('hr', { class: 'sep' }),
    h('h3', {}, '편지로 쌓이는 기억 (자동 압축 요약)'),
    sw('답장마다 요약 만들기 (글 생성 1번 더)', D.memory.enabled, x => D.memory.enabled = x),
    field('수첩 최대 글자 수 (지난 이야기 포함, 기본 3000)', inp(D.memory.maxChars, x => D.memory.maxChars = +x, { type: 'number', min: 100, max: 6000 })),
    field('요약 지침 (덧붙임)', area(D.memory.guide, x => D.memory.guide = x, 4000, 3)),
    h('hr', { class: 'sep' }),
    h('h3', {}, '동봉 물건 그림'),
    sw('그림 연결이 꺼져 있을 때 AI에게 SVG 낙서를 그리게 하기', D.doodle, x => D.doodle = x),
    h('p', { class: 'opt-note' }, '그림 연결(「연결」 탭)이 켜져 있으면 그림 모델이 우선이에요.'),
    h('div', { class: 'row end', style: 'margin-top:14px' }, h('button', { class: 'btn primary', onclick: () => saveSettings({ siteTitle: D.siteTitle, reply: D.reply, historyCount: D.historyCount, guide: D.guide, memory: D.memory, doodle: D.doodle, modelGuides: D.modelGuides }) }, '저장'))));
}
// 모델별 추가 지침: 글 모델 id가 조건(정규식)에 맞을 때만 답장 지침에 붙음
function modelGuidesSheet(v) {
  D.modelGuides = D.modelGuides || [];
  const cur = (D.text?.model || S.presets.text[0].id).toLowerCase();
  const hits = g => { try { return g.enabled && g.match && new RegExp(g.match, 'i').test(cur); } catch { return false; } };
  v.append(h('div', { class: 'sheet' },
    h('h2', {}, '모델별 추가 지침'),
    h('p', { class: 'small muted' }, `글 모델 이름이 조건에 맞을 때만 답장 지침에 덧붙어요. 중국계 모델(DeepSeek·Qwen 등)의 번역투·어순을 바로잡을 때 써요. 지금 글 모델: ${cur}`),
    D.modelGuides.length ? null : h('p', { class: 'muted' }, '규칙이 없어요.'),
    D.modelGuides.map((g, i) => h('div', { class: 'card' },
      h('div', { class: 'row between' },
        h('strong', {}, g.name || '이름 없는 규칙', hits(g) ? h('span', { class: 'badge done', style: 'margin-left:8px' }, '지금 모델에 적용됨') : h('span', { class: 'badge', style: 'margin-left:8px' }, '지금 모델엔 안 붙음')),
        h('div', { class: 'row' }, sw('켜기', g.enabled, x => { g.enabled = x; render2(); }),
          h('button', { class: 'btn ghost small', style: 'color:var(--accent)', onclick: () => { D.modelGuides.splice(i, 1); render2(); } }, '삭제'))),
      h('div', { class: 'grid2' },
        field('규칙 이름', inp(g.name, x => g.name = x, { maxlength: 60 })),
        field('모델 이름 조건 (정규식, | 로 여러 개)', inp(g.match, x => g.match = x, { maxlength: 200, placeholder: 'deepseek|qwen' }))),
      field('추가 지침', area(g.guide, x => g.guide = x, 6000, 8)))),
    h('div', { class: 'row between', style: 'margin-top:10px' },
      h('div', { class: 'row' },
        h('button', { class: 'btn small', onclick: () => { D.modelGuides.push({ name: '', match: '', enabled: true, guide: '' }); render2(); } }, '+ 규칙 추가'),
        h('button', { class: 'btn small', onclick: () => { D.modelGuides.push(structuredClone(S.recommended.koRule)); render2(); toast('한국어 자연화 규칙을 넣었어요. 「저장」을 눌러 주세요.'); } }, '한국어 자연화 규칙 넣기')),
      h('button', { class: 'btn primary', onclick: () => saveSettings({ siteTitle: D.siteTitle, reply: D.reply, historyCount: D.historyCount, guide: D.guide, memory: D.memory, doodle: D.doodle, modelGuides: D.modelGuides }) }, '저장'))));
}

// 편집 중인 값 유지한 채 다시 그리기
const render2 = () => render();

// ───────── 연결 ─────────
const OPT_PARAM = { temperature: ['temperature'], top_p: ['top_p'], max_tokens: ['max_tokens'], reasoning_effort: ['reasoning', 'reasoning_effort', 'include_reasoning'] };
function vConn(v) {
  const pv = h('div', { class: 'sheet' }, h('h2', {}, 'API 제공처'), h('p', { class: 'small muted' }, '키는 VPS에만 저장되고, 여기에는 끝 네 자리만 보여요.'));
  for (const p of S.providers) {
    const cur = S.settings.providers[p];
    const key = h('input', { class: 'ink-input', type: 'password', placeholder: cur.key ? `저장된 키 ${cur.key}` : 'API 키', autocomplete: 'off' });
    key.addEventListener('input', () => keyTyped[p] = key.value);
    pv.append(h('div', { class: 'card' },
      h('div', { class: 'row between' }, h('strong', {}, p === 'openrouter' ? 'OpenRouter' : 'NanoGPT'), sw('사용', D.providers[p].enabled, x => D.providers[p].enabled = x)),
      field('API 키', key),
      cur.key ? h('button', { class: 'btn small ghost', onclick: async () => { if (await confirmBox('키 지우기', `${p} 키를 지울까요?`, '지우기')) saveSettings({ providers: { [p]: { key: null } } }); } }, '저장된 키 지우기') : null));
  }
  v.append(pv);

  // 글 생성
  const t = D.text;
  const tk = `${t.provider}:text`;
  const list = models[tk];
  const cur = list?.find(m => m.id === t.model);
  const params = cur?.params || null;
  const show = k => !params || OPT_PARAM[k].some(x => params.includes(x));
  const o = t.options = t.options || {};
  const dl = h('datalist', { id: 'dl-text' }, [...S.presets.text.map(p => h('option', { value: p.id }, '★ ' + p.label)), ...(list || []).filter(m => !S.presets.text.some(p => p.id === m.id)).map(m => h('option', { value: m.id }, m.name))]);
  const opts = h('div', { class: 'grid2' },
    show('temperature') ? field('온도 (0~2, 비우면 모델 기본)', inp(o.temperature, x => o.temperature = x, { type: 'number', step: '0.05', min: 0, max: 2 })) : null,
    show('top_p') ? field('top_p (0~1)', inp(o.top_p, x => o.top_p = x, { type: 'number', step: '0.05', min: 0, max: 1 })) : null,
    show('max_tokens') ? field('최대 출력 토큰', inp(o.max_tokens, x => o.max_tokens = x, { type: 'number', min: 16 }), '추론 모델은 생각에도 토큰을 써요. 너무 작으면 답장이 잘려요.') : null,
    show('reasoning_effort') ? field('추론 정도', sel(o.reasoning_effort || '', [['', '모델 기본'], ['minimal', '아주 적게'], ['low', '적게'], ['medium', '보통'], ['high', '많이']], x => o.reasoning_effort = x)) : null);
  v.append(h('div', { class: 'sheet' },
    h('h2', {}, '글 생성 (답장·요약)'),
    h('div', { class: 'grid2' },
      field('제공처', sel(t.provider, S.providers.map(p => [p, p]), x => { t.provider = x; render2(); })),
      field('모델', h('div', {}, inp(t.model, x => { t.model = x; }, { list: 'dl-text', placeholder: '비우면 기본: ' + S.presets.text[0].label, onchange: () => render2() }), dl))),
    presetRow(S.presets.text, t.model, id => { t.provider = 'openrouter'; t.model = id; render2(); }),
    h('div', { class: 'row' },
      h('button', { class: 'btn small', onclick: () => loadModels(t.provider, 'text') }, list ? `모델 목록 다시 불러오기 (${list.length})` : '모델 목록 불러오기'),
      h('button', { class: 'btn small', onclick: testText }, '연결 시험 (글 1번 호출)')),
    t.provider === 'openrouter' ? (() => {
      const rt = t.routing = t.routing || { zdr: true, noDataCollection: true, noFp4: true, sort: '' };
      return h('div', { class: 'card', style: 'margin-top:14px' },
        h('strong', {}, '제공처 고르기 (OpenRouter)'),
        h('p', { class: 'opt-note' }, '같은 모델도 여러 회사(제공처)가 돌려요. 가격이 싼 곳은 데이터를 보관하거나 저정밀(fp4)로 돌리는 경우가 있어요. 편지는 개인적인 글이라 아래 세 개를 켜 두는 걸 권해요. 조건에 맞는 곳이 없으면 답장이 실패해요.'),
        h('div', { style: 'display:grid;gap:6px' },
          sw('ZDR만 (요청 내용을 저장하지 않는 제공처만)', rt.zdr, x => rt.zdr = x),
          sw('데이터 수집·학습하는 제공처 제외', rt.noDataCollection, x => rt.noDataCollection = x),
          sw('fp4 같은 저정밀 제공처 제외 (fp8 이상)', rt.noFp4, x => rt.noFp4 = x)),
        field('우선순위', sel(rt.sort || '', [['', 'OpenRouter 기본 (가격·안정성 균형)'], ['price', '가장 싼 곳'], ['throughput', '가장 빠른 생성'], ['latency', '가장 빠른 첫 응답']], x => rt.sort = x)));
    })() : null,
    h('h3', { style: 'margin-top:18px' }, '모델 세부 옵션'),
    h('p', { class: 'opt-note' }, params ? `「${cur.name}」이(가) 지원하는 옵션만 보여요.` : (t.provider === 'nanogpt' ? 'NanoGPT는 모델별 지원 옵션 정보를 주지 않아 모두 보여요. 지원하지 않는 옵션은 무시되거나 오류가 날 수 있어요.' : '모델 목록을 불러오면 그 모델이 지원하는 옵션만 보여요.')),
    opts));

  // 그림
  const im = D.image;
  const ik = `${im.provider}:image`;
  const ilist = models[ik];
  const idl = h('datalist', { id: 'dl-img' }, [...S.presets.image.map(p => h('option', { value: p.id }, '★ ' + p.label)), ...(ilist || []).filter(m => !S.presets.image.some(p => p.id === m.id)).map(m => h('option', { value: m.id }, m.name))]);
  v.append(h('div', { class: 'sheet' },
    h('div', { class: 'row between' }, h('h2', { style: 'margin:0' }, '그림 (동봉 물건)'), sw('사용', im.enabled, x => im.enabled = x)),
    h('p', { class: 'small muted' }, '켜면 답장에 동봉된 물건을 그림 모델로 그려요. 답장 한 통마다 그림 1장 비용이 들어요.'),
    h('div', { class: 'grid2' },
      field('제공처', sel(im.provider, S.providers.map(p => [p, p]), x => { im.provider = x; render2(); })),
      field('모델', h('div', {}, inp(im.model, x => im.model = x, { list: 'dl-img', placeholder: '비우면 기본: ' + S.presets.image[0].label }), idl)),
      field('크기 (NanoGPT)', inp(im.size, x => im.size = x, { placeholder: '1024x1024' }))),
    h('button', { class: 'btn small', onclick: () => loadModels(im.provider, 'image') }, ilist ? `그림 모델 다시 불러오기 (${ilist.length})` : '그림 모델 목록 불러오기'),
    presetRow(S.presets.image, im.model, id => { im.provider = 'openrouter'; im.model = id; render2(); }),
    field('그림 지침 (영문 권장 · 그림 프롬프트의 Style로 붙음)', area(im.guide, x => im.guide = x, 4000, 6, '화풍, 배경, 금지할 것 등')),
    h('div', { class: 'row end' }, h('button', { class: 'btn small', onclick: () => { im.guide = S.recommended.imageGuide; render2(); toast('추천 그림 지침을 넣었어요. 「연결 저장」을 눌러 주세요.'); } }, '추천 그림 지침 넣기'))));

  v.append(h('div', { class: 'row end' }, h('button', {
    class: 'btn primary', onclick: () => {
      const providers = {};
      for (const p of S.providers) providers[p] = { enabled: D.providers[p].enabled, ...(keyTyped[p] ? { key: keyTyped[p] } : {}) };
      for (const p of Object.keys(keyTyped)) delete keyTyped[p];
      saveSettings({ providers, text: D.text, image: D.image });
    },
  }, '연결 저장')));
}
// 「딸깍」 추천 모델 버튼
function presetRow(list, cur, pick) {
  return h('div', { style: 'margin:6px 0 4px' },
    h('div', { class: 'small muted' }, '추천 모델 (눌러서 바로 선택 · 맨 앞이 기본)'),
    h('div', { class: 'chips', style: 'margin-top:4px' }, list.map((p, i) => {
      const on = cur === p.id || (!cur && i === 0);
      return h('button', { class: 'chip', type: 'button', 'aria-pressed': String(on), title: p.id, onclick: () => pick(p.id) },
        (on ? '✓ ' : '') + p.label, h('span', { class: 'small muted' }, ' · ' + p.note));
    })));
}
async function loadModels(provider, kind) {
  try { const r = await call(`/api/admin/models?provider=${provider}&kind=${kind}`); models[`${provider}:${kind}`] = r.models; toast(`모델 ${r.models.length}개`); render2(); }
  catch (e) { fail(e); }
}
async function testText() {
  if (!await confirmBox('연결 시험', '저장된 설정으로 글 생성을 1번 호출해요. (적은 비용이 들 수 있어요) 먼저 「연결 저장」을 눌렀는지 확인하세요.', '호출')) return;
  try { const r = await call('/api/admin/test', { method: 'POST', body: {} }); toast('응답: ' + r.text, 8000); } catch (e) { fail(e); }
}

// ───────── 글자 수 ─────────
function vLimits(v) {
  const L = D.limits;
  v.append(h('div', { class: 'sheet' },
    h('h2', {}, '입력 칸 글자 수 제한'),
    h('p', { class: 'small muted' }, '게스트 화면에 「지금/최대」로 보이고, 서버에서도 한 번 더 확인해요.'),
    h('div', { class: 'grid2' },
      field('편지 본문', inp(L.letter, x => L.letter = +x, { type: 'number', min: 1 })),
      field('페르소나 이름', inp(L.personaName, x => L.personaName = +x, { type: 'number', min: 1 })),
      field('페르소나 설명', inp(L.persona, x => L.persona = +x, { type: 'number', min: 1 })),
      field('함께 간직할 기억', inp(L.memory, x => L.memory = +x, { type: 'number', min: 1 }))),
    h('p', { class: 'opt-note' }, '자동 요약 길이는 「답장·지침」 탭에서 정해요.'),
    h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: () => saveSettings({ limits: L }) }, '저장'))));
}

// ───────── 시작 ─────────
if (token) boot().catch(() => login()); else login();
