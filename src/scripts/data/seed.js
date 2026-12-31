// The sample workspace. Every date is an offset from today, so the demo is always current.
import { addDays, newId, today } from '../core.js';
import { sampleFiles } from './sample-files.js';
import { repair } from './workspace.js';

// Never later than now: early in the morning, today's entries would otherwise sit above what a person writes.
const at = (days, time) => new Date(Math.min(Date.now(), new Date(`${addDays(today, days)}T${time}:00`))).toISOString();
const task = (id, project, title, type, day, time, duration, extra = {}) => ({ id, project, title, type, date: day === null ? '' : addDays(today, day), time, duration, status: 'open', ...extra, ...(extra.status === 'done' ? { doneOn: addDays(today, extra.finished ?? day) } : {}) });
const step = (label, done = false) => ({ label, done });
const file = (id, project, parent, name, kind, extra = {}) => ({ id, project, parent, name, kind, ...extra });
// A document from public/samples, with its true size.
const real = (id, parent, path, days, time, tags = [], extra = {}) => file(id, path.split('/')[0], parent, path.split('/').at(-1), 'file', { store: `sample/${path}`, size: sampleFiles[path].size, modified: at(days, time), tags, ...extra });

export const sampleName = 'Alex Morgan';
// Ink for the sample canvases, drawn by a formula.
const line = (x1, y1, x2, y2) => [x1, y1, .5, x2, y2, .5];
const wave = (x, y, w, h) => Array.from({ length: 15 }, (_, index) => [Math.round(x + w * index / 14), Math.round(y - Math.sin(index / 14 * Math.PI * 2) * h), .5]).flat();

const samplePeople = [
    { id: 'p-alex', name: 'Alex Morgan', tone: 'yellow' },
    { id: 'p-jun', name: 'Jun Lee', tone: 'sky' },
    { id: 'p-sofia', name: 'Sofia Karam', tone: 'peach' },
    { id: 'p-nico', name: 'Nico Vance', tone: 'mint' },
  ];

export const createSample = () => repair({
  settings: { name: sampleName },
  people: samplePeople,
  projects: [
    { id: 'portfolio', name: 'Portfolio site', key: 'PS', tone: 'yellow', art: 'launch', target: addDays(today, 18), summary: 'A small site for recent work, with three case studies written properly.' },
    { id: 'zine', name: 'Sketchbook zine', key: 'SZ', tone: 'peach', art: 'design', target: addDays(today, 32), summary: 'Twenty-four printed pages from this year’s sketchbooks.' },
    { id: 'timer', name: 'Darkroom timer', key: 'DT', tone: 'mint', art: 'ops', target: addDays(today, 9), summary: 'Rebuild an old enlarger timer with new electronics in the original case.' },
  ],
  tasks: [
    task('wire', 'portfolio', 'Settle the homepage layout', 'design', 0, '09:30', 120, { priority: 'high', description: 'Pick one of the three wireframes and write down why.', checklist: [step('Look at them on a phone', true), step('Ask one friend', true), step('Choose')], links: ['f-wireframes', 'f-spec', 'n-brief'], tags: ['layout'], people: ['p-alex', 'p-sofia'] }),
    task('case', 'portfolio', 'Write the first case study', 'focus', 0, '14:00', 150, { stage: 'progress', description: 'Start with the problem, then show the decision that mattered.', checklist: [step('Collect the images', true), step('Write a rough draft'), step('Cut it by a third')], links: ['n-case', 'f-visitors'], tags: ['writing'], people: ['p-alex'] }),
    task('solder', 'timer', 'Solder the display board', 'task', 0, '19:00', 75, { description: 'Fine tip, 330 degrees. Test each digit before moving on.', checklist: [step('Check the pin order'), step('Test all four digits')], links: ['f-schematic'], tags: ['electronics'], people: ['p-nico'] }),
    task('parts', 'timer', 'Order the missing resistors', 'task', 0, '08:30', 15, { status: 'done', description: 'Two 330 ohm and a spare 10k.', links: ['f-parts'], tags: ['electronics'], people: ['p-nico'] }),
    task('scan', 'zine', 'Scan the spring sketchbook', 'task', 1, '10:30', 120, { description: '600 dpi, one file per spread.', checklist: [step('Clean the scanner glass', true), step('Scan 14 spreads'), step('Name the files')], links: ['f-scans'], tags: ['print'], people: ['p-jun'] }),
    task('print', 'zine', 'Call with the print shop', 'meeting', 2, '11:00', 60, { url: 'https://example.com/call', description: 'Ask about paper weight, minimum run, and a proof.', links: ['n-print', 'f-quote'], tags: ['print'], people: ['p-alex', 'p-jun'] }),
    task('deploy', 'portfolio', 'Put a test version online', 'task', 3, '16:00', 60, { description: 'A private address is enough for now.', tags: ['web'], people: ['p-nico'] }),
    task('case-fit', 'timer', 'Fit the board into the case', 'task', 4, '18:30', 90, { description: 'The original screws are in the small tin.', links: ['f-case', 'f-sheet'], tags: ['electronics'], people: ['p-nico', 'p-alex'] }),
    task('cover', 'zine', 'Draw two cover ideas', 'design', null, '09:00', 120, { description: 'One quiet, one loud.', tags: ['layout'], people: ['p-sofia'] }),
    task('backup', 'zine', 'Back up the scans', 'task', 5, '17:00', 30, { repeat: 'weekly', description: 'Two copies: the external drive and the shelf drive.', tags: ['print'], people: ['p-jun'] }),
    task('about', 'portfolio', 'Rewrite the about page', 'focus', null, '09:00', 60, { tags: ['writing'] }),
    task('photos', 'portfolio', 'Photograph the printed work', 'task', -1, '15:00', 90, { status: 'done', tags: ['web'], people: ['p-jun'] }),
    task('firmware', 'timer', 'Get the countdown working', 'focus', -2, '18:00', 120, { status: 'done', links: ['f-firmware', 'f-ino'], tags: ['electronics'], people: ['p-nico'] }),
    task('order', 'zine', 'Choose the page order', 'design', -3, '10:00', 60, { status: 'done', tags: ['layout'], people: ['p-sofia'] }),
    task('proof', 'zine', 'Check the paper samples', 'review', 1, '15:00', 90, { priority: 'high', description: 'Hold each one next to the scans, in daylight.', checklist: [step('Uncoated 120 g', true), step('Uncoated 150 g', true), step('Recycled 135 g')], links: ['f-spread', 'f-paper'], tags: ['print'], people: ['p-sofia', 'p-jun'] }),
    task('feedback', 'portfolio', 'Show the draft to Sam', 'review', 1, '18:00', 45, { url: 'https://example.com/call', description: 'Two questions only: what do I make, and what would you click?', tags: ['writing'], people: ['p-alex', 'p-sofia'] }),
    task('second', 'portfolio', 'Outline the second case study', 'focus', 2, '14:00', 120, { description: 'The timetable posters. Start from the photo, not the brief.', checklist: [step('Pick five images'), step('One line per section')], links: ['d-images'], tags: ['writing'], people: ['p-alex'] }),
    task('contrast', 'portfolio', 'Test the colors in sunlight', 'design', 3, '10:00', 60, { description: 'On the phone, outside, at half brightness.', links: ['f-type'], tags: ['layout'], people: ['p-sofia'] }),
    task('drift', 'timer', 'Measure the drift overnight', 'review', 3, '19:30', 90, { description: 'Compare it with the phone at the start and the end.', links: ['f-firmware', 'f-drift'], tags: ['electronics'], people: ['p-nico'] }),
    task('bind', 'zine', 'Fold and staple a dummy', 'task', 4, '10:00', 120, { description: 'Cheap paper first. Look for text lost in the fold.', checklist: [step('Print 6 sheets'), step('Fold'), step('Trim')], links: ['f-layout', 'f-pages'], tags: ['print'], people: ['p-jun', 'p-sofia'] }),
    task('images', 'portfolio', 'Resize the case study images', 'review', -1, '10:00', 90, { status: 'done', description: 'No picture over 300 KB.', checklist: [step('Export', true), step('Compress', true)], links: ['d-images'], tags: ['web'], people: ['p-alex'] }),
    task('knob', 'timer', 'Clean the old dial', 'task', -2, '11:00', 60, { status: 'done', description: 'Warm water and a soft brush.', tags: ['electronics'], people: ['p-nico'] }),
    task('grid', 'zine', 'Set up the page grid', 'design', -2, '14:00', 120, { status: 'done', description: 'Six columns, wide outer margin.', checklist: [step('Margins', true), step('Page numbers', true)], links: ['f-layout'], tags: ['layout'], people: ['p-sofia'] }),
    task('plan', 'timer', 'Plan the wiring', 'design', -4, '16:00', 90, { status: 'done', links: ['f-schematic'], tags: ['electronics'], people: ['p-nico'] }),
    task('interview', 'portfolio', 'Ask the museum for numbers', 'meeting', -4, '11:00', 45, { status: 'done', description: 'How many visitors used the map.', tags: ['writing'], people: ['p-alex'] }),
    task('domain', 'portfolio', 'Renew the domain', 'task', -5, '09:00', 15, { status: 'done', finished: -5, tags: ['web'] }),
  ],
  notes: [
    { id: 'n-brief', project: 'portfolio', title: 'What this site is for', icon: '🎯', cover: 'peach', edited: at(0, '08:40'), tags: ['writing'], blocks: [
      { type: 'heading', text: 'One sentence' }, { type: 'text', text: 'Someone should know in ten seconds what I make and how to ask me for it.' },
      { type: 'callout', tone: 'yellow', text: 'If a page does not help with that sentence, it goes.' },
      { type: 'heading', text: 'Before it goes live' }, { type: 'check', text: 'Three finished case studies, starting with [[Case study draft]]', done: false }, { type: 'check', text: 'An email address that works', done: true }, { type: 'check', text: 'A page that loads on a slow phone', done: false },
      { type: 'heading', text: 'The first look' }, { type: 'embed', ref: 'design:c-home', text: '' },
      { type: 'toggle', text: 'Why not a gallery?', closed: true }, { type: 'text', indent: 1, text: 'A wall of pictures says what I made. It does not say why anyone needed it.' }] },
    { id: 'n-case', project: 'portfolio', title: 'Case study draft', icon: '🗺️', edited: at(-1, '16:10'), tags: ['writing'], blocks: [{ type: 'heading', text: 'The problem' }, { type: 'text', text: 'The museum’s map had forty symbols. Visitors used three of them.' }, { type: 'quote', text: 'I just followed the people in front of me.' }, { type: 'heading', text: 'What changed' }, { type: 'number', text: 'Count which symbols anyone looked for' }, { type: 'number', text: 'Draw those three, large' }, { type: 'number', text: 'Put the rest on the back' }, { type: 'check', text: 'Find the photo of the first prototype', done: false }] },
    { id: 'n-print', project: 'zine', title: 'Questions for the printer', icon: '🖨️', cover: 'peach', edited: at(-2, '11:30'), tags: ['print'], blocks: [{ type: 'check', text: 'Can we see a proof first?', done: false }, { type: 'check', text: 'Is uncoated paper possible at this size?', done: false }, { type: 'text', text: 'Budget is for one hundred copies, not more.' }, { type: 'embed', ref: 'design:c-cover', text: '' }] },
    { id: 'n-build', project: 'timer', title: 'Build notes', icon: '🔧', folder: 'd-hardware', edited: at(-3, '20:05'), tags: ['electronics'], blocks: [{ type: 'heading', text: 'Display' }, { type: 'text', text: 'Digit three was dim until I swapped the resistor. Order spares.' }, { type: 'code', text: 'segments = 0b1101101  # digit 2\ndelay_ms = 4' }, { type: 'text', text: 'The order of the steps is in [[How the timer works]].' }] },
  ],
  files: [
    file('d-design', 'portfolio', '', 'Design', 'folder'),
    real('f-wireframes', 'd-design', 'portfolio/wireframes.pdf', -1, '17:20', ['layout']),
    real('f-spec', 'd-design', 'portfolio/homepage-spec.pdf', 0, '08:40', ['layout'], { note: 'Sizes, colors, and limits for whoever builds it.' }),
    real('f-type', 'd-design', 'portfolio/type-samples.png', -4, '12:05', ['layout']),
    file('d-images', 'portfolio', '', 'Case study images', 'folder'),
    real('f-map', 'd-images', 'portfolio/museum-map.jpg', -1, '15:40'),
    real('f-visitors', 'd-images', 'portfolio/visitor-numbers.csv', -2, '13:10', ['writing'], { note: 'The new map went up in week 5.' }),
    real('f-brief', '', 'portfolio/project-brief.pdf', -9, '10:00', ['writing']),
    file('l-figma', 'portfolio', '', 'Homepage design file', 'link', { url: 'https://example.com/design', tags: ['layout'] }),
    file('f-scans', 'zine', '', 'Scans', 'folder'),
    real('f-spread', 'f-scans', 'zine/spread-01.jpg', -6, '10:10', ['print']),
    file('d-print', 'zine', '', 'Printing', 'folder'),
    real('f-paper', 'd-print', 'zine/paper-spec.pdf', -3, '09:15', ['print']),
    real('f-quote', 'd-print', 'zine/print-quote.pdf', -2, '16:30', ['print'], { note: 'Ask why delivery costs more for 500.' }),
    real('f-layout', '', 'zine/zine-proof.pdf', -3, '11:00', ['print', 'layout']),
    real('f-pages', '', 'zine/page-plan.csv', -3, '10:20', ['layout']),
    file('d-hardware', 'timer', '', 'Hardware', 'folder'),
    real('f-schematic', 'd-hardware', 'timer/display-board.pdf', -8, '20:15', ['electronics']),
    real('f-parts', 'd-hardware', 'timer/parts-list.csv', 0, '08:20', ['electronics']),
    real('f-case', 'd-hardware', 'timer/case-measurements.txt', -7, '19:00'),
    file('f-firmware', 'timer', '', 'Firmware', 'folder', { tags: ['electronics'] }),
    real('f-ino', 'f-firmware', 'timer/firmware/timer.ino', -2, '20:00', ['electronics']),
    real('f-readme', 'f-firmware', 'timer/firmware/README.md', -2, '20:10'),
    real('f-sheet', '', 'timer/timer-datasheet.pdf', -1, '21:00', ['electronics']),
    real('f-drift', '', 'timer/drift-log.csv', -1, '07:30', ['electronics']),
  ],
  mindmaps: [
    { id: 'm-zine', project: 'zine', title: 'Spring issue', items: [
      { id: 'b0', depth: 1, text: 'Pages', tone: 'peach', ref: '' }, { id: 'b1', depth: 2, text: 'Cover, in one color', ref: 'task:cover' }, { id: 'b2', depth: 2, text: 'Rain on the allotment', ref: '' }, { id: 'b3', depth: 2, text: 'Hands holding tools', ref: '' }, { id: 'b4', depth: 3, text: 'Ask the neighbors to pose', ref: '' },
      { id: 'b5', depth: 1, text: 'Printing', tone: 'mint', ref: '' }, { id: 'b6', depth: 2, text: 'Questions for the printer', ref: 'note:n-print' }, { id: 'b7', depth: 2, text: 'Uncoated paper', ref: '' },
      { id: 'b8', depth: 1, text: 'Who gets one', tone: 'sky', left: true, ref: '' }, { id: 'b9', depth: 2, text: 'The library', ref: '' }, { id: 'b10', depth: 2, text: 'Two bookshops', ref: '' },
      { id: 'b11', depth: 1, text: 'Next issue', tone: 'yellow', left: true, ref: '' }, { id: 'b12', depth: 2, text: 'Night buses', ref: '' }, { id: 'b13', depth: 2, text: 'Interviews instead of drawings?', ref: '' },
    ] },
  ],
  designs: [
    { id: 'c-home', project: 'portfolio', title: 'Homepage, first look', paper: 'dots', edited: at(0, '08:50'), items: [
      { id: 'h-frame', kind: 'frame', name: 'Homepage', x: 0, y: 0, w: 960, h: 640, fill: 'white', radius: 20 },
      { id: 'h-bar', kind: 'shape', x: 24, y: 20, w: 912, h: 56, fill: 'ink', radius: 20 }, { id: 'h-brand', kind: 'text', x: 48, y: 36, w: 160, h: 24, text: 'Alex Morgan', size: 18, weight: 700, color: 'white' },
      { id: 'h-n1', kind: 'text', x: 690, y: 38, w: 60, h: 20, text: 'Work', size: 15, color: 'white' }, { id: 'h-n2', kind: 'text', x: 750, y: 38, w: 60, h: 20, text: 'About', size: 15, color: 'silver' }, { id: 'h-n3', kind: 'shape', x: 820, y: 30, w: 100, h: 36, fill: 'lilac', radius: 18, text: 'Say hello', size: 14, weight: 600 },
      { id: 'h-line', kind: 'text', x: 48, y: 122, w: 470, h: 214, text: 'I make maps people can read', size: 56, weight: 700 }, { id: 'h-sub', kind: 'text', x: 50, y: 348, w: 400, h: 50, text: 'Signs, museum guides, and small printed things.', size: 19, color: 'grey' },
      { id: 'h-go', kind: 'shape', x: 48, y: 424, w: 190, h: 54, fill: 'ink', radius: 27, text: 'See the work', size: 17, weight: 600, color: 'white' },
      { id: 'h-blob', kind: 'shape', shape: 'ellipse', x: 560, y: 112, w: 350, h: 350, fill: 'lilac' }, { id: 'h-map', kind: 'shape', x: 622, y: 164, w: 226, h: 246, fill: 'white', radius: 22, rotate: -7, shadow: true },
      { id: 'h-r1', kind: 'stroke', tool: 'pen', stroke: 'violet', width: 7, pts: wave(650, 330, 170, 34) }, { id: 'h-r2', kind: 'stroke', tool: 'pen', stroke: 'rose', width: 7, pts: wave(652, 262, 160, 22) }, { id: 'h-p1', kind: 'shape', shape: 'ellipse', x: 700, y: 222, w: 26, h: 26, fill: 'amber' }, { id: 'h-p2', kind: 'shape', shape: 'ellipse', x: 768, y: 330, w: 26, h: 26, fill: 'green' },
      ...['peach', 'mint', 'yellow'].map((fill, index) => ({ id: `h-c${index}`, kind: 'shape', x: 48 + index * 298, y: 510, w: 280, h: 106, fill, radius: 22, text: ['Museum map', 'Trail signs', 'Rain zine'][index], size: 20, weight: 600 })),
      { id: 'h-phone', kind: 'frame', name: 'On a phone', x: 1080, y: 0, w: 312, h: 640, fill: 'white', radius: 40 }, { id: 'p-island', kind: 'shape', x: 1186, y: 12, w: 100, h: 26, fill: 'ink', radius: 13 }, { id: 'p-line', kind: 'text', x: 1106, y: 70, w: 260, h: 132, text: 'I make maps people can read', size: 34, weight: 700 },
      { id: 'p-hero', kind: 'shape', x: 1102, y: 216, w: 268, h: 190, fill: 'lilac', radius: 28 }, { id: 'p-star', kind: 'shape', shape: 'star', x: 1194, y: 262, w: 86, h: 86, fill: 'white', rotate: 12 }, { id: 'p-one', kind: 'shape', x: 1102, y: 420, w: 128, h: 116, fill: 'peach', radius: 24 }, { id: 'p-two', kind: 'shape', x: 1242, y: 420, w: 128, h: 116, fill: 'mint', radius: 24 }, { id: 'p-go', kind: 'shape', x: 1102, y: 556, w: 268, h: 56, fill: 'ink', radius: 28, text: 'See the work', size: 17, weight: 600, color: 'white' },
      { id: 'a-note', kind: 'sticky', x: -300, y: 40, w: 210, h: 176, fill: 'yellow', size: 20, weight: 500, text: 'Ten seconds.\nWhat do I make, and how do you ask for it?' }, { id: 'a-task', kind: 'record', x: -330, y: 296, w: 250, h: 128, ref: 'task:wire' }, { id: 'a-page', kind: 'record', x: -330, y: 490, w: 250, h: 116, ref: 'note:n-brief' },
      { id: 'a-l1', kind: 'line', from: 'a-note', to: 'h-line', fromSide: 'right', toSide: 'left', route: 'elbow', head: 'end', stroke: 'violet', width: 2.5, dash: 'dotted' }, { id: 'a-l2', kind: 'line', from: 'a-task', to: 'h-go', fromSide: 'right', toSide: 'left', route: 'elbow', head: 'end', stroke: 'violet', width: 2.5, dash: 'dotted' }, { id: 'a-l3', kind: 'line', from: 'h-c2', to: 'p-hero', fromSide: 'right', toSide: 'left', route: 'curve', head: 'end', stroke: 'violet', width: 2.5, text: 'Same blocks, stacked' },
      { id: 'a-ring', kind: 'stroke', tool: 'marker', stroke: 'yellow', width: 20, pts: line(50, 208, 400, 212) },
    ] },
    { id: 'c-cover', project: 'zine', title: 'Cover ideas', paper: 'grid', edited: at(-1, '18:10'), items: [
      ...['yellow', 'sky', 'peach'].flatMap((fill, index) => [{ id: `v${index}`, kind: 'frame', name: ['Rain', 'Hands', 'Seeds'][index], x: index * 300, y: 0, w: 260, h: 360, fill, radius: 8 }, { id: `v${index}t`, kind: 'text', x: index * 300 + 22, y: 292, w: 216, h: 46, text: ['Rain on the allotment', 'Hands holding tools', 'What we planted'][index], size: 20, weight: 700 }]),
      ...[0, 1, 2, 3, 4].map(index => ({ id: `r${index}`, kind: 'stroke', tool: 'pen', stroke: 'blue', width: 4, pts: line(50 + index * 40, 50 + (index % 2) * 34, 34 + index * 40, 110 + (index % 2) * 34) })), { id: 'r-hill', kind: 'shape', shape: 'triangle', x: 40, y: 178, w: 180, h: 96, fill: 'green', radius: 0 },
      { id: 'k1', kind: 'shape', shape: 'ellipse', x: 366, y: 70, w: 126, h: 126, fill: 'white' }, { id: 'k2', kind: 'shape', x: 418, y: 130, w: 24, h: 140, fill: 'ink', radius: 12, rotate: 24 }, ...[0, 1, 2].map(index => ({ id: `s${index}`, kind: 'shape', shape: 'ellipse', x: 650 + index * 58, y: 90 + (index % 2) * 60, w: 40, h: 54, fill: ['rose', 'amber', 'violet'][index], rotate: index * 24 })),
      { id: 'vote', kind: 'sticky', x: 930, y: 40, w: 190, h: 150, fill: 'mint', size: 19, text: 'One color, so the rain one is cheapest.' }, { id: 'v-l', kind: 'line', from: 'vote', to: 'v2', route: 'curve', head: 'end', stroke: 'green', width: 2.5 },
    ] },
    { id: 'c-flow', project: 'timer', title: 'How the timer works', paper: 'dots', edited: at(-2, '19:30'), items: [
      { id: 'f1', kind: 'shape', x: 0, y: 40, w: 170, h: 76, fill: 'mint', radius: 38, text: 'Turn the dial', weight: 600 }, { id: 'f2', kind: 'shape', shape: 'diamond', x: 250, y: 8, w: 210, h: 140, fill: 'yellow', text: 'Lights off?', weight: 600 }, { id: 'f3', kind: 'shape', x: 540, y: 40, w: 180, h: 76, fill: 'lilac', radius: 20, text: 'Count down', weight: 600 }, { id: 'f4', kind: 'shape', x: 265, y: 220, w: 180, h: 76, fill: 'peach', radius: 20, text: 'Dim the display', weight: 600 }, { id: 'f5', kind: 'record', x: 530, y: 200, w: 230, h: 124, ref: 'task:solder' },
      ...[['f1', 'f2', ''], ['f2', 'f3', 'Yes'], ['f2', 'f4', 'No'], ['f4', 'f3', '']].map(([from, to, text], index) => ({ id: `fl${index}`, kind: 'line', from, to, text, route: 'elbow', head: 'end', stroke: 'ink', width: 2.5, ...(index === 3 ? { fromSide: 'right', toSide: 'bottom' } : {}) })),
    ] },
  ],
  boards: [
    { id: 'portfolio', nodes: [
      { id: 'b1', kind: 'text', text: 'Ten seconds: what I make, how to ask for it', x: 48, y: 48 }, { id: 'b2', kind: 'note', ref: 'n-brief', x: 48, y: 208 },
      { id: 'b3', kind: 'file', ref: 'f-wireframes', x: 336, y: 80 }, { id: 'b4', kind: 'task', ref: 'wire', x: 624, y: 48 },
      { id: 'b5', kind: 'note', ref: 'n-case', x: 336, y: 272 }, { id: 'b6', kind: 'task', ref: 'case', x: 624, y: 368 },
      { id: 'b7', kind: 'task', ref: 'deploy', x: 624, y: 208 }, { id: 'b8', kind: 'file', ref: 'd-images', x: 48, y: 368 },
    ], edges: [['b1', 'b2'], ['b2', 'b3'], ['b3', 'b4'], ['b5', 'b6'], ['b4', 'b7'], ['b6', 'b7'], ['b8', 'b5']].map(([from, to], index) => ({ id: `pe${index}`, from, to })) },
    { id: 'zine', nodes: [{ id: 'zg', kind: 'group', text: 'Before printing', x: 16, y: 192, w: 560, h: 176, extra: { color: '3' } }, { id: 'z1', kind: 'file', ref: 'f-scans', x: 48, y: 64 }, { id: 'z2', kind: 'task', ref: 'scan', x: 336, y: 64 }, { id: 'z3', kind: 'note', ref: 'n-print', x: 48, y: 240 }, { id: 'z4', kind: 'task', ref: 'print', x: 336, y: 240 }, { id: 'z5', kind: 'file', ref: 'f-layout', x: 624, y: 144 }], edges: [{ id: 'ze1', from: 'z1', to: 'z2' }, { id: 'ze2', from: 'z3', to: 'z4' }, { id: 'ze3', from: 'z2', to: 'z5' }] },
    { id: 'timer', nodes: [{ id: 't1', kind: 'file', ref: 'f-schematic', x: 48, y: 64 }, { id: 't2', kind: 'task', ref: 'solder', x: 336, y: 64 }, { id: 't3', kind: 'task', ref: 'case-fit', x: 624, y: 64 }], edges: [{ id: 'te1', from: 't1', to: 't2' }, { id: 'te2', from: 't2', to: 't3' }] },
  ],
  log: [
    { id: 'g1', project: 'timer', kind: 'note', at: at(-2, '20:10'), text: 'The countdown runs. It drifts about a second an hour, which is fine for prints.' },
    { id: 'g2', project: 'timer', kind: 'change', at: at(-2, '20:12'), text: 'Completed “Get the countdown working”' },
    { id: 'g3', project: 'portfolio', kind: 'change', at: at(-1, '16:35'), text: 'Completed “Photograph the printed work”' },
    { id: 'g4', project: 'portfolio', kind: 'note', at: at(-1, '17:30'), text: 'Second wireframe is the one. The first hides the work below a paragraph.' },
    { id: 'g5', project: 'timer', kind: 'change', at: at(0, '08:21'), text: 'Completed “Order the missing resistors”' },
  ],
});

// Optional browser sample from the film. Merge only when the person chooses it.
export function printSample(project = 'form-01') {
  const id = part => (project === 'form-01' ? 'form' : project) + '-' + part;
  const start = 0; // A new project starts today, including on a weekend.
  const page = id('printer');
  const jobs = [
    task(id('scan'), project, 'Scan the sketchbook', 'task', start, '09:30', 120, {
      people: ['p-jun'], checklist: [step('Clean the glass', true), step('Scan 14 spreads'), step('Fix the greys')], description: 'Keep the pencil marks on the edges of each page.',
    }),
    task(id('paper'), project, 'Check the paper', 'focus', start + 1, '11:30', 75, {
      people: ['p-sofia'], links: [page], description: 'Compare the inks on the uncoated stock in daylight.',
    }),
    task(id('send'), project, 'Send to print', 'meeting', start + 2, '09:30', 60, {
      people: ['p-alex', 'p-sofia'], links: [page], priority: 'high', description: 'Confirm the cover with the printer and release the final PDF. 100 copies, uncoated.',
    }),
  ];
  return repair({
    projects: [{ id: project, key: 'F1', name: 'Form 01', tone: 'lilac', art: 'form', target: jobs[2].date, summary: 'Shape and motion. A 32-page zine for Studio North.' }],
    people: samplePeople,
    tasks: jobs,
    notes: [{ id: page, project, title: 'Questions for the printer', icon: '🖨️', cover: 'peach', tags: ['print'], edited: at(0, '09:00'), blocks: [
      { type: 'check', text: 'Can we see a proof first?', done: true }, { type: 'check', text: 'Is the lime available on uncoated paper?' }, { type: 'text', text: 'Keep the run to 100 copies. Check the fold before signing off.' },
    ] }],
    mindmaps: [{ id: id('map'), project, title: 'Cover ideas', items: [
      { id: id('ink'), depth: 1, text: 'Lime + black', tone: 'mint', ref: 'task:' + id('paper') },
      { id: id('vote'), depth: 1, text: 'Proof the cover', tone: 'peach', ref: 'note:' + page },
      { id: id('print'), depth: 1, text: 'Send to print', tone: 'yellow', ref: 'task:' + id('send') },
      { id: id('shape'), depth: 1, text: 'Optical study', tone: 'lilac', left: true, ref: 'task:' + id('scan') },
      { id: id('fold'), depth: 1, text: '32 pages, folded', tone: 'sky', left: true },
      { id: id('type'), depth: 1, text: 'Grotesk bold', tone: 'peach', left: true },
    ] }],
    boards: [{ id: project, nodes: [
      { id: id('brief'), kind: 'note', ref: page, x: 64, y: 48 },
      ...jobs.map((job, i) => ({ id: id('job-' + i), kind: 'task', ref: job.id, x: 64 + i * 320, y: 320 })),
    ], edges: [{ id: id('edge'), from: id('brief'), to: id('job-1') }] }],
  });
}

// When all the usual samples are archived, make a separate tour copy.
// The archived work keeps its own IDs, edits and completion dates.
export function tourSample(db) {
  const sample = createSample();
  const existing = new Set(db.projects.map(project => project.id));
  if (sample.projects.some(project => !existing.has(project.id))) return sample;
  return existing.has('form-01') ? printSample(newId()) : printSample();
}

// An individual project can be previewed and added after starting an empty workspace.
export function sampleProject(id) {
  if (id === 'form-01') return printSample();
  if (!['portfolio', 'zine', 'timer'].includes(id)) return null;
  const db = createSample();
  db.projects = db.projects.filter(project => project.id === id);
  db.boards = db.boards.filter(board => board.id === id);
  for (const table of ['tasks', 'files', 'notes', 'designs', 'log', 'mindmaps']) db[table] = db[table].filter(item => item.project === id);
  db.calendars = [];
  return db;
}
