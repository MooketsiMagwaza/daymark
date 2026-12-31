// The library: every folder, page, canvas, mind map, and file, like the file manager of a computer.
// On the left where things are, in the middle what is in the open folder, on the right what is selected.
import { dateFormat, friendlyDate, icon, localDate, plural, safe } from './core.js';
import { activeProjects, connections, find, projectOf } from './data/workspace.js';
import { addressOf, endingOf, isOwn, smallOf } from './data/stored.js';
import { plain } from './markdown.js';
import { anyRow, contents, fileFacts, fileGlyph, more, projectDot, startFirst, tagList } from './records.js';
import { thumbnail } from './studio/render.js';
import { banner, button, card, emblem, empty, iconButton, pageHeader, row, sectionHeader, segments } from './ui.js';

const kindWords = { note: 'Page', design: 'Canvas', mindmap: 'Mind map', folder: 'Folder', link: 'Web link', file: 'File', project: 'Project' };
// Pages, canvases, and mind maps in the same shape as a file, so one list can hold them all.
export const docsOf = (db, project) => [['note', db.notes], ['design', db.designs], ['mindmap', db.mindmaps]].flatMap(([doc, list]) => list.filter(item => !project || item.project === project)
  .map(item => ({ id: `${doc}:${item.id}`, doc, kind: 'doc', project: item.project, parent: item.folder || '', name: item.title || 'Untitled', icon: item.icon || '', modified: item.edited || '', tags: item.tags || [], record: item })));
const glyphOf = file => file.doc ? { note: 'doc', design: 'canvas', mindmap: 'mindmap' }[file.doc] : fileGlyph(file);
const wordOf = file => kindWords[file.doc || file.kind];

export function createLibrary(state, { pathFor, base = '/' }) {
  const where = () => ({ base, team: state.team });
  // Saved items and, in the desktop app, what is really inside a linked folder.
  function tree(project) {
    const { db } = state;
    const files = [...db.files.filter(file => file.project === project.id), ...docsOf(db, project.id)];
    const known = new Set(files.map(file => file.path).filter(Boolean));
    const byName = (left, right) => Number(right.kind === 'folder') - Number(left.kind === 'folder') || left.name.localeCompare(right.name, undefined, { numeric: true });
    const line = (file, depth, extra = {}) => {
      const open = state.openFolders[file.id];
      const isFolder = file.kind === 'folder';
      return row({
        title: safe(file.name), lead: file.icon ? `<span class="doc-icon">${safe(file.icon)}</span>` : icon(glyphOf(file), 16), attrs: `data-tree="${safe(file.id)}" ${extra.disk ? `data-path="${safe(file.path)}" data-kind="${file.kind}"` : ''}`, current: state.fileId === file.id, style: `--depth:${depth}`, className: 'tree-row',
        before: isFolder ? `<button type="button" class="twist" data-action="folder" data-id="${safe(file.id)}" data-value="${safe(file.path)}" aria-expanded="${Boolean(open)}" aria-label="${open ? 'Close' : 'Open'} ${safe(file.name)}">${icon('chevron', 14)}</button>` : '<span class="twist"></span>',
        trail: `${state.missing.has(file.path) ? `${icon('alert', 14)}<span class="sr-only">Missing</span>` : ''}${file.tags?.length ? `<span class="text">${file.tags.map(tag => `#${safe(tag)}`).join(' ')}</span>` : ''}`,
        context: extra.disk ? `id="tree-${safe(file.id)}"` : `id="tree-${safe(file.id)}" data-context="${file.doc || 'file'}" data-id="${safe(file.doc ? file.id.slice(file.id.indexOf(':') + 1) : file.id)}" data-doc="${safe(file.doc ? file.id : `file:${file.id}`)}" ${file.kind === 'folder' ? `data-into="${safe(project.id)}|${safe(file.id)}"` : ''}`,
      }) + (isFolder && open ? children(file, depth + 1) : '');
    };
    const children = (folder, depth) => {
      const saved = files.filter(file => file.parent === folder.id);
      const real = (state.folders[folder.path] || []).filter(file => !known.has(file.path)).map(file => ({ ...file, id: `disk:${file.path}` }));
      const list = [...saved.map(file => [file, {}]), ...real.map(file => [file, { disk: true }])].sort(([left], [right]) => byName(left, right));
      return list.length ? list.map(([file, extra]) => line(file, depth, extra)).join('') : `<p class="tree-empty" style="--depth:${depth}">${state.folders[folder.path] === null ? 'This folder could not be read.' : 'Empty'}</p>`;
    };
    const parents = new Set(files.map(file => file.id));
    return files.filter(file => !file.parent || !parents.has(file.parent)).sort(byName).map(file => line(file, 0)).join('');
  }

  // Filled in by desktop.js or keep.js once the file has been read.
  function preview(file) {
    const { preview: shown } = state;
    if (!shown || !(shown.of ? shown.of === file.store : file.path && shown.path === file.path)) return '';
    const rest = shown.cut ? '<figcaption>The first part of the file. Open it to see the rest.</figcaption>' : '';
    if (shown.kind === 'table') return `<figure class="preview"><div class="preview-table" tabindex="0" role="region" aria-label="${safe(file.name)}"><table><thead><tr>${shown.rows[0]?.map(cell => `<th scope="col">${safe(cell)}</th>`).join('') || ''}</tr></thead><tbody>${shown.rows.slice(1).map(cells => `<tr>${cells.map(cell => `<td>${safe(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${rest}</figure>`;
    if (shown.kind === 'image') return `<figure class="preview"><img src="${safe(shown.url)}" alt="${shown.page ? `First page of ${safe(file.name)}` : safe(file.name)}"></figure>`;
    if (shown.kind === 'text') return `<figure class="preview"><pre tabindex="0" aria-label="${safe(file.name)}">${safe(shown.text)}</pre>${rest}</figure>`;
    return '';
  }

  function fileDetail() {
    const { db } = state;
    const disk = state.fileId.startsWith('disk:') ? Object.values(state.folders).flatMap(list => list || []).find(item => `disk:${item.path}` === state.fileId) : null;
    const file = disk ? { ...disk, id: state.fileId, tags: [], note: '' } : db.files.find(item => item.id === state.fileId);
    if (!file) return '';
    const id = safe(file.id);
    const related = disk ? [] : connections(db, file.id);
    const placed = !disk && db.boards.some(board => board.nodes.some(node => node.ref === file.id));
    const attrs = action => `data-action="${action}" data-id="${id}" ${disk ? `data-path="${safe(file.path)}"` : ''}`;
    const canOpen = file.kind === 'link' || (state.desktop ? file.path && !state.missing.has(file.path) : Boolean(file.store));
    const address = addressOf(file, where());
    const storage = file.store ? file.store.startsWith('sample/') ? 'A sample document that comes with Daymark' : isOwn(file) ? 'In this browser' : 'On your team’s server' : file.mode === 'kept' ? 'A copy in your Daymark folder' : file.path ? 'Linked. The original stays where it is' : file.kind === 'folder' ? 'A folder in Daymark' : 'Details only. The file itself is not here';
    return `<div class="file-head">${emblem(fileGlyph(file), { tone: 'sky' })}<div><h2>${safe(file.name)}</h2><p>${safe(fileFacts(file))}</p></div>${disk ? '' : more('file', file.id, file.name, { size: 'md' })}</div>
      ${state.missing.has(file.path) ? banner('This was moved or deleted outside Daymark.', `${button('Find it', { size: 'sm', attrs: attrs('find-moved') })}${button('Choose it', { size: 'sm', attrs: attrs('relink') })}`, { tone: 'peach' }) : ''}
      <div class="actions">${canOpen ? button('Open', { variant: 'primary', glyph: 'upRight', ...(!state.desktop && (file.url || address) ? { href: safe(file.url || address), attrs: 'target="_blank" rel="noreferrer"' } : { attrs: attrs('open-file') }) }) : ''}
        ${placed ? button('Show on board', { glyph: 'board', attrs: `data-action="project-view" data-value="board"` }) : button('Put on board', { glyph: 'board', attrs: attrs('file-to-board') })}
        ${button('Plan time for it', { glyph: 'calendar', attrs: attrs('file-task') })}</div>
      ${preview(file)}${file.tags.length ? tagList(file.tags) : ''}
      ${file.note ? `<p class="letter">${safe(file.note)}</p>` : ''}
      <dl class="facts">${file.url || file.path ? `<div><dt>${file.url ? 'Address' : 'Location'}</dt><dd class="path">${safe(file.url || file.path)}</dd></div>` : ''}${file.kind === 'link' ? '' : `<div><dt>Kept</dt><dd>${storage}</dd></div>`}</dl>
      ${related.length ? `<section>${sectionHeader('Connected to', '', { level: 3 })}<div class="list">${related.map(entry => anyRow(db, entry, { pathFor, scope: 'file-link' })).join('')}</div></section>` : ''}`;
  }


  /* ---------- The open folder ---------- */

  const folderFirst = (left, right) => Number(right.kind === 'folder') - Number(left.kind === 'folder') || left.name.localeCompare(right.name, undefined, { numeric: true });
  const pathTo = folder => { const { db } = state; const out = []; if (folder.startsWith('disk:')) { const path = folder.slice(5); const top = db.files.filter(file => file.kind === 'folder' && file.path && path.startsWith(file.path)).sort((a, b) => b.path.length - a.path.length)[0]; const rest = top ? path.slice(top.path.length).split(/[\\/]/).filter(Boolean) : [path]; let at = top?.path || ''; return [...(top ? pathTo(top.id) : []), ...rest.map(name => { at += `/${name}`; return { id: `disk:${at}`, name }; })]; } for (let at = find(db, 'files', folder); at; at = find(db, 'files', at.parent)) out.unshift(at); return out; };
  function inside(project, folder) {
    const { db } = state;
    if (folder.startsWith('disk:')) return (state.folders[folder.slice(5)] || []).map(file => ({ ...file, id: `disk:${file.path}`, disk: true, tags: [] })).sort(folderFirst);
    const files = db.files.filter(file => file.project === project);
    const folders = new Set(files.filter(file => file.kind === 'folder').map(file => file.id));
    const here = item => folder ? item.parent === folder : !folders.has(item.parent);
    const saved = [...files, ...docsOf(db, project)].filter(here);
    const known = new Set(files.map(file => file.path).filter(Boolean));
    const real = folder ? (state.folders[find(db, 'files', folder)?.path] || []).filter(file => !known.has(file.path)).map(file => ({ ...file, id: `disk:${file.path}`, disk: true, tags: [] })) : [];
    return [...saved, ...real].sort(folderFirst);
  }
  function picture(file) {
    const { db } = state;
    if (file.doc === 'design') return `<span class="doc-art" data-kind="canvas">${thumbnail(db, file.record, { prefix: `lib-${file.record.id}` })}</span>`;
    if (file.doc === 'note') return `<span class="doc-art ${file.record.cover}" data-kind="page"><i>${file.icon ? `<b>${safe(file.icon)}</b>` : ''}<strong>${safe(file.name)}</strong>${file.record.blocks.slice(0, 7).map(block => `<span data-type="${block.type}">${safe(plain(block.text).slice(0, 90))}</span>`).join('')}</i></span>`;
    if (file.doc === 'mindmap') return `<span class="doc-art" data-kind="map">${icon('mindmap', 20)}</span>`;
    if (file.kind === 'folder') { const count = file.disk ? 0 : inside(file.project, file.id).length; return `<span class="doc-art ${find(db, 'projects', file.project)?.tone || ''}" data-kind="folder"><i></i><b>${count || ''}</b></span>`; }
    const small = file.store ? smallOf(file, where()) : '';
    if (small) return `<span class="doc-art" data-kind="${endingOf(file.name) === 'pdf' ? 'pdf' : 'image'}"><img src="${safe(small)}" alt="" loading="lazy"></span>`;
    return `<span class="doc-art" data-kind="file"><i>${file.kind === 'link' ? icon('globe', 20) : `<b>${safe((file.name.match(/\.([a-z0-9]{1,5})$/i)?.[1] || 'file').toUpperCase())}</b>`}</i></span>`;
  }
  const when = file => file.modified ? friendlyDate(localDate(new Date(file.modified)), dateFormat) : '';
  const attrsOf = file => `data-shelf="${safe(file.id)}" ${file.disk ? `data-path="${safe(file.path)}"` : ''} data-kind="${file.kind}"`;
  const contextOf = (file, scope) => `id="${scope}-${safe(file.id)}" ${file.disk ? '' : `data-context="${file.doc || 'file'}" data-id="${safe(file.doc ? file.record.id : file.id)}" data-doc="${safe(file.doc ? file.id : `file:${file.id}`)}"`} ${file.kind === 'folder' && !file.disk ? `data-into="${safe(file.project)}|${safe(file.id)}"` : ''}`;
  const actionsFor = file => file.disk ? '' : more(file.doc || 'file', file.doc ? file.record.id : file.id, file.name);
  const tile = file => card({ controls: actionsFor(file), title: safe(file.name), size: 'sm', className: `doc-tile ${file.kind === 'folder' ? '' : find(state.db, 'projects', file.project)?.tone || ''}`, caption: `${wordOf(file)}${when(file) ? ` · ${when(file)}` : ''}`, media: picture(file), open: `${attrsOf(file)} aria-pressed="${state.fileId === file.id}"`, attrs: contextOf(file, 'tile') });
  const line = file => row({ after: actionsFor(file), title: safe(file.name), caption: wordOf(file), lead: icon(glyphOf(file), 16), attrs: `${attrsOf(file)} aria-pressed="${state.fileId === file.id}"`, trail: `<span class="text">${file.size ? fileFacts(file) : when(file)}</span>`, context: contextOf(file, 'line') });

  function middle(project) {
    const { db, shelf } = state;
    const term = shelf.query.trim().toLowerCase();
    const crumbs = [...(state.route === 'library' ? [{ id: '', label: 'Library', attrs: 'data-action="shelf-top"' }] : []), ...(project ? [{ label: project.name, into: `${project.id}|`, attrs: `data-action="shelf-open" data-id="${safe(project.id)}" data-value=""` }, ...pathTo(shelf.folder).map(folder => ({ label: folder.name, into: folder.id.startsWith('disk:') ? '' : `${project.id}|${folder.id}`, attrs: `data-action="shelf-open" data-id="${safe(project.id)}" data-value="${safe(folder.id)}"` }))] : [])];
    const everything = project ? [...db.files.filter(file => file.project === project.id), ...docsOf(db, project.id)] : [...db.files, ...docsOf(db, '')].filter(file => !projectOf(db, file.project)?.archived);
    const list = term ? everything.filter(file => `${file.name} ${file.tags.join(' ')}`.toLowerCase().includes(term)).sort(folderFirst) : project ? inside(project.id, shelf.folder) : [];
    const show = entries => shelf.view === 'list' ? `<div class="list">${entries.map(line).join('')}</div>` : `<div class="doc-grid">${entries.map(tile).join('')}</div>`;
    const body = term ? list.length ? show(list) : empty('Nothing has that name', 'Try fewer letters, or search everything with Ctrl K.', button('Clear', { attrs: 'data-action="shelf-clear"' }), 'search')
      : !project ? `<div class="doc-grid doc-projects">${activeProjects(db).map(item => card({ controls: more('project', item.id, item.name), title: safe(item.name), size: 'sm', tone: item.tone, className: 'doc-tile', caption: contents(db, item.id), media: `<span class="doc-art" data-kind="folder"><i></i><b>${db.files.filter(file => file.project === item.id && !file.parent).length + docsOf(db, item.id).length}</b></span>`, open: `data-action="shelf-open" data-id="${safe(item.id)}" data-value=""`, attrs: `id="shelf-${safe(item.id)}" data-into="${safe(item.id)}|" data-context="project" data-id="${safe(item.id)}"` })).join('')}</div>
        ${sectionHeader('Last changed', '', { level: 2 })}${show(everything.filter(file => file.doc && file.modified).sort((a, b) => b.modified.localeCompare(a.modified)).slice(0, 8))}`
      : list.length ? show(list) : empty(shelf.folder ? 'This folder is empty' : 'Nothing in here yet', 'Write a page, start a canvas, or bring in what you already have.', button('New', { glyph: 'plus', attrs: 'data-popover="add-doc" aria-haspopup="menu" aria-expanded="false"' }), 'folder', { steps: state.desktop ? ['Drag files in from your file manager.', 'Drag anything onto a folder to move it.'] : ['Drag files in from your computer.', 'Drag anything onto a folder to move it.'], topic: 'files' });
    return `<section class="shelf-main" aria-label="${project ? safe(project.name) : 'Library'}"><header class="shelf-bar"><nav class="crumbs" aria-label="Where you are">${crumbs.map((crumb, index) => `${index ? icon('chevron', 14) : ''}<button type="button" ${crumb.attrs} ${crumb.into ? `data-into="${safe(crumb.into)}"` : ''} ${index === crumbs.length - 1 ? 'aria-current="location"' : ''}>${safe(crumb.label)}</button>`).join('')}</nav>
        <label class="search-box shelf-find">${icon('search', 16)}<input type="search" id="shelf-find" value="${safe(shelf.query)}" placeholder="Find by name" aria-label="Find in the library" autocomplete="off"></label>${segments([['grid', 'Grid'], ['list', 'List']], shelf.view, 'shelf-view', 'Library layout')}</header>
      <div class="shelf-scroll">${body}</div></section>`;
  }

  function docDetail(id) {
    const { db } = state;
    const file = docsOf(db, '').find(entry => entry.id === id);
    if (!file) return '';
    const { record } = file;
    const related = connections(db, record.id);
    const facts = [['Kind', wordOf(file)], ['Project', projectOf(db, file.project)?.name || ''], ...(when(file) ? [['Changed', when(file)]] : []), ...(file.doc === 'design' ? [['On it', plural(record.items.length, 'thing')]] : file.doc === 'note' ? [['Length', plural(record.blocks.reduce((sum, block) => sum + block.text.split(/\s+/).filter(Boolean).length, 0), 'word')]] : [['Ideas', String(record.items.length)]])];
    return `<div class="file-head">${emblem(glyphOf(file), { tone: 'lilac' })}<div><h2>${safe(file.name)}</h2><p>${wordOf(file)}</p></div>${more(file.doc, record.id, file.name, { size: 'md' })}</div>${picture(file)}
      <div class="actions">${button('Open', { variant: 'primary', glyph: 'upRight', attrs: `data-action="doc-open" data-value="${safe(id)}"` })}${button('Move to…', { glyph: 'folder', attrs: `data-action="move-doc" data-value="${safe(id)}"` })}</div>${file.tags.length ? tagList(file.tags) : ''}
      <dl class="facts">${facts.map(([term, value]) => `<div><dt>${term}</dt><dd>${safe(value)}</dd></div>`).join('')}</dl>
      ${related.length ? `<section>${sectionHeader('Connected to', '', { level: 3 })}<div class="list">${related.map(entry => anyRow(db, entry, { pathFor, scope: 'doc-link' })).join('')}</div></section>` : ''}`;
  }
  const detail = () => { const { fileId } = state; const body = fileId ? /^(note|design|mindmap):/.test(fileId) ? docDetail(fileId) : fileDetail() : ''; return body ? `<aside class="shelf-detail" id="file-${safe(fileId)}" aria-label="Selected">${iconButton('Close details', 'close', { size: 'sm', className: 'shelf-close', attrs: 'data-action="shelf-none"' })}${body}</aside>` : ''; };

  function shelf(project) {
    const { db } = state;
    const branch = item => { const open = state.route === 'project' || (state.openFolders[item.id] ?? state.shelf.project === item.id); return `${row({ title: safe(item.name), lead: projectDot(item), attrs: `data-action="shelf-open" data-id="${safe(item.id)}" data-value=""`, current: project?.id === item.id && !state.shelf.folder, className: 'tree-row', style: '--depth:0', context: `id="branch-of-${safe(item.id)}" data-context="project" data-id="${safe(item.id)}" data-into="${safe(item.id)}|"`, before: `<button type="button" class="twist" data-action="shelf-fold" data-id="${safe(item.id)}" aria-expanded="${open}" aria-label="${open ? 'Close' : 'Open'} ${safe(item.name)}">${icon('chevron', 14)}</button>` })}${open ? `<div class="tree-under">${tree(item) || '<p class="tree-empty" style="--depth:0">Empty</p>'}</div>` : ''}`; };
    return `<div class="shelf" ${detail() ? 'data-detail' : ''}><aside class="shelf-tree" aria-label="Files"><div class="list list-plain tree" id="tree">${state.route === 'project' ? tree(project) || '<p class="tree-empty" style="--depth:0">Nothing yet</p>' : activeProjects(db).map(branch).join('')}</div></aside>${middle(project)}${detail()}</div>`;
  }
  function library() {
    const { db } = state;
    const project = activeProjects(db).find(item => item.id === state.shelf.project);
    if (!activeProjects(db).length) return `${pageHeader('Library')}${startFirst('Pages, canvases, and files', 'folder')}`;
    return `${pageHeader('Library', { caption: 'Every folder, page, canvas, and file.', actions: project ? button('New', { variant: 'primary', glyph: 'plus', attrs: 'data-popover="add-doc" aria-haspopup="menu" aria-expanded="false"' }) : '' })}${shelf(project)}`;
  }
  return { shelf, library };
}
