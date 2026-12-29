// The part of Markdown that notes show: bold, italic, code, links, and lists. The text itself is never changed.
import { safe } from './core.js';
import { parseUrl } from './parse.js';

// Who turns a [[name]] into a link. The page sets it; without one the words are shown as they are.
let linkName = (name, label) => safe(label);
export const useNames = callback => { linkName = callback; };
const inlineMarks = /\[\[([^\]\n|]{1,120})(?:\|([^\]\n]{1,120}))?\]\]|`([^`\n]+)`|\[([^\]\n]+)\]\(([^\s)]+)\)|(https?:\/\/[^\s<>]*[^\s<>.,;:!?'")\]])|\*\*(?=\S)([^\n]+?)(?<=\S)\*\*|(?<![\w*])\*(?=\S)([^*\n]+?)(?<=\S)\*(?![\w*])|(?<!\w)_(?=\S)([^_\n]+?)(?<=\S)_(?!\w)/g;
const anchor = (address, html) => { const url = parseUrl(address); return url ? `<a class="text-link" href="${safe(url)}" target="_blank" rel="noreferrer">${html}</a>` : html; };

export function inline(text) {
  let html = '';
  let from = 0;
  for (const match of text.matchAll(inlineMarks)) {
    const [whole, name, shown, code, label, address, bare, bold, star, under] = match;
    html += safe(text.slice(from, match.index));
    html += name ? linkName(name, shown || name) : code ? `<code>${safe(code)}</code>` : label ? anchor(address, inline(label)) : bare ? anchor(bare, safe(bare)) : bold ? `<strong>${inline(bold)}</strong>` : `<em>${inline(star || under)}</em>`;
    from = match.index + whole.length;
  }
  return html + safe(text.slice(from));
}

export const listLine = /^(\s*)([-*+]|\d{1,4}[.)])(\s+)(.*)$/;

// Returns '' when there is nothing to format, so plain text stays an ordinary text box.
export function formatted(text) {
  const fence = text.match(/^```[^\n]*\n([\s\S]*?)\n?(?:```\s*)?$/);
  if (fence) return `<pre>${safe(fence[1])}</pre>`;
  let list = '';
  let html = '';
  const close = () => { if (list) html += `</${list}>`; list = ''; };
  text.split('\n').forEach(line => {
    const item = line.match(listLine);
    if (!item) { close(); html += `<div>${inline(line) || '<br>'}</div>`; return; }
    const kind = /\d/.test(item[2]) ? 'ol' : 'ul';
    if (list !== kind) { close(); html += kind === 'ol' ? `<ol start="${parseInt(item[2], 10)}">` : '<ul>'; list = kind; }
    html += `<li>${inline(item[4])}</li>`;
  });
  close();
  return /<(?!div>|\/div>|br>)/.test(html) ? html : '';
}

// The words alone, for captions and search results.
export const plain = text => text.replace(/^```.*$/gm, '').replace(inlineMarks, (whole, name, shown, code, label, address, bare, bold, star, under) => shown || name || code || label || bare || bold || star || under).replace(/^\s*[-*+]\s+/gm, '').trim();

// What Enter does inside a list: continue it, or leave it when the line is empty. Null means "not in a list".
export function continueList(text, caret) {
  const start = text.lastIndexOf('\n', caret - 1) + 1;
  const item = text.slice(start, caret).match(listLine);
  if (!item) return null;
  if (!item[4].trim()) return { end: true, text: text.slice(0, Math.max(0, start - 1)) + text.slice(caret), start };
  const [, indent, mark, gap] = item;
  return { insert: `\n${indent}${/\d/.test(mark) ? `${parseInt(mark, 10) + 1}${mark.at(-1)}` : mark}${gap}` };
}
