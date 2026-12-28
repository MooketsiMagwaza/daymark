// Files dragged in from the file manager. The desktop app hears about them from the shell, with real paths;
// a browser only learns their names and sizes, so the demo keeps those.
import { projectOf } from './data/workspace.js';
import { toast } from './overlays.js';
import { state } from './runtime.js';
import { addPicture, toCanvas } from './studio/edit.js';

let over = null;
const mark = target => { if (over === target) return; over?.classList.remove('is-drop-target'); over = target; over?.classList.add('is-drop-target'); };

// A project's name in the sidebar, its card, or anywhere on its own page.
function targetAt(x, y) {
  const element = document.elementFromPoint(x, y);
  const named = element?.closest('[data-route="project"][data-record], .card[data-context="project"]');
  const id = named?.dataset.record || named?.dataset.id;
  if (id && projectOf(state.db, id)) return { element: named, project: id };
  if (state.route === 'library' && projectOf(state.db, state.shelf.project)) return { element: document.querySelector('.shelf-main'), project: state.shelf.project };
  if (state.route === 'canvas' && element?.closest('#studio-stage')) return { element: document.querySelector('#studio'), project: '' };
  if (state.route === 'project' && projectOf(state.db, state.projectId)) return { element: document.querySelector('#main'), project: state.projectId, onBoard: Boolean(element?.closest('.board-scroll')) };
  return { element: null, project: '' };
}

export function setupDrop({ add, listen }) {
  const drop = (entries, x, y) => {
    const { project, onBoard } = targetAt(x, y);
    mark(null);
    if (!entries.length) return;
    if (!project) { toast('Drop files on a project, or open one first'); return; }
    add(entries, project, onBoard ? { x, y } : null);
  };
  if (listen) {
    listen({ over: (x, y) => mark(targetAt(x, y).element), leave: () => mark(null), drop });
    return;
  }
  const hasFiles = event => event.dataTransfer?.types.includes('Files');
  document.addEventListener('dragover', event => { if (!hasFiles(event)) return; event.preventDefault(); const { element } = targetAt(event.clientX, event.clientY); event.dataTransfer.dropEffect = element ? 'copy' : 'none'; mark(element); });
  document.addEventListener('dragleave', event => { if (!event.relatedTarget) mark(null); });
  // Without this the browser would leave Daymark and open the file.
  document.addEventListener('drop', event => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    const onCanvas = event.target.closest?.('#studio-stage');
    if (onCanvas) { mark(null); [...event.dataTransfer.files].forEach((file, index) => addPicture(file, (({ x, y }) => ({ x: x + index * 24, y: y + index * 24 }))(toCanvas(event.clientX, event.clientY)))); return; }
    const entries = [...event.dataTransfer.items].filter(item => item.kind === 'file').map(item => {
      const file = item.getAsFile();
      return item.webkitGetAsEntry?.()?.isDirectory ? { name: file?.name || 'Folder', kind: 'folder' } : file && { name: file.name, kind: 'file', size: file.size, modified: new Date(file.lastModified).toISOString() };
    }).filter(Boolean);
    drop(entries, event.clientX, event.clientY);
  });
}
