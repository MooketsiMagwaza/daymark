// A deliberate second action for deletions. The original commit still supplies Undo.
import { plural } from './core.js';
import { find, folderContents, inProject } from './data/workspace.js';
import { ask, dialogOpener, isDialogOpen, toast } from './overlays.js';
import { state, store } from './runtime.js';

const list = new Intl.ListFormat('en');
const units = { tasks: 'task', notes: 'page', files: 'file or folder', mindmaps: 'mind map', designs: 'canvas', log: 'log entry' };
function projectScope(db, id) {
  const counts = [];
  for (const table of inProject) {
    const n = db[table].filter(item => item.project === id).length;
    if (n) counts.push(table === 'files' && n > 1 ? `${n} files and folders` : table === 'log' && n > 1 ? `${n} log entries` : plural(n, units[table]));
  }
  if (db.boards.some(board => board.id === id)) counts.push('the board');
  return counts.length ? `This also deletes ${list.format(counts)}. ` : '';
}

function fileScope(db, item) {
  if (item.kind === 'folder') {
    const count = folderContents(db, item).size - 1;
    return ['Delete folder', `This removes the folder${count ? ' and ' + plural(count, 'item') + ' inside it' : ''} from Daymark. Pages, canvases and mind maps stay in the project. Originals outside Daymark are untouched.`];
  }
  if (item.kind === 'link') return ['Remove link', 'This removes the saved link from Daymark. The original stays where it is.'];
  return item.store ? ['Delete file', 'This removes the saved copy and its connections from Daymark.'] : ['Remove file', 'This removes the reference from Daymark. The original file is untouched.'];
}

function impact(table, item) {
  switch (table) {
    case 'projects': return ['Delete project', projectScope(state.db, item.id) + (item.archived ? 'Keep it archived to preserve this work.' : 'To keep the work out of sight, use Archive instead.')];
    case 'tasks': return ['Delete task', 'This removes the task and its steps. Linked files and pages stay in the project.'];
    case 'notes': return ['Delete page', 'This removes the whole page, including its blocks. Embedded items stay in the project.'];
    case 'log': return ['Delete entry', 'This removes the entry from the project log.'];
    case 'files': return fileScope(state.db, item);
    case 'mindmaps': return ['Delete mind map', 'This removes the map and all its branches. Linked items stay in the project.'];
    case 'designs': return ['Delete canvas', 'This removes the canvas and everything drawn on it. Linked items stay in the project.'];
    case 'people': return ['Remove person', 'This removes their name from all assigned tasks. The tasks stay in their projects.'];
    case 'calendars': return ['Remove calendar', 'Imported events disappear from Daymark. Your original calendar stays as it is.'];
    case 'members': return ['Remove member', 'They will lose access immediately. Their name stays on their tasks. This cannot be undone.'];
    case 'invites': return ['Revoke link', 'Anyone with this unused invitation will need a new link. This cannot be undone.'];
  }
}

// The store watcher may be waiting for this modal to close. A newer copy needs a fresh decision.
export function unchanged(db) {
  if (state.db === db && !store.changed) return true;
  toast('The workspace changed. Review the latest version and try again.');
  return false;
}

export async function confirmChange({ label, name, detail, personal = false, permanent = false }, trigger) {
  const { db, team } = state;
  const scope = team && !personal && !permanent ? ' This affects everyone on the team.' : '';
  const recovery = permanent ? '' : ' You can undo this right away.';
  const yes = await ask({ label, name, detail: detail + scope + recovery }, trigger);
  return yes && unchanged(db) && team === state.team;
}

export const afterConfirmation = (table, run, reopen) => async (control, value, id, source) => {
  const { db } = state;
  const item = table === 'invites' ? state.team?.invites.find(invite => invite.id === id) : find(db, table === 'members' ? 'people' : table, id);
  if (!item) { toast('That is no longer here.'); return; }
  const [label, detail] = impact(table, item);
  const name = table === 'invites' ? `${item.role} invitation` : item.name || item.title || item.text?.slice(0, 160) || 'Untitled';
  const fromPanel = source?.closest('#dialog[data-kind="panel"]');
  const opener = dialogOpener();
  const url = location.href;
  if (await confirmChange({ label, name, detail, personal: table === 'calendars', permanent: ['members', 'invites'].includes(table) }, source)) {
    await run(id, item);
    if (document.activeElement === document.body) document.querySelector('#main')?.focus({ preventScroll: true });
  } else if (fromPanel && reopen && !isDialogOpen() && location.href === url && db === state.db && !store.changed && find(db, table, id)) {
    reopen(item, opener);
    document.querySelector('#dialog .dialog-footer [data-popover]')?.focus({ preventScroll: true });
  }
};

export async function replaceAfterConfirmation(trigger, label, detail, replace, prepare) {
  if (state.team || state.desktop || isDialogOpen()) return;
  const { db } = state;
  const before = JSON.stringify(db);
  const name = `Current workspace · ${plural(db.projects.length, 'project')}, ${plural(db.tasks.length, 'task')}`;
  if (!await ask({ label, name, detail: detail + ' Export a copy first. Undo is only available during this session.' }, trigger)) return;
  if (!unchanged(db)) return;
  if (prepare) await prepare();
  if (!unchanged(db)) return;
  if (before !== JSON.stringify(db)) { toast('Your work changed. Review it and try again.'); return; }
  replace();
}
