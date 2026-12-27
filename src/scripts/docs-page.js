// Search, the page list on a phone, copying code, and marking the section being read.
import { safe } from './core.js';
import { icon, iconButton, row } from './ui.js';

const dialog = document.querySelector('#docs-search');
const field = dialog.querySelector('input');
const results = dialog.querySelector('#docs-results');
const sidebar = document.querySelector('#docs-sidebar');
const menu = document.querySelector('[data-docs-menu]');
let index;

const around = (text, term) => { const at = Math.max(0, text.toLowerCase().indexOf(term)); return `${at > 40 ? '…' : ''}${text.slice(Math.max(0, at - 40), at + 100)}`; };
function find() {
  const words = field.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hits = !words.length || !index ? [] : index.map(([href, page, title, text]) => {
    const [name, body] = [`${page} ${title}`.toLowerCase(), text.toLowerCase()];
    if (!words.every(word => name.includes(word) || body.includes(word))) return null;
    return { href, page, title, text, score: words.reduce((sum, word) => sum + (name.includes(word) ? 10 : 0) + (title.toLowerCase().startsWith(word) || page.toLowerCase().startsWith(word) ? 5 : 0), 0) };
  }).filter(Boolean).sort((left, right) => right.score - left.score).slice(0, 8);
  results.innerHTML = hits.map(hit => row({ title: safe(hit.title || hit.page), caption: safe(hit.title ? `${hit.page} · ${around(hit.text, words[0])}` : around(hit.text, words[0])), lead: icon('doc', 16), href: hit.href })).join('') || (words.length && index ? '<p>Nothing matches. Try one word.</p>' : '');
  dialog.querySelector('[role="status"]').textContent = words.length ? `${hits.length} results` : '';
}
async function search() {
  if (!dialog.open) dialog.showModal();
  field.select();
  index ||= await fetch(results.dataset.index).then(answer => answer.json());
  find();
}
function toggle(open) { sidebar.toggleAttribute('data-open', open); menu.setAttribute('aria-expanded', open); if (open) sidebar.querySelector('a').focus(); }

field.addEventListener('input', find);
dialog.addEventListener('submit', event => { event.preventDefault(); results.querySelector('a')?.click(); });
document.addEventListener('click', async event => {
  const control = event.target.closest('button, a');
  if (control?.matches('[data-docs-search]')) search();
  else if (control?.matches('[data-docs-menu]')) toggle(!sidebar.hasAttribute('data-open'));
  else if (control?.matches('[data-copy]')) { await navigator.clipboard.writeText(control.parentElement.querySelector('pre').innerText); control.innerHTML = icon('check', 16); setTimeout(() => { control.innerHTML = icon('doc', 16); }, 1500); }
  else if (event.target === dialog || (control && dialog.contains(control))) dialog.close();
  else if (!sidebar.contains(event.target)) toggle(false);
});
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); search(); }
  if (event.key === 'Escape' && sidebar.hasAttribute('data-open')) { toggle(false); menu.focus(); }
  if (dialog.open && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
    const stops = [field, ...results.querySelectorAll('a')];
    event.preventDefault();
    stops[Math.max(0, Math.min(stops.length - 1, stops.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1)))].focus();
  }
});
for (const block of document.querySelectorAll('.docs-text pre')) {
  const frame = document.createElement('div');
  frame.className = 'docs-code';
  block.replaceWith(frame);
  frame.append(block);
  frame.insertAdjacentHTML('beforeend', iconButton('Copy', 'doc', { size: 'sm', attrs: 'data-copy' }));
}
const links = new Map([...document.querySelectorAll('.docs-toc a')].map(link => [link.hash.slice(1), link]));
const heads = [...links.keys()].map(id => document.getElementById(id)).filter(Boolean);
const mark = () => { const read = heads.findLast(head => head.getBoundingClientRect().top < 120) || heads[0]; for (const [id, link] of links) link.toggleAttribute('data-read', id === read?.id); };
if (heads.length) { addEventListener('scroll', mark, { passive: true }); mark(); }
