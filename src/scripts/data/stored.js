// Where the bytes of a file are. `store` on a file record is one of three things:
//   sample/<path>   a document that comes with Daymark, in public/samples
//   <64 hex signs>  a file on the team server, named after what is in it
//   own-<id>        a file kept in this browser by the demo
// Without `store` a file is only known by name, or by its path in the desktop app.
import { sampleFiles } from './sample-files.js';

export const cleanStore = value => typeof value === 'string' && (/^[0-9a-f]{64}$/.test(value) || /^own-[\w-]{8,60}$/.test(value) || (value.startsWith('sample/') && Object.hasOwn(sampleFiles, value.slice(7)))) ? value : '';
const isSample = file => file.store?.startsWith('sample/');
export const isOwn = file => Boolean(file.store?.startsWith('own-'));

const endings = { image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'avif'], table: ['csv', 'tsv'], text: ['txt', 'md', 'ino', 'c', 'h', 'js', 'mjs', 'ts', 'json', 'css', 'html', 'py', 'rs', 'yaml', 'yml', 'toml', 'log', 'xml', 'svg', 'sh'], pdf: ['pdf'] };
export const endingOf = name => (/\.([a-z0-9]{1,5})$/i.exec(name)?.[1] || '').toLowerCase();
export const looksLike = name => Object.keys(endings).find(kind => endings[kind].includes(endingOf(name))) || '';

// The address of the file itself. One kept in the browser has none until it is read.
export function addressOf(file, { base = '/', team } = {}) {
  if (isSample(file)) return `${base}samples/${file.store.slice(7)}`;
  return file.store && !isOwn(file) && team ? `/api/files/${file.store}?name=${encodeURIComponent(file.name)}` : '';
}
// A picture small enough to show in a list.
export function smallOf(file, options = {}) {
  if (isSample(file)) return sampleFiles[file.store.slice(7)].small ? `${options.base || '/'}samples/small/${file.store.slice(7).replaceAll('/', '-')}.webp` : '';
  return looksLike(file.name) === 'image' && file.size < 1e6 ? addressOf(file, options) : '';
}

// Comma or tab separated, with "quoted, cells". Stops at `most` rows.
export function parseTable(text, most = 60) {
  const mark = text.slice(0, 2000).includes('\t') ? '\t' : ',';
  const rows = [[]];
  let cell = '';
  let quoted = false;
  const end = () => { rows.at(-1).push(cell); cell = ''; };
  for (let at = 0; at < text.length && rows.length <= most; at += 1) {
    const sign = text[at];
    if (quoted) { if (sign !== '"') cell += sign; else if (text[at + 1] === '"') { cell += '"'; at += 1; } else quoted = false; }
    else if (sign === '"' && !cell) quoted = true;
    else if (sign === mark) end();
    else if (sign === '\n') { end(); rows.push([]); }
    else if (sign !== '\r') cell += sign;
  }
  if (rows.length <= most && (cell || rows.at(-1).length)) end();
  return rows.filter(row => row.some(Boolean)).slice(0, most);
}
