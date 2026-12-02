// 편지지 모음: 색·줄 색·글자 색 + SVG 무늬 타일. 화면(CSS)과 이미지 저장(canvas)이 같은 정의를 씀.

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const g = (x, y, s, rot, body, op = 1) => `<g transform="translate(${x} ${y}) rotate(${rot || 0}) scale(${s / 20})" opacity="${op}">${body}</g>`;

// ── 무늬 조각 (20 단위 크기 기준) ──
const flower = (fill, center, stroke = '') => [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-5.4" rx="3.9" ry="5.6" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width=".6"` : ''} transform="rotate(${a})"/>`).join('') + `<circle r="2.6" fill="${center}"/>`;
const petal = fill => `<path d="M0 -6C3 -6 4 -2 0 4C-4 -2 -3 -6 0 -6Z" fill="${fill}"/>`;
const heart = fill => `<path d="M0 8C-5 4.5 -9 1.5 -9 -2.5A4.6 4.6 0 0 1 0 -4.5A4.6 4.6 0 0 1 9 -2.5C9 1.5 5 4.5 0 8Z" fill="${fill}"/>`;
const starPts = (r, k = .45) => Array.from({ length: 10 }, (_, i) => { const a = (-90 + i * 36) * Math.PI / 180, rr = i % 2 ? r * k : r; return `${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`; }).join(' ');
const star = (fill, k) => `<polygon points="${starPts(9, k)}" fill="${fill}"/>`;
const snowflake = stroke => `<g stroke="${stroke}" stroke-width="1.3" stroke-linecap="round" fill="none">${[0, 60, 120].map(a => `<path transform="rotate(${a})" d="M0 -9V9M-2.6 -6.4L0 -4.2L2.6 -6.4M-2.6 6.4L0 4.2L2.6 6.4"/>`).join('')}</g>`;
const leaf = fill => `<path d="M-9 0Q0 -7 9 0Q0 7 -9 0Z" fill="${fill}"/><path d="M-8 0H7" stroke="#ffffff" stroke-opacity=".45" stroke-width=".8"/>`;
const chick = `<ellipse cx="0" cy="3" rx="8.5" ry="7" fill="#ffd94f"/><circle cx="3.5" cy="-4.5" r="5.6" fill="#ffd94f"/><circle cx="5.3" cy="-5.6" r=".95" fill="#5a4630"/><path d="M8.6 -4.4L12 -3.2L8.6 -2Z" fill="#f2983a"/><circle cx="4.4" cy="-2.4" r="1.2" fill="#f7a39b" opacity=".75"/><path d="M-4.5 2.5Q-1.5 6.5 1.5 2.5" fill="none" stroke="#e8b52c" stroke-width="1.1"/><path d="M-2 9.6V12.4M2 9.6V12.4" stroke="#f2983a" stroke-width="1.1" stroke-linecap="round"/>`;
const strawberry = `<path d="M0 9C-7 4.5 -8.6 -1.5 -6.5 -4.6C-3.8 -7.6 3.8 -7.6 6.5 -4.6C8.6 -1.5 7 4.5 0 9Z" fill="#ef6f72"/><path d="M-5.5 -5.8L-2.6 -4.4L0 -7.4L2.6 -4.4L5.5 -5.8L4 -3.2H-4Z" fill="#6bab5a"/>` + [[-3, -1], [2.2, -1.8], [-1, 2.6], [3, 2], [0, -.2], [-3.4, 3.2]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx=".6" ry=".9" fill="#fff0b8"/>`).join('');
const cloud = (fill, stroke) => `<path d="M-9 5A4 4 0 0 1 -8 -2.8A5.6 5.6 0 0 1 2.6 -4.4A4.3 4.3 0 0 1 9.2 -.4A3 3 0 0 1 8.6 5Z" fill="${fill}" stroke="${stroke}" stroke-width=".9"/>`;
const rose = `<path d="M-3 6Q-8 7 -10 11" stroke="#7aa36a" stroke-width="1.2" fill="none"/><path d="M-6 8Q-10 5 -12 8Q-9 10 -6 8Z" fill="#8cbf78"/><circle r="6.6" fill="#ea8e9b"/><path d="M-3.4 -.6A3.4 3.4 0 1 1 .6 3.8A2.2 2.2 0 1 1 1.8 .2" fill="none" stroke="#c8566b" stroke-width="1.1" stroke-linecap="round"/>`;
const lavender = `<path d="M0 10V-7" stroke="#8aa978" stroke-width="1"/>` + [[-1.6, -8], [1.6, -6], [-1.6, -4], [1.6, -2], [-1.6, 0], [1.4, 2]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.7" ry="2.3" fill="#a98fd0"/>`).join('');
const tulip = color => `<path d="M0 3V12" stroke="#6ea25e" stroke-width="1.3"/><path d="M0 9Q4.5 5.5 7 7.5Q3.6 10 0 9Z" fill="#7fb46c"/><path d="M-5.5 -6Q-5.5 4 0 4Q5.5 4 5.5 -6L2.8 -3L0 -7L-2.8 -3Z" fill="${color}"/>`;
const lemon = `<circle r="8" fill="#ffe57a" stroke="#f0c64a" stroke-width="1.6"/>` + [0, 60, 120].map(a => `<path transform="rotate(${a})" d="M0 -6.4V6.4" stroke="#fff7cf" stroke-width="1"/>`).join('');
const maple = fill => `<polygon points="${starPts(9, .5)}" fill="${fill}"/><path d="M0 2V10" stroke="${fill}" stroke-width="1.2"/>`;
const holly = `<path d="M0 0C-3 -3 -7 -2 -10 -5C-9 -2 -10 0 -7 1C-9 3 -6 5 -4 3C-3 5 -1 3 0 0Z" fill="#4f8a5b"/><path d="M0 0C3 -3 7 -2 10 -5C9 -2 10 0 7 1C9 3 6 5 4 3C3 5 1 3 0 0Z" fill="#5e9a68"/><circle cx="-1.6" cy="1.4" r="2" fill="#d2443d"/><circle cx="1.8" cy="1.8" r="2" fill="#c43a35"/><circle cx="0" cy="-1" r="2" fill="#e0544b"/>`;
const shell = `<path d="M0 8L-8 -2A8 8 0 0 1 8 -2Z" fill="#f6cdb8"/>` + [-5, -2.5, 0, 2.5, 5].map(x => `<path d="M0 8L${x} -6" stroke="#e8a98e" stroke-width=".8"/>`).join('');
const clover = `<path d="M0 10Q1 4 0 0" stroke="#6aa55c" stroke-width="1.1" fill="none"/>` + [0, 120, 240].map(a => `<g transform="rotate(${a})"><circle cx="-2.4" cy="-3.6" r="3" fill="#8cc97a"/><circle cx="2.4" cy="-3.6" r="3" fill="#8cc97a"/></g>`).join('');
const paw = fill => `<ellipse cx="0" cy="3" rx="4.6" ry="3.8" fill="${fill}"/>` + [[-5, -2.5], [-1.8, -5.6], [1.8, -5.6], [5, -2.5]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.9" ry="2.4" fill="${fill}"/>`).join('');

const gridTile = (n, c) => svg(n, n, `<path d="M${n - .5} 0V${n}M0 ${n - .5}H${n}" stroke="${c}" stroke-width="1"/>`);
const dotTile = (n, r, c, op = 1) => svg(n, n, `<circle cx="${n / 4}" cy="${n / 4}" r="${r}" fill="${c}" opacity="${op}"/><circle cx="${n * 3 / 4}" cy="${n * 3 / 4}" r="${r}" fill="${c}" opacity="${op}"/>`);
const stripeTile = (n, w, c, op = 1) => svg(n, n, `<rect width="${w}" height="${n}" fill="${c}" opacity="${op}"/>`);
const checkTile = (n, c, op) => svg(n, n, `<rect width="${n / 2}" height="${n / 2}" fill="${c}" opacity="${op}"/><rect x="${n / 2}" y="${n / 2}" width="${n / 2}" height="${n / 2}" fill="${c}" opacity="${op}"/>`);
// 무늬 두세 개를 흩뿌린 타일
const scatter = (n, items) => svg(n, n, items.map(([x, y, s, rot, body, op]) => g(x, y, s, rot, body, op ?? 1)).join(''));

export const PAPER_GROUPS = ['기본', '모눈·도트·줄무늬', '꽃', '귀여운', '계절', '특별'];
const P = (id, name, group, bg, line, ink, tile, css = '') => ({ id, name, group, bg, line, ink: ink || '#3b3129', tile, css });

export const PAPER_DEFS = [
  P('cream', '크림 줄지', '기본', '#fbf6ea', '#ddd0b8'),
  P('ivory', '아이보리', '기본', '#fffdf7', '#ece3d0'),
  P('kraft', '크라프트', '기본', '#d9c4a0', '#b79c74', '#3a2a1a'),
  P('sky', '하늘빛', '기본', '#eef5f9', '#bdd3e0', '#2c3a46'),
  P('sage', '세이지', '기본', '#eef2e6', '#c9d3b6', '#34402c'),
  P('peach', '복숭아', '기본', '#fdeee4', '#f0cdb6'),

  P('grid', '모눈 파랑', '모눈·도트·줄무늬', '#fbfdff', '#cfe0ef', '#2c3a46', gridTile(22, '#bcd3ea')),
  P('grid-pink', '모눈 분홍', '모눈·도트·줄무늬', '#fff8fa', '#f2c9d4', '', gridTile(22, '#f5cdd8')),
  P('grid-mint', '모눈 민트', '모눈·도트·줄무늬', '#f5fcf8', '#bfe3d1', '#2f4038', gridTile(22, '#c4e8d6')),
  P('grid-yellow', '모눈 노랑', '모눈·도트·줄무늬', '#fffdf0', '#ecdd9c', '', gridTile(22, '#f0e3a6')),
  P('grid-lilac', '모눈 연보라', '모눈·도트·줄무늬', '#fbf9ff', '#ddd3f0', '#3a3350', gridTile(18, '#e2d9f3')),
  P('dot-pink', '분홍 물방울', '모눈·도트·줄무늬', '#fff4f6', '#f2c6d0', '', dotTile(28, 2.6, '#f5b8c6', .8)),
  P('dot-navy', '남색 물방울', '모눈·도트·줄무늬', '#f4f6fb', '#cdd4e8', '#26304a', dotTile(30, 2.2, '#8f9cc6', .55)),
  P('dot-mustard', '겨자 물방울', '모눈·도트·줄무늬', '#fffaf0', '#ecdcb6', '', dotTile(26, 2.4, '#e2b84f', .5)),
  P('stripe-candy', '사탕 줄무늬', '모눈·도트·줄무늬', '#fff7f9', '#f2cfd8', '', stripeTile(26, 11, '#fcdde5')),
  P('stripe-sky', '하늘 줄무늬', '모눈·도트·줄무늬', '#f6fbff', '#cde0ee', '#2c3a46', stripeTile(30, 13, '#e1eef8')),
  P('gingham', '깅엄 체크', '모눈·도트·줄무늬', '#fffafa', '#f0cdd2', '', checkTile(28, '#f7c9d0', .35)),

  P('blossom', '벚꽃', '꽃', '#fff3f6', '#f0ccd7', '', scatter(96, [[22, 24, 16, 10, flower('#f9c4d2', '#e9879f'), .9], [70, 66, 12, 40, flower('#fbd3de', '#ee9db1'), .85], [74, 20, 8, 0, petal('#f7b6c7'), .7], [26, 78, 7, 120, petal('#f9c4d2'), .7]])),
  P('daisy', '데이지', '꽃', '#f2f9f3', '#c8e1cd', '#2f4234', scatter(90, [[22, 22, 16, 0, flower('#ffffff', '#f2c94c', '#d9e8dc')], [66, 62, 13, 30, flower('#ffffff', '#f2c94c', '#d9e8dc')], [70, 18, 6, 0, `<circle r="9" fill="#cfe6d3"/>`]])),
  P('rose', '장미', '꽃', '#fdf4f2', '#efcfc9', '', scatter(100, [[28, 30, 18, 0, rose, .85], [76, 76, 14, -20, rose, .8], [80, 26, 7, 30, leaf('#9ccb86'), .6]])),
  P('lavender', '라벤더', '꽃', '#f8f5fc', '#ddd2ee', '#3a3350', scatter(84, [[20, 30, 22, -12, lavender, .75], [62, 64, 20, 14, lavender, .7]])),
  P('tulip', '튤립', '꽃', '#fff8f1', '#f1d8c2', '', scatter(92, [[24, 30, 18, -8, tulip('#f48a8a'), .8], [68, 68, 17, 10, tulip('#f7c35f'), .8], [70, 20, 14, 4, tulip('#c79be0'), .7]])),
  P('wildflower', '들꽃', '꽃', '#fbf8ee', '#e6dcc2', '', scatter(110, [[20, 22, 11, 0, flower('#f7b8c8', '#f2c94c'), .8], [60, 34, 9, 20, flower('#b9d4f5', '#ffffff'), .8], [92, 18, 8, 0, flower('#fbe08a', '#f29b38'), .8], [34, 74, 10, 40, flower('#d7c3f2', '#fff3b0'), .8], [82, 82, 11, 0, flower('#ffffff', '#f2c94c', '#e6dcc2'), .9], [58, 96, 9, 20, clover, .7]])),
  P('clover', '네잎클로버', '꽃', '#f3faef', '#cfe4c4', '#2f4234', scatter(80, [[20, 22, 14, 10, clover, .75], [60, 60, 12, -20, clover, .65]])),

  P('chick', '노랑 삐약이', '귀여운', '#fffbe4', '#f1e2a2', '', scatter(100, [[26, 30, 20, 0, chick, .6], [76, 78, 16, 0, `<g transform="scale(-1 1)">${chick}</g>`, .55], [78, 22, 5, 0, `<circle r="6" fill="#ffe680"/>`, .8], [24, 82, 4, 0, `<circle r="6" fill="#ffe680"/>`, .8]])),
  P('strawberry', '딸기', '귀여운', '#fff6f4', '#f3d2cc', '', scatter(90, [[24, 26, 16, -10, strawberry, .6], [68, 68, 14, 12, strawberry, .55], [72, 20, 5, 0, `<circle r="5" fill="#f7b3b3"/>`, .6]])),
  P('heart', '하트', '귀여운', '#fff4f6', '#f3cbd5', '', scatter(80, [[20, 22, 12, -12, heart('#f59fb4'), .75], [60, 58, 10, 10, heart('#f7b8c7'), .7], [62, 18, 6, 0, heart('#f59fb4'), .5]])),
  P('cloud', '구름', '귀여운', '#eef6fd', '#cde0f1', '#2c3a46', scatter(110, [[28, 30, 26, 0, cloud('#ffffff', '#cfe1f1')], [82, 78, 20, 0, cloud('#ffffff', '#cfe1f1')], [84, 24, 5, 0, star('#ffe9a0'), .8]])),
  P('paw', '발바닥', '귀여운', '#fbf7f2', '#e8dccd', '', scatter(84, [[22, 24, 13, -20, paw('#d9c2ae'), .6], [62, 62, 12, 15, paw('#e4b9b0'), .55]])),
  P('night', '밤하늘 별', '귀여운', '#2d3550', '#4a5677', '#ece9f6', scatter(90, [[20, 20, 9, 0, star('#ffe9a6'), .9], [64, 46, 6, 20, star('#fff4cf'), .8], [36, 70, 4, 0, `<circle r="5" fill="#fff4cf"/>`, .7], [80, 80, 3, 0, `<circle r="5" fill="#ffe9a6"/>`, .8], [74, 14, 3, 0, `<circle r="5" fill="#fff"/>`, .6]])),

  P('snow', '눈송이', '계절', '#f2f7fc', '#c9d8e6', '#2b3846', scatter(90, [[22, 24, 16, 0, snowflake('#a9c4de'), .8], [66, 64, 12, 20, snowflake('#bfd3e6'), .8], [70, 18, 4, 0, `<circle r="6" fill="#d6e4f1"/>`], [24, 74, 3, 0, `<circle r="6" fill="#d6e4f1"/>`]])),
  P('holly', '호랑가시', '계절', '#fbf6ea', '#dccfb5', '', scatter(100, [[28, 28, 20, -10, holly, .6], [76, 76, 16, 20, holly, .55]])),
  P('newyear', '새해 매화', '계절', '#fff8ee', '#ead2ae', '', scatter(96, [[24, 26, 15, 0, flower('#f7c3cc', '#d9a441'), .85], [70, 66, 12, 36, flower('#fbd8de', '#d9a441'), .8], [74, 22, 4, 0, `<circle r="6" fill="#d9a441"/>`, .6], [26, 76, 3, 0, `<circle r="6" fill="#c8323a"/>`, .5]]), `.letter.paper-newyear{box-shadow:inset 0 6px 0 #b8323a,inset 0 9px 0 #fff8ee,inset 0 11px 0 #c9a24a,var(--shadow)}`),
  P('lemon', '여름 레몬', '계절', '#fffdf0', '#efe2a6', '', scatter(90, [[24, 26, 16, 0, lemon, .8], [68, 66, 13, 30, lemon, .75], [70, 22, 8, 40, leaf('#a6cf8a'), .6]])),
  P('sea', '바다 조개', '계절', '#f1f8fa', '#c7e0e6', '#284048', scatter(92, [[24, 26, 15, -10, shell, .8], [70, 68, 12, 15, shell, .7], [72, 22, 6, 0, `<circle r="5" fill="none" stroke="#a9d3de" stroke-width="1.5"/>`, .8]])),
  P('maple', '단풍', '계절', '#fdf5ea', '#efd8bd', '', scatter(96, [[24, 28, 16, -15, maple('#e9874f'), .75], [70, 66, 14, 20, maple('#d9583e'), .7], [74, 20, 9, 40, leaf('#e8b04a'), .6]])),

  P('airmail', '항공 우편', '특별', '#f8f5ec', '#ddd3bf', '', null, `.letter.paper-airmail{border:12px solid transparent;border-image:repeating-linear-gradient(-45deg,#c8423b 0 10px,#f8f5ec 10px 18px,#2f5e9e 18px 28px,#f8f5ec 28px 36px) 12}`),
  P('vintage', '빛바랜 편지', '특별', '#efe2c6', '#d2bf98', '#3a2c1c', svg(160, 160, `<circle cx="120" cy="40" r="28" fill="none" stroke="#c9a877" stroke-width="3" opacity=".25"/><circle cx="40" cy="120" r="40" fill="#c9a877" opacity=".08"/>`)),
  P('kraft-stamp', '소인 크라프트', '특별', '#dcc8a4', '#bca37c', '#3a2a1a', svg(140, 140, `<g opacity=".22" fill="none" stroke="#6b5340" stroke-width="1.6"><circle cx="40" cy="40" r="18"/><circle cx="40" cy="40" r="13"/><path d="M62 34Q72 28 82 34T102 34M62 42Q72 36 82 42T102 42M62 50Q72 44 82 50T102 50"/></g>`)),
];

// 묶음별로 무늬를 연하게 (글씨가 잘 보이도록): 모눈·도트·줄무늬는 많이, 나머지는 살짝
const FADE = { '모눈·도트·줄무늬': .5, '꽃': .78, '귀여운': .78, '계절': .78, '특별': .9 };
for (const p of PAPER_DEFS) {
  const k = FADE[p.group];
  if (p.tile && k) p.tile = p.tile.replace(/(<svg[^>]*>)([\s\S]*)(<\/svg>)$/, `$1<g opacity="${k}">$2</g>$3`);
}

export const PAPERS = PAPER_DEFS.map(p => [p.id, p.name]);
export const paperDef = id => PAPER_DEFS.find(p => p.id === id) || PAPER_DEFS[0];
export const tileUrl = p => p.tile ? 'data:image/svg+xml,' + encodeURIComponent(p.tile) : '';
const tileSize = p => { const m = p.tile?.match(/width="(\d+)" height="(\d+)"/); return m ? [+m[1], +m[2]] : [0, 0]; };
export { tileSize };

export function paperCss() {
  return PAPER_DEFS.map(p => {
    const [w, h] = tileSize(p);
    const deco = p.tile ? `url("${tileUrl(p)}") 0 0 / ${w}px ${h}px repeat` : 'none';
    return `.paper-${p.id}{--p-bg:${p.bg};--p-line:${p.line};--p-ink:${p.ink};--p-deco:${deco}}${p.css}`;
  }).join('\n');
}

if (typeof document !== 'undefined' && !document.getElementById('paper-defs')) {
  const st = document.createElement('style'); st.id = 'paper-defs'; st.textContent = paperCss();
  document.head.append(st);
}
