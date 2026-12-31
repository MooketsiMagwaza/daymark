// Draws the pictures in the README and the build docs from what the project says about itself, so they cannot go out of date.
// `npm run docs:diagrams` writes them. `--check` fails if one is old.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const read = file => readFileSync(file, 'utf8');
const tokens = read('src/styles/tokens.css');
const token = name => tokens.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))[1];
const ink = '#17151f'; const paper = '#fffef9'; const quiet = '#5d5968'; const line = '#d9d5e0';
const tone = Object.fromEntries(['yellow', 'peach', 'mint', 'lilac', 'sky'].map(name => [name, tokens.match(new RegExp(`\\.${name}[^{]*\\{[^}]*--tone: (#[0-9a-f]{6})`))?.[1] || token(name)]));
const safe = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const text = (x, y, value, { size = 15, weight = 400, fill = ink, anchor = 'start' } = {}) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${safe(value)}</text>`;
const box = (x, y, w, h, fill, { radius = 18, stroke = '', dash = '' } = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="1.5"${dash ? ` stroke-dasharray="${dash}"` : ''}` : ''}/>`;
const wrap = (value, letters) => value.split(' ').reduce((lines, word) => { if ((lines.at(-1) + word).length > letters) lines.push(''); lines[lines.length - 1] += `${word} `; return lines; }, ['']).map(part => part.trim()).filter(Boolean);
const arrow = (path, label, x, y) => `<path d="${path}" fill="none" stroke="${ink}" stroke-width="2" marker-end="url(#tip)"/>${label ? text(x, y, label, { size: 13, fill: quiet, anchor: 'middle' }) : ''}`;
const page = (width, height, title, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${safe(title)}" font-family="Figtree, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif">
<defs><marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="${ink}"/></marker><pattern id="hatch" width="7" height="7" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><path d="M0 0V7" stroke="${ink}" stroke-width="3.5"/></pattern></defs>
${box(0, 0, width, height, paper, { radius: 28 })}
${body}
</svg>
`;
// A titled block: a name, then one or two quiet lines.
const block = (x, y, w, h, fill, title, lines = []) => box(x, y, w, h, fill) + text(x + 20, y + 34, title, { size: 18, weight: 600 }) + lines.map((value, index) => text(x + 20, y + 58 + index * 20, value, { size: 14 })).join('');

function system() {
  const stores = [['sky', 'Demo', ['Saves in this browser.', 'No account.'], 'browser-store.js'], ['yellow', 'Team', ['Accounts, roles, files, live changes.', 'Node, SQLite, and a folder.'], 'team-store.js + server/'], ['mint', 'Desktop', ['Ordinary files in your folder.', 'Works offline. Tauri and Rust.'], 'desktop-store.js + src-tauri/']];
  return page(1080, 470, 'One interface, three ways to save: demo, team, and desktop', `${text(40, 52, 'One interface, three ways to save', { size: 24, weight: 600 })}
${box(40, 84, 1000, 132, ink)}${text(68, 122, 'The app', { size: 20, weight: 600, fill: paper })}${text(68, 148, 'Plain JavaScript that draws HTML. Every change goes through commit(), so every change can be undone.', { size: 14, fill: '#c9c5d3' })}
${['Today', 'Projects', 'Calendar', 'Board', 'Mind map', 'Notes', 'Map', 'Log'].map((name, index) => `${box(68 + index * 118, 166, 108, 32, '#34323d', { radius: 16 })}${text(122 + index * 118, 187, name, { size: 13, weight: 500, fill: paper, anchor: 'middle' })}`).join('')}
${stores.map(([name, title, lines, file], index) => { const x = 40 + index * 340; return `${arrow(`M${x + 160} 216V270`)}${block(x, 278, 320, 152, tone[name], title, lines)}${text(x + 20, 408, file, { size: 13, weight: 500 })}`; }).join('')}`);
}

function change() {
  const steps = [['peach', 'Ada drags a card', 'commit()'], ['yellow', 'Only what differs', 'patch.js'], ['lilac', 'Allowed? Clean?', 'server/app.js'], ['mint', 'Saved, revision 42', 'server/store.js'], ['sky', 'Mo sees it move', 'live stream']];
  return page(1080, 300, 'The path of one change, from one person’s screen to another’s', `${text(40, 52, 'The path of one change', { size: 24, weight: 600 })}
${steps.map(([name, title, file], index) => { const x = 40 + index * 204; return `${box(x, 90, 184, 118, tone[name])}${text(x + 18, 122, index + 1, { size: 14, weight: 600 })}${wrap(title, 18).map((value, row) => text(x + 18, 148 + row * 20, value, { size: 16, weight: 600 })).join('')}${text(x + 18, 192, file, { size: 13 })}${index < 4 ? arrow(`M${x + 185} 149H${x + 201}`) : ''}`; }).join('')}
${arrow('M744 208V244H132V212')}${text(438, 268, 'The same news tells Ada’s own screen that the change is in', { size: 14, fill: quiet, anchor: 'middle' })}`);
}

// What runs today is filled. What docs/product/ENGINE.md still plans has a dashed edge.
function engine() {
  const part = (x, y, w, title, note, fill) => `${box(x, y, w, 76, fill || paper, { radius: 14, ...(fill ? {} : { stroke: ink, dash: '5 5' }) })}${text(x + 16, y + 31, title, { size: 15, weight: 600 })}${text(x + 16, y + 54, note, { size: 13, fill: fill ? ink : quiet })}`;
  const row = (y, name, parts) => `${text(40, y - 12, name, { size: 14, weight: 600, fill: quiet })}${parts.map(([title, note, fill], index) => { const w = (1000 - 16 * (parts.length - 1)) / parts.length; return part(40 + index * (w + 16), y, w, title, note, fill); }).join('')}`;
  return page(1080, 678, 'The parts of the engine. Built: accounts, one door for changes, live news, files, daily copies, mounted backups, page history and search. Planned: loading in parts, jobs and connections', `${text(40, 52, 'The engine', { size: 24, weight: 600 })}
${box(752, 34, 24, 24, tone.mint, { radius: 7 })}${text(786, 51, 'Built', { size: 14 })}${box(856, 34, 24, 24, paper, { radius: 7, stroke: ink, dash: '5 5' })}${text(890, 51, 'Planned, in five phases', { size: 14 })}
${row(104, 'Who asks', [['Browser', 'Keeps changes when offline', tone.sky], ['Desktop app', 'Alone today, on a team later'], ['Guests', 'One page, read only'], ['Other programs', 'Access keys, calendar address']])}
${arrow('M540 180V226')}
${box(40, 234, 1000, 92, ink)}${text(68, 272, 'One door: who are you, may you, is it clean, what is its number', { size: 18, weight: 600, fill: paper })}${text(68, 298, 'server/app.js and write() in server/store.js. Nothing else changes the data.', { size: 14, fill: '#c9c5d3' })}
${arrow('M540 326V356')}
${row(388, 'What it does', [['Live news', 'About 2 ms to 25 people', tone.yellow], ['Merging', 'By field, card, and block', tone.yellow], ['Page history', '90 days', tone.yellow], ['Search', 'Active pages', tone.yellow], ['Jobs', 'Survive a restart']])}
${arrow('M540 464V494')}
${row(526, 'Where it is kept', [['Records', 'One SQLite file', tone.mint], ['Files', 'Named after their contents', tone.mint], ['Daily copies', 'The last seven, same disk', tone.mint], ['Copies elsewhere', 'Optional mounted folder', tone.mint]])}
${text(40, 646, 'One process on one machine. No other service is needed.', { size: 14, fill: quiet })}`);
}

// Every row of the tables in WORK_ORDERS.md becomes a card.
function build() {
  const source = read('docs/WORK_ORDERS.md');
  const rows = title => (source.split(/^## /m).find(part => part.startsWith(title)) || '').split('\n').filter(row => row.startsWith('| ') && !/^\| (#|Work|---)/.test(row)).map(row => row.split('|').slice(1, -1).map(cell => cell.replace(/\*\*|`/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim()));
  const version = JSON.parse(read('package.json')).version;
  const release = rows(version).map(([id, work, , state]) => ({ id, work, state }));
  const plain = cells => { const joined = cells.find(cell => /DM-\d+/.test(cell)) || cells[1]; return { id: joined.match(/DM-\d+/)?.[0] || '', work: joined.replace(/^DM-\d+\s*/, '').split(/(?<=\.) /)[0].replace(/\.$/, '') }; };
  const columns = [['mint', `Done in ${version}`, release.filter(item => item.state === 'Done')], ['yellow', 'Now', release.filter(item => item.state !== 'Done')], ['peach', 'Needs the owner', rows('Next: these need').map(plain)], ['lilac', 'Later', rows('Next: work').map(plain)]].filter(([, , items]) => items.length);
  const width = (1080 - 80 - (columns.length - 1) * 16) / columns.length;
  const letters = Math.floor(width / 8.3);
  let tallest = 0;
  const drawn = columns.map(([name, title, items], column) => {
    const x = 40 + column * (width + 16);
    let y = 176;
    const cards = items.map(({ id, work }) => { const lines = wrap(work, letters).slice(0, 4); const height = 46 + lines.length * 19; const card = `${box(x, y, width, height, tone[name], { radius: 14 })}${text(x + 16, y + 26, id, { size: 13, weight: 600 })}${lines.map((value, index) => text(x + 16, y + 47 + index * 19, value, { size: 14 })).join('')}`; y += height + 10; return card; }).join('');
    tallest = Math.max(tallest, y);
    return `${text(x, 160, title, { size: 17, weight: 600 })}${text(x + width, 160, items.length, { size: 17, fill: quiet, anchor: 'end' })}${cards}`;
  }).join('');
  const done = release.filter(item => item.state === 'Done').length;
  const versions = [...read('CHANGELOG.md').matchAll(/^## (\d+\.\d+\.\d+)/gm)].map(([, name]) => name).reverse();
  const share = done / release.length;
  return page(1080, tallest + 92, `Build status: ${done} of ${release.length} work orders in ${version} are done`, `${text(40, 56, `Building ${version}`, { size: 24, weight: 600 })}${text(1040, 56, `${done} of ${release.length} done`, { size: 18, weight: 600, anchor: 'end' })}
${box(40, 78, 1000, 22, '#efecf4', { radius: 11 })}${box(40, 78, 1000 * share, 22, tone.mint, { radius: 11 })}${box(40, 78, 1000 * share, 22, 'url(#hatch)', { radius: 11 })}
${drawn}
<path d="M60 ${tallest + 34}H1020" stroke="${line}" stroke-width="2"/>${versions.map((name, index) => { const x = versions.length > 1 ? 60 + index * 960 / (versions.length - 1) : 540; return `<circle cx="${x}" cy="${tallest + 34}" r="7" fill="${name === version ? tone.yellow : ink}" stroke="${ink}" stroke-width="2"/>${text(x, tallest + 64, name, { size: 13, weight: 500, anchor: 'middle' })}`; }).join('')}`);
}

// How many tests stand behind each part, counted from the test files.
function tests() {
  const count = (file, pattern) => [...read(file).matchAll(pattern)].length;
  const units = readdirSync('tests').filter(name => name.endsWith('.test.mjs'));
  const unit = names => names.reduce((sum, name) => sum + count(`tests/${name}`, /^test\(/gm), 0);
  const server = ['server.test.mjs', 'files.test.mjs', 'team-store.test.mjs', 'patch.test.mjs', 'metrics.test.mjs', 'migrations.test.mjs', 'recovery.test.mjs', 'server-search.test.mjs', 'team-cache.test.mjs'];
  const rows = [['yellow', 'Data, files, drawing', unit(units.filter(name => !server.includes(name))), 'npm test'], ['lilac', 'Server and merging', unit(server), 'npm test'], ['sky', 'Browser scenarios before variations', count('tests/browser.mjs', /^ {2}\['/gm) + count('tests/tools.mjs', /\bcheck\(/gm) + readdirSync('tests').filter(name => name.endsWith('-interactions.mjs')).reduce((total, file) => total + count('tests/' + file, /\bcheck\(/gm), 0), 'npm run test:browser'], ['peach', 'Two people on one server', count('tests/team.mjs', /^ {2}await step\(/gm), 'npm run test:team'], ['mint', 'Files on disk', readdirSync('src-tauri/src').reduce((sum, name) => sum + count(`src-tauri/src/${name}`, /#\[test\]/g), 0), 'npm run test:desktop']];
  const most = Math.max(...rows.map(row => row[2]));
  return page(1080, 108 + rows.length * 46, 'How many tests are written for each part', `${text(40, 52, 'Tests written for each part', { size: 24, weight: 600 })}
${rows.map(([name, title, total, command], index) => { const y = 84 + index * 46; const width = 400 * total / most; return `${text(40, y + 21, title, { size: 15, weight: 500 })}${box(320, y, width, 30, tone[name], { radius: 8 })}${text(332 + width, y + 21, total, { size: 15, weight: 600 })}${text(1040, y + 21, command, { size: 13, fill: quiet, anchor: 'end' })}`; }).join('')}`);
}

const pictures = { system, change, engine, build, tests };
mkdirSync('docs/images', { recursive: true });
for (const [name, draw] of Object.entries(pictures)) {
  const file = `docs/images/${name}.svg`;
  const content = draw();
  if (!process.argv.includes('--check')) { writeFileSync(file, content); continue; }
  let current = '';
  try { current = read(file); } catch { /* Missing counts as out of date. */ }
  if (current !== content) { console.error(`${file} is out of date. Run: npm run docs:diagrams`); process.exit(1); }
}
