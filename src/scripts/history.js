// A team page can be restored as an ordinary, undoable edit. Keep its current project and folder.
import { safe } from './core.js';
import { find } from './data/workspace.js';
import { same } from './data/patch.js';
import { closeDialog, isDialogOpen, openDialog, toast } from './overlays.js';
import { commit, isViewer, state } from './runtime.js';
import { ask } from './team.js';
import { button, row } from './ui.js';

let preview;
document.querySelector('#dialog').addEventListener('close', () => { preview = null; });
const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'medium' });
async function history(id, query, show, trigger) {
  const team = state.team;
  if (!team) return;
  if (team.status !== 'saved') { toast('Wait for your changes to save before opening history.'); return; }
  const loading = 'Loading page history…';
  openDialog({ title: 'Page history', kind: 'panel', body: `<p role="status">${loading}</p>` }, trigger);
  const pending = document.querySelector('#dialog [role="status"]');
  try {
    const result = await ask('GET', `/api/history?id=${encodeURIComponent(id)}${query}`);
    if (team === state.team && pending?.isConnected && isDialogOpen()) show(result);
  } catch (error) { if (pending?.isConnected) pending.textContent = error.message; }
}

export const historyCommands = {
  'page-history'(control, before, id, source) {
    preview = null;
    return history(id, before ? `&before=${before}` : '', ({ versions, more, current }) => {
      const list = versions.map(version => {
        const author = find(state.db, 'people', version.author)?.name || 'Earlier version';
        const label = version.rev === current ? 'Current · ' : '';
        return row({ title: label + safe(version.title || 'Untitled'), caption: `${safe(author)} · ${date.format(version.at)}`, attrs: `data-action="page-version" data-id="${safe(id)}" data-value="${version.rev}"` });
      }).join('');
      const footer = more ? button('Earlier versions', { attrs: `data-action="page-history" data-id="${safe(id)}" data-value="${versions.at(-1).rev}"` }) : '';
      openDialog({ kind: 'panel', title: 'Page history', kicker: 'Last 90 days', body: list || '<p>No versions saved yet.</p>', footer });
    }, source);
  },
  'page-version'(control, rev, id) {
    return history(id, `&rev=${rev}`, ({ page, current }) => {
      preview = { page, original: structuredClone(find(state.db, 'notes', id)), team: state.team };
      const back = button('History', { attrs: `data-action="page-history" data-id="${safe(id)}"` });
      const restore = isViewer() || current === Number(rev) ? '' : button('Restore version', { variant: 'primary', attrs: 'data-action="restore-page"' });
      const blocks = page.blocks.map(block => `<p>${safe(block.text || block.type)}</p>`).join('');
      openDialog({ kind: 'panel', title: safe(page.title || 'Untitled'), kicker: `Revision ${rev} · Text preview`, body: blocks, footer: back + restore });
    });
  },
  'restore-page'() {
    if (!preview || preview.team !== state.team || isViewer()) return;
    const { page, original } = preview;
    const note = find(state.db, 'notes', page.id);
    if (!note || !same(note, original) || state.team.status !== 'saved') { toast('The page changed. Reopen history to review it.'); return; }
    closeDialog();
    const { title, cover, icon, tags, blocks } = page;
    commit('Page restored', () => Object.assign(note, { title, cover, icon, tags, blocks, edited: new Date().toISOString() }));
    preview = null;
  },
};
