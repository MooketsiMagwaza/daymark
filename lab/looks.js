// Six complete looks. Each says how it draws the same nine parts, and how it lays them out on one screen.
const mark = (size = 28) => `<img src="../public/assets/mark.svg" alt="" width="${size}" height="${size}">`;
const head = (title, end = '') => `<header class="ph"><h3>${title}</h3>${end}</header>`;
const more = label => act('go', I('upRight', 16), { v: 'calendar', c: 'round', label });
const kindOf = t => TYPES[t.type][0];
const nextStep = t => t.steps?.findIndex(([, done]) => !done) ?? -1;
const doStep = (t, inner, c) => { const index = nextStep(t); return index < 0 ? tick(t, inner, c) : act('step', inner, { v: `${t.id}|${index}`, c, label: `Tick off: ${t.steps[index][0]}` }); };
const stepName = t => { const index = nextStep(t); return index < 0 ? 'Finish it' : t.steps[index][0]; };
const doneOf = t => t.steps ? t.steps.filter(([, done]) => done).length / t.steps.length : t.done ? 1 : 0;
const columns = (F, max = Math.max(...F.byDay)) => F.byDay.map((hours, day) => `<li ${day === TODAY ? 'data-today' : ''} style="--h:${hours / max}"><i></i><small>${DAYS[day][0]}</small></li>`).join('');
const shareBar = F => F.mix.filter(m => m.sum).map(m => `<li class="t-${m.type}" style="--w:${m.sum}"><small>${m.sum} h</small><i></i><span>${m.label}</span></li>`).join('');
const art = seed => { const n = [...seed].reduce((sum, c) => sum + c.charCodeAt(0), 0); return `<svg class="art" viewBox="0 0 200 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="90" class="a0"/><circle cx="${60 + n % 60}" cy="${52 + n % 14}" r="40" class="a1"/><rect x="${20 + n % 20}" y="-20" width="46" height="46" transform="rotate(${15 + n % 30} 40 0)" class="a2"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${118 + i * 9}" y="${(n * (i + 3)) % 40}" width="${2 + (n + i) % 4}" height="90" class="a2"/>`).join('')}</svg>`; };
const petals = () => `<svg class="petals" viewBox="0 0 220 200" aria-hidden="true"><defs>${[['p1', '#f7e3f3', '#b9a3ea'], ['p2', '#e6d8fb', '#8f79d6'], ['p3', '#fbe9f1', '#d3a6dc']].map(([id, a, b]) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs>${[0, 40, 80, 120, 160, 200, 240, 280, 320].map((turn, i) => `<path fill="url(#p${i % 3 + 1})" opacity=".94" transform="rotate(${turn} 120 100)" d="M120 100C88 74 92 10 132 -6C168 22 160 78 120 100Z"/>`).join('')}${[20, 80, 140, 200, 260, 320].map((turn, i) => `<path fill="url(#p${(i + 1) % 3 + 1})" transform="rotate(${turn} 120 100)" d="M120 100C104 86 106 54 128 46C146 60 142 90 120 100Z"/>`).join('')}</svg>`;

/* ---------- 1. Frame ---------- */
addLook('frame', {
  name: 'Frame', from: 'From your Nixtio image: a black frame, a pale canvas, pastel cards, and tools in a black tab.', note: 'The day is a board you read at a glance.',
  screens: {
    today: ['Today', 'home', (P, F) => `<div class="stage"><header class="hello"><h1>My day</h1><ul class="figs"><li class="t-review"><b>${F.all}</b>Planned</li><li class="t-focus"><b>${F.done}</b>Done</li><li><b>${F.open.length}</b>Ahead</li></ul></header>${P('next')}</div><aside>${P('coming')}</aside>`],
    calendar: ['Calendar', 'calendar', P => P('calendar')],
    canvas: ['Canvas', 'board', P => P('canvas')],
    page: ['Pages', 'doc', P => `<div class="shelf">${head('Pages')}${pageList('plist')}</div>${P('page')}`],
    graph: ['Graph', 'map', P => P('graph')],
    people: ['People', 'people', P => `${P('people')}${P('numbers')}`],
  },
  over: Object.fromEntries(['today', 'canvas'].map(key => [key, () => `<div class="tools">${[['task', 'task'], ['call', 'video'], ['review', 'doc'], ['design', 'link'], ['focus', 'chat']].map(([t, g]) => act('add', I(g), { c: `t-${t}`, label: 'Add something' })).join('')}</div>`])),
  parts: {
    menu: () => `<span class="brand">${mark()}daymark</span>${menu('frame', 'nav')}<span class="me">${faces('js', 34)}${face('a', 38)}<span><b>Alex Morgan</b><small>3 people here</small></span></span>`,
    next: F => `<div class="flow"><article class="big t-${F.next.type}"><small>${kindOf(F.next)}</small><h2>${esc(F.next.title)}</h2><p>${esc(F.next.note)}</p>${doStep(F.next, `<span>${I('play', 26)}</span>`, 'go')}<p class="stepn"><small>Next step</small><b>${esc(stepName(F.next))}</b></p><footer><span class="pill">${I('clock', 16)}${span(F.next)}</span>${faces(F.next.who, 38)}</footer></article>
      ${F.rest.slice(0, 2).map(t => `<article class="plan t-${t.type}"><i class="badge">${I(TYPES[t.type][1])}</i><h3>${esc(t.title)}</h3><p>${esc(t.note)}</p><footer><span class="pill">${I('clock', 16)}${DAYS[t.day][0]} ${clock(t.at)}</span>${faces(t.who, 28)}${tick(t, '', 'tick dark')}</footer></article>`).join('')}<i class="join a"></i><i class="join b"></i></div>`,
    calendar: () => `${head('December', filters('chips'))}${week(t => `<b>${esc(t.title)}</b><small>${span(t)}</small>${t.long > 1 ? faces(t.who, 22) : ''}`, { head: ([name, date]) => `<small>${name}</small><b>${date}</b>` })}`,
    canvas: () => board(n => `<small>${I(n.glyph, 14)}${n.label}</small><b>${esc(n.text)}</b>${n.who ? faces(n.who, 20) : ''}`, { lines: 'elbow' }),
    page: () => `<small class="crumb">${I('doc', 16)}Sketchbook zine</small><h2>${esc(pageTitle())}</h2>${pageBody()}${backlinks()}`,
    graph: () => `${head('How it connects')}${graph()}`,
    coming: F => `${head('After that', more('Open the calendar'))}${F.rest.slice(2, 6).map((t, index) => `<article class="slip t-${t.type}"><header>${I(TYPES[t.type][1], 18)}<b>${kindOf(t)}</b><time>${DAYS[t.day][0]} ${DAYS[t.day][1]}</time></header><p>${esc(t.title)}. ${esc(t.note)}</p>${index ? '' : `<span class="start">${I('clock', 16)}Starts at ${clock(t.at)}</span>`}</article>`).join('')}${act('add', `${I('plus', 16)}Drop something here`, { c: 'slot' })}`,
    people: () => `${head('People')}<ul class="crew">${Object.entries(PEOPLE).map(([key, [name]]) => { const t = S.tasks.filter(x => !x.done && x.who.includes(key)).sort(inOrder)[0]; return `<li>${face(key, 64)}<b>${name}</b><small>${t ? esc(t.title) : 'Free'}</small></li>`; }).join('')}</ul>`,
    numbers: F => `${head(`${F.hours} hours`)}<ul class="shares">${shareBar(F)}</ul>`,
  },
});

/* ---------- 2. Bento ---------- */
addLook('bento', {
  name: 'Bento', from: 'From your content platform image: a black rail, soft grey, lavender, and boxes of different sizes.', note: 'The calmest one.',
  screens: {
    today: ['Today', 'home', P => `<div class="tiles">${P('next')}${P('people')}${P('numbers')}</div>${P('coming')}`],
    calendar: ['Calendar', 'calendar', P => P('calendar')],
    canvas: ['Canvas', 'board', P => P('canvas')],
    page: ['Pages', 'doc', P => `<div class="shelf">${head('Pages')}${pageList('plist')}</div>${P('page')}`],
    graph: ['Graph', 'map', P => P('graph')],
  },
  parts: {
    menu: () => `<span class="brand">${mark(32)}</span>${menu('bento', 'nav', { words: false })}${act('reset', I('refresh'), { c: 'last', label: 'Reset' })}`,
    next: F => `<div><small>Now, until ${clock(F.next.at + F.next.long)}</small><h2>${esc(F.next.title)}</h2><p>${esc(F.next.note)}</p>${doStep(F.next, `${I('check', 18)}${esc(stepName(F.next))}`, 'cta')}</div>${petals()}`,
    calendar: () => `${head('This week', filters('chips'))}${week(t => `<b>${esc(t.title)}</b><small>${clock(t.at)}</small>`, { head: ([name, date]) => `${name}<b>${date}</b>` })}`,
    canvas: () => `${head('Canvas', `<span class="live">${faces('js', 24)}Jun and Sofia are here</span>`)}${board(n => `<i>${I(n.glyph, 16)}</i><b>${esc(n.text)}</b><small>${n.label}</small>`)}`,
    page: () => `<div class="ribbon">${petals()}</div><div><h2>${esc(pageTitle())}</h2>${pageBody()}${backlinks()}</div>`,
    graph: () => `${head('Links', '<span class="big">18</span>')}${graph()}`,
    coming: F => `<header class="month"><h2>December</h2>${act('add', I('plus', 16), { c: 'round', label: 'New task' })}</header>
      <ol class="strip">${DAYS.map(([name, date], day) => `<li ${day === TODAY ? 'data-today' : ''}><small>${name}</small><b>${date}</b></li>`).join('')}</ol>${head('Coming up')}<ul class="notes">${F.rest.slice(0, 5).map(t => `<li>${face(t.who[0], 34)}<span><b>${esc(t.title)}</b><small>${DAYS[t.day][0]} ${span(t)}</small></span>${tick(t, `${I('check', 14)}Done`, 'mini')}</li>`).join('')}</ul>`,
    people: () => `${head('People', act('add', I('plus', 16), { c: 'round', label: 'Add' }))}<ul class="crew">${Object.entries(PEOPLE).map(([key, [name]]) => `<li>${face(key, 62)}<b>${name}</b></li>`).join('')}</ul>`,
    numbers: F => `<div class="box">${head('Planned', more('Open the calendar'))}<strong>${F.hours} h</strong><ul class="shares">${shareBar(F)}</ul></div><div class="box">${head('Each day')}<ul class="cols">${columns(F)}</ul></div>`,
  },
});

/* ---------- 3. Planner ---------- */
const eventInside = t => ({
  call: `<span class="row">${faces(t.who, 28)}<i class="badge">${I('video', 16)}</i></span><b>${esc(t.title)}</b><small>${span(t)}</small>`,
  design: `${art(t.id)}<b>${esc(t.title)}</b><small>${span(t)}</small>`,
  focus: `<b>${esc(t.title)}</b><small>${span(t)}</small><i class="hatch" style="--v:${doneOf(t)}"></i>${faces(t.who, 24)}`,
  task: `<b>${esc(t.title)}</b><small>${span(t)}</small>${steps(t)}`,
  review: `<b>${esc(t.title)}</b><small>${span(t)}</small><span class="file">${I('file', 14)}${t.file}</span>`,
})[t.type];
addLook('planner', {
  name: 'Planner', from: 'From your first calendar image: a white sheet in a black frame, loud cards, and a yellow rail.', note: 'It opens on the calendar, with what is next beside it.',
  screens: {
    calendar: ['Calendar', 'calendar', P => `${P('calendar')}<div class="mid">${P('next')}${P('coming')}</div>`],
    canvas: ['Canvas', 'board', P => P('canvas')],
    page: ['Pages', 'doc', P => `<div class="shelf">${head('Pages')}${pageList('plist')}</div>${P('page')}`],
    graph: ['Graph', 'map', P => P('graph')],
    numbers: ['People and hours', 'activity', P => `${P('numbers')}${P('people')}`],
  },
  parts: {
    menu: () => `${face('a', 44)}${act('add', I('plus'), { c: 'plus', label: 'New task' })}${menu('planner', 'nav', { words: false })}<span class="brand">${mark(30)}</span>`,
    next: F => `<header><h2>Now <span>(${F.today.filter(t => !t.done).length} today)</span></h2></header><article class="t-${F.next.type}"><small>${I('clock', 14)}${span(F.next)}</small><h3>${esc(F.next.title)}</h3><p>${esc(F.next.note)}</p><span class="inset">${I('right', 14)}${esc(stepName(F.next))}</span><footer>${faces(F.next.who, 30)}<i class="hatch" style="--v:${doneOf(F.next)}"></i>${doStep(F.next, 'Tick it off', 'line')}</footer></article>`,
    calendar: () => `<header><h2>December, <span>2026</span></h2><div class="modes" role="group" aria-label="Show as">${['Cards', 'Blocks', 'Table'].map(name => act('mode', name, { v: name, on: S.mode === name })).join('')}</div><span class="share">${faces('ajsn', 28)}</span></header>${S.mode === 'Table' ? `<ul class="table">${[...S.tasks].sort(inOrder).map(t => `<li class="t-${t.type}" ${t.done ? 'data-done' : ''}>${tick(t)}<b>${esc(t.title)}</b><span>${DAYS[t.day][0]} ${span(t)}</span><em>${kindOf(t)}</em>${faces(t.who, 26)}</li>`).join('')}</ul>` : week(S.mode === 'Cards' ? eventInside : t => `<b>${esc(t.title)}</b><small>${span(t)}</small>`, { head: ([name, date]) => `<b>${date}</b><small>/ ${name}</small>` })}<div class="dock">${I('settings', 16)}<span>View</span>${filters('chips')}</div>`,
    canvas: () => `${head('Canvas')}${board(n => `<small>${n.label}</small><b>${esc(n.text)}</b>`, { lines: 'curve' })}`,
    page: () => `<small class="crumb">Sketchbook zine</small><h2>${esc(pageTitle())}</h2>${pageBody()}`,
    graph: () => `${head('Graph')}${graph()}`,
    coming: F => F.rest.slice(0, 5).map(t => `<article class="t-${t.type}"><small>${I('clock', 14)}${DAYS[t.day][0]} ${span(t)}</small>${tick(t, I('upRight', 16), 'arrow')}<h3>${esc(t.title)}</h3><footer>${faces(t.who, 26)}<span>${t.file ? t.file : esc(t.note)}</span></footer></article>`).join(''),
    people: () => `${head('Who is on what')}<ul class="bars">${Object.entries(PEOPLE).map(([key, [name]], index) => { const own = S.tasks.filter(t => t.who.includes(key)); return `<li class="t-${['call', 'review', 'task', 'focus'][index]}">${face(key, 34)}<b>${name}</b><i class="hatch" style="--v:${own.filter(t => t.done).length / own.length}"></i><small>${own.length} tasks</small></li>`; }).join('')}</ul>`,
    numbers: F => `<div class="box">${head('Done')}<svg class="gauge" viewBox="0 0 200 108" role="img" aria-label="${F.percent}% done">${Array.from({ length: 41 }, (_, i) => `<line x1="8" y1="100" x2="28" y2="100" transform="rotate(${i * 4.5} 100 100)" ${i * 2.5 <= F.percent ? 'data-on' : ''}/>`).join('')}<text x="100" y="98" text-anchor="middle">${F.percent}%</text></svg></div>
      <div class="box">${head('Kinds of work')}<div class="bubbles">${F.mix.filter(m => m.sum).map(m => `<i class="t-${m.type}" style="--r:${Math.sqrt(m.sum / F.hours)}">${Math.round(m.sum * 100 / F.hours)}%</i>`).join('')}</div></div><div class="box">${head('Hours')}<ul class="cols">${columns(F)}</ul></div>`,
  },
});

/* ---------- 4. Sky ---------- */
addLook('sky', {
  name: 'Sky', from: 'From your first dashboard image: hills, open sky, white cards, and a tall serif.', note: 'The warmest one, with the most air.',
  screens: {
    today: ['Today', 'home', (P, F) => `<header class="hello">${face('a', 48)}<h1>Hi, Alex!</h1><p>${F.today.filter(t => !t.done).length} things today</p>${faces('jsn', 34)}</header><div class="three"><div>${P('numbers')}</div><div>${P('next')}</div><div>${P('people')}</div></div>`],
    calendar: ['Calendar', 'calendar', P => P('calendar')],
    canvas: ['Canvas', 'board', P => P('canvas')],
    page: ['Pages', 'doc', P => `${P('coming')}${P('page')}`],
    graph: ['Graph', 'map', P => P('graph')],
  },
  parts: {
    menu: () => `<span class="brand">${mark(26)}daymark</span>${menu('sky', 'nav', { icons: false })}<span class="switch" role="group" aria-label="Whose work">${act('mine', 'Mine', { v: '1', on: S.mine })}${act('mine', 'Everyone', { on: !S.mine })}</span>${act('add', I('plus', 18), { c: 'bell', label: 'New task' })}`,
    next: F => [F.next, ...F.rest.slice(0, 2)].map((t, index) => `<article ${index ? '' : 'data-now'}><header>${I(TYPES[t.type][1], 20)}<h2>${esc(t.title)}</h2><em class="t-${t.type}">${kindOf(t)}</em></header><dl><div><dt>When</dt><dd>${DAYS[t.day][0]}, ${clock(t.at)}</dd></div><div><dt>For</dt><dd>${t.long} h</dd></div><div><dt>Next</dt><dd>${esc(stepName(t))}</dd></div></dl><footer>${faces(t.who, 28)}${doStep(t, index ? 'Done' : `${I('check', 16)}Tick it off`, index ? 'ghost' : 'dark')}</footer></article>`).join(''),
    calendar: () => `<header class="ph"><h3>The week</h3>${filters('chips')}</header>${week(t => `<em></em><b>${esc(t.title)}</b><small>${span(t)}</small>${t.long > 1.4 ? faces(t.who, 22) : ''}`, { head: ([name, date]) => `${name} <b>${date}</b>` })}`,
    canvas: () => board(n => `<b>${esc(n.text)}</b><small>${n.label}</small>`, { extra: '<h3 class="floating">On the table</h3>' }),
    page: () => `<h2>${esc(pageTitle())}</h2>${pageBody()}${backlinks()}`,
    graph: () => `${head('Everything, connected')}${graph()}`,
    coming: () => `${head('Pages', act('add', `${I('plus', 16)}New`, { c: 'plain' }))}${pageList('quick')}`,
    people: () => `<ul class="crew">${NEWS.map(([who, text, more, when]) => `<li>${face(who, 34)}<span><b>${text}</b><small>${more} · ${when}</small></span></li>`).join('')}</ul><div class="voice"><em>Sofia, just now</em><h2>“The loud one.”</h2><p>On ${link('Two cover ideas')}</p></div>`,
    numbers: F => `<strong>${F.percent}%</strong><small>of this week is done</small><div class="activity"><h3>Hours</h3><dl>${F.mix.slice(0, 3).map(m => `<div><dt>${m.label}</dt><dd>${m.sum}h</dd></div>`).join('')}</dl></div>`,
  },
});

/* ---------- 5. Studio ---------- */
const label = (name, size = '') => `<span class="tag">${name}${size ? `<i>${size}</i>` : ''}</span>`;
addLook('studio', {
  name: 'Studio', from: 'From Figma: floating bars and frames on a dotted surface.', note: 'It opens on the plan, and you see who is where.',
  screens: {
    calendar: ['Plan', 'calendar', P => `${P('calendar')}<div class="mid">${P('next')}${P('coming')}</div>`],
    canvas: ['Canvas', 'board', P => P('canvas')],
    page: ['Pages', 'doc', P => `<div class="shelf">${label('Pages')}${pageList('plist')}</div>${P('page')}`],
    graph: ['Graph', 'map', P => P('graph')],
    people: ['People', 'people', P => `${P('people')}${P('numbers')}`],
  },
  over: { canvas: () => `<div class="tools">${['cursor', 'text', 'calendar', 'doc', 'link', 'chat'].map((g, i) => act('add', I(g), { c: i ? '' : 'on', label: 'Add something' })).join('')}</div>` },
  parts: {
    menu: () => `<span class="brand">${mark(26)}<b>Sketchbook zine</b><small>/ December</small></span>${menu('studio', 'nav')}<span class="me">${faces('jsna', 30)}${act('share', 'Share', { c: 'cta' })}<small>100%</small></span>`,
    next: F => `${label('Now', '320 × 240')}<i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i><h2>${esc(F.next.title)}</h2><p>${esc(F.next.note)}</p>${steps(F.next)}<footer>${faces(F.next.who, 28)}<small>${span(F.next)}</small>${tick(F.next, 'Finish', 'cta')}</footer>`,
    calendar: () => `${label('Calendar', 'Week 53')}${week(t => `<b>${esc(t.title)}</b><small>${span(t)}</small>`, { head: ([name, date]) => `<b>${name}</b> ${date}` })}`,
    canvas: () => `${label('Cover, thinking')}${board(n => `<b>${esc(n.text)}</b><small>${n.label}</small>${n.who ? faces(n.who, 20) : ''}`, { lines: 'curve' })}`,
    page: () => `${label('Page')}<h2>${esc(pageTitle())}</h2>${pageBody()}`,
    graph: () => `${label('Graph')}${graph()}`,
    coming: F => `${label('Up next')}<ol>${F.rest.slice(0, 6).map(t => `<li class="t-${t.type}">${tick(t)}<b>${esc(t.title)}</b><small>${DAYS[t.day][0]} ${clock(t.at)}</small></li>`).join('')}</ol>`,
    people: () => `${label('Here now')}<ul>${[['j', '#f24822', 'on the cover'], ['s', '#9747ff', 'in the calendar'], ['n', '#0fa958', 'reading a page']].map(([key, colour, where]) => `<li style="--c:${colour}">${face(key, 36)}<span><b>${PEOPLE[key][0]}</b><small>${where}</small></span></li>`).join('')}</ul>`,
    numbers: F => `${label('Hours')}<ul class="rule">${shareBar(F)}</ul><p><b>${F.done}</b> of ${F.all} done</p>`,
  },
});

/* ---------- 6. Vault ---------- */
addLook('vault', {
  name: 'Vault', from: 'From Obsidian and Notion: dark panes, with writing in the middle.', note: 'It opens on the page you are writing, with your day beside it.',
  screens: {
    page: ['Write', 'doc', P => `<div class="tree">${pageList('files')}${P('people')}${P('numbers')}</div><div class="centre">${P('page')}</div><div class="side">${P('next')}${P('coming')}</div>`],
    calendar: ['Calendar', 'calendar', P => P('calendar')],
    canvas: ['Canvas', 'board', P => P('canvas')],
    graph: ['Graph', 'map', P => P('graph')],
  },
  parts: {
    menu: () => `<span class="brand">${mark(24)}daymark</span>${menu('vault', 'nav')}${act('add', `${I('plus', 16)}New`, { c: 'jump' })}${faces('ajsn', 28)}`,
    next: F => `<small>Now</small><h2>${esc(F.next.title)}</h2><div class="line"><i style="--v:${(NOW - F.next.at) / F.next.long}"></i></div><footer><span>${span(F.next)}</span>${doStep(F.next, `${I('check', 16)}${esc(stepName(F.next))}`, 'cta')}</footer>`,
    calendar: () => `${head('Week 53', filters('chips'))}${week(t => `<b>${esc(t.title)}</b><small>${span(t)}</small>`, { head: ([name, date]) => `${name} <b>${date}</b>` })}`,
    canvas: () => `${head('cover.canvas')}${board(n => `<small>${I(n.glyph, 14)}${n.label}</small><b>${esc(n.text)}</b>`, { lines: 'straight' })}`,
    page: () => `<h1>${esc(pageTitle())}</h1><p class="props"><span>#print</span><span>#writing</span><span>${I('calendar', 14)}Due Fri 1</span></p>${pageBody()}${backlinks()}`,
    graph: () => graph(),
    coming: F => `<ol>${[...new Set(F.rest.map(t => t.day))].slice(0, 3).map(day => `<li><h4>${DAYS[day][0]} ${DAYS[day][1]}</h4>${F.rest.filter(t => t.day === day).map(t => `<p class="t-${t.type}">${tick(t)}<b>${esc(t.title)}</b><small>${clock(t.at)}</small></p>`).join('')}</li>`).join('')}</ol>`,
    people: () => `<h4>Here now</h4><ul>${['j', 's', 'n'].map((key, i) => `<li>${face(key, 26)}<b>${PEOPLE[key][0]}</b><small>${['canvas', 'week', 'page'][i]}</small></li>`).join('')}</ul>`,
    numbers: F => `<h4>This week</h4><ul class="cols">${columns(F)}</ul>`,
  },
});
