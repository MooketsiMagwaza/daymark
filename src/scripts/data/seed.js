// The sample workspace. Every date is an offset from today, so the demo is always current.
import { addDays, today } from '../core.js';
import { repair } from './workspace.js';

// Never later than now: early in the morning, today's entries would otherwise sit above what a person writes.
const at = (days, time) => new Date(Math.min(Date.now(), new Date(`${addDays(today, days)}T${time}:00`))).toISOString();
const task = (id, project, title, type, day, time, duration, extra = {}) => ({ id, project, title, type, date: day === null ? '' : addDays(today, day), time, duration, status: 'open', ...extra, ...(extra.status === 'done' ? { doneOn: addDays(today, extra.finished ?? day) } : {}) });
const step = (label, done = false) => ({ label, done });
const file = (id, project, parent, name, kind, extra = {}) => ({ id, project, parent, name, kind, ...extra });

export const sampleName = 'Alex Morgan';
export const createSample = () => repair({
  settings: { name: sampleName },
  people: [
    { id: 'p-alex', name: 'Alex Morgan', tone: 'yellow' },
    { id: 'p-jun', name: 'Jun Lee', tone: 'sky' },
    { id: 'p-sofia', name: 'Sofia Karam', tone: 'peach' },
    { id: 'p-nico', name: 'Nico Vance', tone: 'mint' },
  ],
  projects: [
    { id: 'portfolio', name: 'Portfolio site', key: 'PS', tone: 'yellow', art: 'launch', target: addDays(today, 18), summary: 'A small site for recent work, with three case studies written properly.' },
    { id: 'zine', name: 'Sketchbook zine', key: 'SZ', tone: 'peach', art: 'design', target: addDays(today, 32), summary: 'Twenty-four printed pages from this year’s sketchbooks.' },
    { id: 'timer', name: 'Darkroom timer', key: 'DT', tone: 'mint', art: 'ops', target: addDays(today, 9), summary: 'Rebuild an old enlarger timer with new electronics in the original case.' },
  ],
  tasks: [
    task('wire', 'portfolio', 'Settle the homepage layout', 'design', 0, '09:30', 120, { priority: 'high', description: 'Pick one of the three wireframes and write down why.', checklist: [step('Look at them on a phone', true), step('Ask one friend', true), step('Choose')], links: ['f-wireframes', 'n-brief'], tags: ['layout'], people: ['p-alex', 'p-sofia'] }),
    task('case', 'portfolio', 'Write the first case study', 'focus', 0, '14:00', 150, { stage: 'progress', description: 'Start with the problem, then show the decision that mattered.', checklist: [step('Collect the images', true), step('Write a rough draft'), step('Cut it by a third')], links: ['n-case'], tags: ['writing'], people: ['p-alex'] }),
    task('solder', 'timer', 'Solder the display board', 'task', 0, '19:00', 75, { description: 'Fine tip, 330 degrees. Test each digit before moving on.', checklist: [step('Check the pin order'), step('Test all four digits')], links: ['f-schematic'], tags: ['electronics'], people: ['p-nico'] }),
    task('parts', 'timer', 'Order the missing resistors', 'task', 0, '08:30', 15, { status: 'done', description: 'Two 330 ohm and a spare 10k.', links: ['f-parts'], tags: ['electronics'], people: ['p-nico'] }),
    task('scan', 'zine', 'Scan the spring sketchbook', 'task', 1, '10:30', 120, { description: '600 dpi, one file per spread.', checklist: [step('Clean the scanner glass', true), step('Scan 14 spreads'), step('Name the files')], links: ['f-scans'], tags: ['print'], people: ['p-jun'] }),
    task('print', 'zine', 'Call with the print shop', 'meeting', 2, '11:00', 60, { url: 'https://example.com/call', description: 'Ask about paper weight, minimum run, and a proof.', links: ['n-print'], tags: ['print'], people: ['p-alex', 'p-jun'] }),
    task('deploy', 'portfolio', 'Put a test version online', 'task', 3, '16:00', 60, { description: 'A private address is enough for now.', tags: ['web'], people: ['p-nico'] }),
    task('case-fit', 'timer', 'Fit the board into the case', 'task', 4, '18:30', 90, { description: 'The original screws are in the small tin.', links: ['f-case'], tags: ['electronics'], people: ['p-nico', 'p-alex'] }),
    task('cover', 'zine', 'Draw two cover ideas', 'design', null, '09:00', 120, { description: 'One quiet, one loud.', tags: ['layout'], people: ['p-sofia'] }),
    task('backup', 'zine', 'Back up the scans', 'task', 5, '17:00', 30, { repeat: 'weekly', description: 'Two copies: the external drive and the shelf drive.', tags: ['print'], people: ['p-jun'] }),
    task('about', 'portfolio', 'Rewrite the about page', 'focus', null, '09:00', 60, { tags: ['writing'] }),
    task('photos', 'portfolio', 'Photograph the printed work', 'task', -1, '15:00', 90, { status: 'done', tags: ['web'], people: ['p-jun'] }),
    task('firmware', 'timer', 'Get the countdown working', 'focus', -2, '18:00', 120, { status: 'done', links: ['f-firmware'], tags: ['electronics'], people: ['p-nico'] }),
    task('order', 'zine', 'Choose the page order', 'design', -3, '10:00', 60, { status: 'done', tags: ['layout'], people: ['p-sofia'] }),
    task('proof', 'zine', 'Check the paper samples', 'review', 1, '15:00', 90, { priority: 'high', description: 'Hold each one next to the scans, in daylight.', checklist: [step('Uncoated 120 g', true), step('Uncoated 150 g', true), step('Recycled 135 g')], links: ['f-spread'], tags: ['print'], people: ['p-sofia', 'p-jun'] }),
    task('feedback', 'portfolio', 'Show the draft to Sam', 'review', 1, '18:00', 45, { url: 'https://example.com/call', description: 'Two questions only: what do I make, and what would you click?', tags: ['writing'], people: ['p-alex', 'p-sofia'] }),
    task('second', 'portfolio', 'Outline the second case study', 'focus', 2, '14:00', 120, { description: 'The timetable posters. Start from the photo, not the brief.', checklist: [step('Pick five images'), step('One line per section')], links: ['d-images'], tags: ['writing'], people: ['p-alex'] }),
    task('contrast', 'portfolio', 'Test the colors in sunlight', 'design', 3, '10:00', 60, { description: 'On the phone, outside, at half brightness.', links: ['f-type'], tags: ['layout'], people: ['p-sofia'] }),
    task('drift', 'timer', 'Measure the drift overnight', 'review', 3, '19:30', 90, { description: 'Compare it with the phone at the start and the end.', links: ['f-firmware'], tags: ['electronics'], people: ['p-nico'] }),
    task('bind', 'zine', 'Fold and staple a dummy', 'task', 4, '10:00', 120, { description: 'Cheap paper first. Look for text lost in the fold.', checklist: [step('Print 6 sheets'), step('Fold'), step('Trim')], links: ['f-layout'], tags: ['print'], people: ['p-jun', 'p-sofia'] }),
    task('images', 'portfolio', 'Resize the case study images', 'review', -1, '10:00', 90, { status: 'done', description: 'No picture over 300 KB.', checklist: [step('Export', true), step('Compress', true)], links: ['d-images'], tags: ['web'], people: ['p-alex'] }),
    task('knob', 'timer', 'Clean the old dial', 'task', -2, '11:00', 60, { status: 'done', description: 'Warm water and a soft brush.', tags: ['electronics'], people: ['p-nico'] }),
    task('grid', 'zine', 'Set up the page grid', 'design', -2, '14:00', 120, { status: 'done', description: 'Six columns, wide outer margin.', checklist: [step('Margins', true), step('Page numbers', true)], links: ['f-layout'], tags: ['layout'], people: ['p-sofia'] }),
    task('plan', 'timer', 'Plan the wiring', 'design', -4, '16:00', 90, { status: 'done', links: ['f-schematic'], tags: ['electronics'], people: ['p-nico'] }),
    task('interview', 'portfolio', 'Ask the museum for numbers', 'meeting', -4, '11:00', 45, { status: 'done', description: 'How many visitors used the map.', tags: ['writing'], people: ['p-alex'] }),
    task('domain', 'portfolio', 'Renew the domain', 'task', -5, '09:00', 15, { status: 'done', finished: -5, tags: ['web'] }),
  ],
  notes: [
    { id: 'n-brief', project: 'portfolio', title: 'What this site is for', tags: ['writing'], blocks: [{ type: 'heading', text: 'One sentence' }, { type: 'text', text: 'Someone should know in ten seconds what I make and how to ask me for it.' }, { type: 'heading', text: 'Before it goes live' }, { type: 'check', text: 'Three finished case studies', done: false }, { type: 'check', text: 'An email address that works', done: true }] },
    { id: 'n-case', project: 'portfolio', title: 'Case study draft', tags: ['writing'], blocks: [{ type: 'heading', text: 'The problem' }, { type: 'text', text: 'The museum’s map had forty symbols. Visitors used three of them.' }, { type: 'check', text: 'Find the photo of the first prototype', done: false }] },
    { id: 'n-print', project: 'zine', title: 'Questions for the printer', tags: ['print'], blocks: [{ type: 'check', text: 'Can we see a proof first?', done: false }, { type: 'check', text: 'Is uncoated paper possible at this size?', done: false }, { type: 'text', text: 'Budget is for one hundred copies, not more.' }] },
    { id: 'n-build', project: 'timer', title: 'Build notes', tags: ['electronics'], blocks: [{ type: 'heading', text: 'Display' }, { type: 'text', text: 'Digit three was dim until I swapped the resistor. Order spares.' }] },
  ],
  files: [
    file('d-design', 'portfolio', '', 'Design', 'folder', { path: '~/Projects/portfolio/design' }),
    file('f-wireframes', 'portfolio', 'd-design', 'wireframes.pdf', 'file', { path: '~/Projects/portfolio/design/wireframes.pdf', size: 1840000, modified: at(-1, '17:20'), tags: ['layout'] }),
    file('f-type', 'portfolio', 'd-design', 'type-samples.png', 'file', { path: '~/Projects/portfolio/design/type-samples.png', size: 642000, modified: at(-4, '12:05'), tags: ['layout'] }),
    file('d-images', 'portfolio', '', 'Case study images', 'folder', { path: '~/Pictures/case-studies' }),
    file('f-map', 'portfolio', 'd-images', 'museum-map.jpg', 'file', { path: '~/Pictures/case-studies/museum-map.jpg', size: 3120000, modified: at(-1, '15:40') }),
    file('l-figma', 'portfolio', '', 'Homepage design file', 'link', { url: 'https://example.com/design', tags: ['layout'] }),
    file('f-scans', 'zine', '', 'Scans', 'folder', { path: '~/Pictures/zine/scans' }),
    file('f-spread', 'zine', 'f-scans', 'spread-01.tif', 'file', { path: '~/Pictures/zine/scans/spread-01.tif', size: 48200000, modified: at(-6, '10:10'), tags: ['print'] }),
    file('f-layout', 'zine', '', 'zine-layout.afpub', 'file', { path: '~/Documents/zine/zine-layout.afpub', size: 9400000, modified: at(-3, '11:00'), tags: ['print', 'layout'] }),
    file('d-hardware', 'timer', '', 'Hardware', 'folder', { path: '~/Projects/timer/hardware' }),
    file('f-schematic', 'timer', 'd-hardware', 'display-board.pdf', 'file', { path: '~/Projects/timer/hardware/display-board.pdf', size: 210000, modified: at(-8, '20:15'), tags: ['electronics'] }),
    file('f-parts', 'timer', 'd-hardware', 'parts-list.csv', 'file', { path: '~/Projects/timer/hardware/parts-list.csv', size: 4100, modified: at(0, '08:20'), tags: ['electronics'] }),
    file('f-case', 'timer', 'd-hardware', 'case-measurements.txt', 'file', { path: '~/Projects/timer/hardware/case-measurements.txt', size: 900, modified: at(-7, '19:00') }),
    file('f-firmware', 'timer', '', 'firmware', 'folder', { path: '~/Projects/timer/firmware', tags: ['electronics'] }),
  ],
  mindmaps: [
    { id: 'm-zine', project: 'zine', title: 'Spring issue', items: [
      { id: 'b0', depth: 1, text: 'Pages', tone: 'peach', ref: '' }, { id: 'b1', depth: 2, text: 'Cover, in one color', ref: 'task:cover' }, { id: 'b2', depth: 2, text: 'Rain on the allotment', ref: '' }, { id: 'b3', depth: 2, text: 'Hands holding tools', ref: '' }, { id: 'b4', depth: 3, text: 'Ask the neighbors to pose', ref: '' },
      { id: 'b5', depth: 1, text: 'Printing', tone: 'mint', ref: '' }, { id: 'b6', depth: 2, text: 'Questions for the printer', ref: 'note:n-print' }, { id: 'b7', depth: 2, text: 'Uncoated paper', ref: '' },
      { id: 'b8', depth: 1, text: 'Who gets one', tone: 'sky', left: true, ref: '' }, { id: 'b9', depth: 2, text: 'The library', ref: '' }, { id: 'b10', depth: 2, text: 'Two bookshops', ref: '' },
      { id: 'b11', depth: 1, text: 'Next issue', tone: 'yellow', left: true, ref: '' }, { id: 'b12', depth: 2, text: 'Night buses', ref: '' }, { id: 'b13', depth: 2, text: 'Interviews instead of drawings?', ref: '' },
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
