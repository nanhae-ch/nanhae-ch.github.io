// 테마별 색과 자리. 숫자는 그림 폭·높이에 대한 비율이고, 상자는 [왼쪽, 위, 오른쪽, 아래]
const BASE={
  letter:{head:[.2,.11,.8,.355],text:[.12,.38,.88,.885]},
  scroll:{head:[.2,.15,.8,.35],text:[.2,.375,.8,.87]},
  postcard:{head:[.08,.24,.34,.76],text:[.38,.3,.92,.9]},
  storybook:{head:[.09,.12,.46,.5],left:[.09,.53,.46,.88],right:[.54,.13,.91,.88]},
  amulet:{r:.41,cy:.5}
};
const THEMES={
  cute:{name:'아기자기',ink:'#26365e',acc:'#f9bd4a',paper:'#fff9ee',night:'#174272',hole:.24,letter:{head:[.2,.14,.8,.37],text:[.13,.39,.87,.845]},postcard:{text:[.38,.3,.92,.84]},storybook:{head:[.12,.11,.45,.44],left:[.1,.47,.46,.765],right:[.55,.19,.89,.77]},amulet:{r:.4,fill:.44,cy:.475}},
  romance:{name:'로판 럭셔리',ink:'#3a2816',acc:'#dcb26a',paper:'#fdf6e6',night:'#120a12',hole:.105,full:1,scroll:{head:[.2,.17,.8,.36],text:[.2,.385,.8,.88]},amulet:{r:.44,fill:.45},postcard:{head:[.1,.24,.35,.76],text:[.39,.3,.89,.87]},storybook:{head:[.14,.13,.42,.44],left:[.115,.47,.45,.83],right:[.55,.16,.885,.83]}},
  longevity:{name:'십장생 금박',ink:'#4a3318',acc:'#dcb15c',paper:'#fdf5e8',night:'#241610',hole:.115,scroll:{head:[.12,.07,.88,.27],text:[.13,.295,.87,.92]},postcard:{head:[.06,.36,.33,.88],text:[.37,.27,.93,.79]},storybook:{right:[.54,.33,.91,.9]},amulet:{r:.47,cx:.494,cy:.4955,fill:.47,disc:1}},
  starpaper:{name:'별 종이',ink:'#38465a',acc:'#e2ca94',paper:'#f8efe0',night:'#25323f',hole:.095,scroll:{head:[.15,.12,.85,.31],text:[.14,.335,.86,.91]},postcard:{head:[.07,.32,.33,.86],text:[.37,.3,.93,.92]},storybook:{right:[.54,.12,.91,.82]},amulet:{r:.42,fill:.415}},
  minhwa:{name:'일월오봉 파스텔',ink:'#224b4c',acc:'#f39a7c',paper:'#fdeed6',night:'#153844',hole:.125,letter:{head:[.2,.12,.8,.35],text:[.13,.375,.87,.82]},scroll:{head:[.14,.15,.86,.34],text:[.13,.36,.87,.89]},postcard:{head:[.06,.22,.33,.76],text:[.37,.29,.93,.89]},storybook:{left:[.09,.5,.46,.82],right:[.54,.11,.91,.8]},amulet:{r:.36,fill:.46}},
  lineflower:{name:'겨울꽃 라인',ink:'#2c3f28',acc:'#dcb253',paper:'#fffaf0',night:'#132120',hole:.105,scroll:{head:[.14,.16,.86,.35],text:[.13,.375,.87,.9]},postcard:{head:[.14,.24,.38,.76],text:[.42,.29,.94,.92]},storybook:{left:[.09,.53,.46,.84],right:[.54,.13,.9,.64]},amulet:{r:.465,cx:.4915,cy:.5,fill:.458,disc:1}},
  emboss:{name:'화이트 엠보싱',ink:'#2b3752',acc:'#dfbd6b',paper:'#f8f6f3',night:'#142746',hole:.11,letter:{head:[.2,.12,.8,.35],text:[.14,.375,.86,.85]},scroll:{head:[.14,.13,.86,.32],text:[.13,.345,.87,.9]},amulet:{r:.4,fill:.393}},
  lucky:{name:'유럽 행운 엽서',ink:'#46301a',acc:'#dfae55',paper:'#fbe9c8',night:'#122a3a',hole:.095,letter:{head:[.2,.1,.8,.33],text:[.14,.355,.86,.87]},scroll:{head:[.15,.14,.85,.33],text:[.15,.355,.85,.9]},postcard:{head:[.08,.2,.35,.74],text:[.38,.31,.92,.88]},storybook:{head:[.1,.14,.45,.5],left:[.1,.53,.45,.84],right:[.55,.13,.9,.655]},amulet:{r:.41,fill:.47}},
  ink:{name:'동양풍 먹그림',ink:'#1e3466',acc:'#f0a58c',paper:'#fbf0dc',night:'#0a2551',hole:.16,scroll:{head:[.14,.13,.86,.32],text:[.13,.345,.87,.9]},postcard:{head:[.06,.22,.33,.76],text:[.37,.27,.94,.93]},storybook:{right:[.54,.13,.91,.78]},amulet:{r:.385,cy:.49,fill:.43}}
};
const spot=(t,f)=>({...BASE[f],...(THEMES[t][f]||{})});
const FRAMES={omikuji:'오미쿠지',letter:'편지지',scroll:'두루마리',postcard:'엽서',storybook:'그림책'};
const AFRAMES={amulet:'둥근 부적 틀',plain:'그림 카드'};
