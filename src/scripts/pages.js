// Pages: the list of them, and the one that is open, made of blocks.
import { icon, plural, safe } from './core.js';
import { activeProjects, connections, find, projectOf, resolveRef } from './data/workspace.js';
import { foldedIds, numberAt } from './data/blocks.js';
import { formatted, inline, plain } from './markdown.js';
import { anyRow, more, projectDot, projectImage, recordFace, startFirst, tagList } from './records.js';
import { thumbnail } from './studio/render.js';
import { button, checkControl, empty, iconButton, row, sectionHeader, select } from './ui.js';

const names = { text: 'Paragraph', heading: 'Heading', check: 'To-do', bullet: 'List item', number: 'List item', toggle: 'Toggle', quote: 'Quote', callout: 'Callout', code: 'Code', image: 'Caption', embed: 'Caption' };
const hints = { heading: 'Heading', check: 'To-do', bullet: 'List', number: 'List', toggle: 'Toggle', quote: 'Quote', callout: 'Something worth noticing', code: 'Code', image: 'Add a caption', embed: '' };
export const templates = { todo: ['To-do list', 'task', [['check', ''], ['check', ''], ['check', '']]], meeting: ['Meeting notes', 'people', [['heading', 'Who is here'], ['bullet', ''], ['heading', 'What we talked about'], ['bullet', ''], ['heading', 'Who does what'], ['check', '']]], plan: ['Plan', 'flag', [['callout', 'What it is for, in one sentence.'], ['heading', 'Why now'], ['text', ''], ['heading', 'Steps'], ['number', ''], ['number', ''], ['heading', 'Open questions'], ['toggle', '']]] };
export const icons = ['📄', '💡', '📌', '🗺️', '✏️', '📷', '🎯', '🧭', '🔧', '📚', '🗓️', '✅', '🖨️', '🌧️', '🌱', '🏠', '🎨', '🧪', '📦', '💬', '⭐', '🔍', '⏱️', '☕'];

export const pageRow = (db, note, { pathFor, words = false, current = false } = {}) => row({ title: safe(note.title || 'Untitled'), caption: words ? safe(plain(note.blocks.find(block => block.text)?.text || '') || 'Empty page') : '', lead: note.icon ? `<span class="doc-icon">${safe(note.icon)}</span>` : icon('doc', 16), href: `${pathFor('notes')}?id=${encodeURIComponent(note.id)}`, attrs: `data-route="notes" data-record="${safe(note.id)}"`, current, after: more('note', note.id, note.title || 'Untitled'), context: `id="note-${safe(note.id)}" data-context="note" data-id="${safe(note.id)}"` });
export const noPages = () => empty('No pages yet', 'A page holds what does not fit in a task: a plan, a question, a decision.', button('New page', { glyph: 'plus', attrs: 'data-action="new-note"' }), 'doc', { steps: ['Give it a title.', 'Type / to add a list, a picture, or a canvas.', 'Type [[ to link to another page.'], topic: 'notes' });

// The page someone sees when it is open: the one they chose, or the one changed last.
export function openPage(state) {
  const { db } = state;
  const visible = new Set(activeProjects(db).map(item => item.id));
  const list = db.notes.filter(note => visible.has(note.project) || note.id === state.noteId);
  return { list, note: list.find(item => item.id === state.noteId) || list[0] };
}

function embed(db, block) {
  const found = resolveRef(db, block.ref);
  if (!found) return `<button type="button" class="block-missing" data-action="block-choose" data-id="${block.id}">${icon('link', 16)}<span>Choose a task, page, canvas, or file</span></button>`;
  const { item, kind } = found;
  const { title, label, foot, glyph, tone, done } = recordFace(db, found);
  const words = `<button type="button" class="block-open" data-action="open-ref" data-value="${safe(block.ref)}"><strong>${safe(title)}</strong><small>${safe(label)}${foot ? ` · ${safe(foot)}` : ''}</small></button>`;
  if (kind === 'design') return `<div class="block-embed" data-kind="canvas">${words}<span class="doc-art" data-kind="canvas">${thumbnail(db, item, { prefix: `block-${block.id}` })}</span></div>`;
  return `<div class="block-embed ${tone}" ${done ? 'data-done' : ''}>${kind === 'task' ? checkControl(`Mark ${item.title} ${done ? 'open' : 'complete'}`, done, `data-action="status" data-id="${safe(item.id)}"`) : icon(glyph, 16)}${words}</div>`;
}

function blockHtml(db, note, block, index, folded) {
  const { id, type, text } = block;
  const rich = type === 'code' ? '' : formatted(text) || (text.includes('[[') ? inline(text) : '');
  const box = `<div class="note-text" ${rich ? 'data-formatted' : ''}><textarea id="block-${safe(note.id)}-${safe(id)}" name="block-${safe(id)}" data-block="${safe(id)}" rows="1" maxlength="20000" aria-label="${names[type]} ${index + 1}" placeholder="${index === 0 && note.blocks.length === 1 ? 'Write, or type / for more' : hints[type] || ''}" ${type === 'code' ? 'spellcheck="false"' : ''}>${safe(text)}</textarea><div class="note-view">${rich}</div></div>`;
  const lead = { check: () => `<input type="checkbox" name="done-${safe(id)}" aria-label="Complete item ${index + 1}" ${block.done ? 'checked' : ''}>`, bullet: () => '<span class="block-mark" aria-hidden="true">•</span>', number: () => `<span class="block-mark" aria-hidden="true">${numberAt(note.blocks, index)}.</span>`, toggle: () => `<button type="button" class="twist" data-action="block-fold" data-id="${safe(id)}" aria-expanded="${!block.closed}" aria-label="${block.closed ? 'Show' : 'Hide'} what is under it">${icon('chevron', 16)}</button>`, callout: () => `<button type="button" class="block-tone" data-action="block-tone" data-id="${safe(id)}" aria-label="Change its colour">${icon('spark', 16)}</button>` }[type]?.() || '';
  const body = type === 'divider' ? `<hr tabindex="0" data-rule="${safe(id)}" aria-label="Divider">` : type === 'embed' ? embed(db, block) : type === 'image' ? `<figure>${block.src ? `<img src="${block.src}" alt="${safe(text)}">` : `<button type="button" class="block-missing" data-action="block-picture" data-id="${safe(id)}">${icon('image', 16)}<span>Choose a picture</span></button>`}${block.src ? box : ''}</figure>` : `${lead}${box}`;
  return `<div class="note-block note-${type} ${type === 'callout' ? block.tone : ''}" id="line-${safe(id)}" data-line="${safe(id)}" ${type === 'heading' ? `data-level="${block.level}"` : ''} style="--indent:${block.indent || 0}" ${folded.has(id) ? 'hidden' : ''}>
    <span class="block-tools">${iconButton('Add a block below', 'plus', { size: 'sm', attrs: `data-action="block-add" data-id="${safe(id)}" tabindex="-1"` })}${iconButton('Move, or open its menu', 'grip', { size: 'sm', className: 'block-grip', attrs: `data-popover="block" data-id="${safe(id)}" data-grip="${safe(id)}" tabindex="-1" aria-haspopup="menu" aria-expanded="false"` })}</span>${body}</div>`;
}

function formatBar() {
  const marks = [['bold', 'B', 'Bold'], ['italic', 'I', 'Italic'], ['code', 'Code', 'Inline code'], ['link', 'Link', 'Link a page']];
  return `<div class="page-format" role="group" aria-label="Format a block">
    ${marks.map(([value, text, name]) => button(text, { variant: 'ghost', size: 'sm', attrs: `data-action="page-format" data-value="${value}" aria-label="${name}" title="${name}"` })).join('')}
    ${iconButton('Insert a block', 'plus', { attrs: 'data-action="page-format" data-value="insert"' })}
    ${button('Sketch', { glyph: 'pencil', size: 'sm', attrs: 'data-action="page-sketch"' })}
  </div>`;
}

export function renderPages(state, { pathFor, projectHref, base, savedText }) {
  const { db } = state;
  const { list, note } = openPage(state);
  if (!note) return activeProjects(db).length ? noPages() : startFirst('Pages', 'doc');
  const related = connections(db, note.id);
  const maps = db.mindmaps.filter(map => map.items.some(item => item.ref === 'note:' + note.id));
  const mapLink = map => {
    const owner = projectOf(db, map.project);
    if (!owner) return '';
    return `<a class="linked-map on-frame" href="${projectHref(owner.id, 'mindmap')}&amp;map=${encodeURIComponent(map.id)}" data-mindmap="${safe(map.id)}" data-record="${safe(owner.id)}">
      ${owner.art && db.settings.artwork ? `<img width="56" height="72" alt="" src="${projectImage(base, owner.art)}">` : icon('mindmap')}
      <span><strong>${safe(map.title || 'Untitled')}</strong><small>Mind map · ${safe(owner.name)}</small></span>${icon('upRight')}</a>`;
  };
  const folded = foldedIds(note.blocks);
  const project = projectOf(db, note.project);
  const under = item => { const pages = list.filter(entry => entry.project === item.id); return `<section><h2>${projectDot(item)}<span>${safe(item.name)}</span>${iconButton(`New page in ${item.name}`, 'plus', { size: 'sm', attrs: `data-action="new-note" data-project="${safe(item.id)}"` })}</h2>${pages.length ? `<div class="list list-plain">${pages.map(entry => pageRow(db, entry, { pathFor, current: entry === note })).join('')}</div>` : ''}</section>`; };
  const blank = note.blocks.length === 1 && note.blocks[0].type === 'text' && !note.blocks[0].text;
  return `<div class="pages"><aside class="pages-list" aria-label="Pages"><header>${state.phone ? iconButton(state.pageList ? 'Hide pages' : 'Browse pages', 'sidebar', { attrs: `data-action="page-list" aria-controls="page-list" aria-expanded="${state.pageList}"` }) : ''}<h1 tabindex="-1">Pages</h1>${button('New page', { variant: 'primary', size: 'sm', glyph: 'plus', attrs: 'data-action="new-note"' })}</header><div class="pages-scroll" id="page-list" ${state.phone && !state.pageList ? 'hidden' : ''}>${db.projects.filter(item => !item.archived || item.id === note.project).map(under).join('')}</div></aside>
    <section class="page on-paper" id="editor-${safe(note.id)}"><header class="page-bar"><nav class="crumbs" aria-label="Where this page is"><button type="button" data-action="shelf-open" data-id="${safe(note.project)}" data-value="${safe(note.folder)}">${safe(project?.name || '')}</button>${note.folder && find(db, 'files', note.folder) ? `${icon('chevron', 14)}<button type="button" data-action="shelf-open" data-id="${safe(note.project)}" data-value="${safe(note.folder)}">${safe(find(db, 'files', note.folder).name)}</button>` : ''}${icon('chevron', 14)}<span>${safe(note.title || 'Untitled')}</span></nav><span class="save-state">${savedText()}</span>${more('note', note.id, 'this page', { size: 'md' })}</header>
      <div class="page-scroll">${note.cover ? `<div class="page-cover ${note.cover}" aria-hidden="true"><i></i><i></i><i></i></div>` : ''}<form id="note-form" class="note-form" data-id="${safe(note.id)}">
        <div class="page-face">${note.icon ? `<button type="button" class="page-icon" data-popover="page-icon" data-id="${safe(note.id)}" aria-label="Change the symbol" aria-haspopup="true" aria-expanded="false">${safe(note.icon)}</button>` : ''}<span class="page-extras">${note.icon ? '' : button('Add a symbol', { size: 'sm', variant: 'ghost', glyph: 'star', attrs: `data-popover="page-icon" data-id="${safe(note.id)}" aria-expanded="false"` })}${button(note.cover ? 'Change cover' : 'Add a cover', { size: 'sm', variant: 'ghost', glyph: 'image', attrs: `data-action="page-cover" data-id="${safe(note.id)}"` })}</span></div>
        <textarea class="note-title" id="title-${safe(note.id)}" name="title" rows="1" maxlength="90" aria-label="Page title" placeholder="Untitled">${safe(note.title)}</textarea>
        <div class="note-meta"><label><span class="sr-only">Project</span>${select('project', db.projects.map(item => [item.id, item.name]), note.project, { id: `note-project-${safe(note.id)}` })}</label>${tagList(note.tags)}${button(note.tags.length ? 'Edit tags' : 'Add tags', { size: 'sm', variant: 'ghost', glyph: 'tag', attrs: `data-action="edit-tags" data-id="${safe(note.id)}"` })}</div>
        ${state.team?.user.role === 'viewer' ? '' : formatBar()}
        <div class="note-blocks">${note.blocks.map((block, index) => blockHtml(db, note, block, index, folded)).join('')}</div>
        ${blank ? `<div class="page-starts"><span>Start with</span>${Object.entries(templates).map(([key, [label, glyph]]) => button(label, { size: 'sm', glyph, attrs: `data-action="page-template" data-value="${key}"` })).join('')}</div>` : '<button type="button" class="page-end" data-action="block-last" aria-label="Write at the end"></button>'}
        ${maps.map(mapLink).join('')}
        ${related.length ? `<section class="note-links">${sectionHeader('Connected to', '', { level: 2, caption: plural(related.length, 'thing') })}<div class="list">${related.map(entry => anyRow(db, entry, { pathFor, scope: 'note-link' })).join('')}</div></section>` : ''}
      </form></div></section></div>`;
}
