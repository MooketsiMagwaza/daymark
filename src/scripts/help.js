// The Help screen, the tour, and the first steps in a new workspace. The words are in help-content.js.
import { plural, routeLabels, safe } from './core.js';
import { activeProjects } from './data/workspace.js';
import { allTopics, lifecycle, questions, topics, tour } from './help-content.js';
import { button, card, disclosure, emblem, iconButton, pageHeader, panel, row, sectionHeader, textLink } from './ui.js';

// The steps of a new workspace. Each is ticked by what is in it, so there is nothing to keep in step.
export function firstSteps(db) {
  const project = activeProjects(db)[0];
  const open = view => `data-action="open-view" data-id="${safe(project?.id)}" data-value="${view}"`;
  return [
    { done: db.projects.length > 0, title: 'Start a project', caption: 'One thing you want to make.', label: 'New project', attrs: 'data-action="new-project"' },
    { done: db.tasks.length > 0, title: 'Add a first task', caption: 'Something you could finish in one sitting.', label: 'New task', attrs: 'data-action="new"' },
    { done: db.files.length + db.notes.length > 0, title: 'Bring in a file, a link, or a page', caption: 'What you already have for it.', label: 'Open Files', attrs: open('files') },
    { done: db.boards.some(board => board.nodes.length), title: 'Put something on the board', caption: 'See the parts next to each other.', label: 'Open the board', attrs: open('board') },
    { done: db.tasks.some(task => task.status === 'done'), title: 'Finish a task', caption: 'Tick its box. Progress moves forward.', label: 'Open Tasks', attrs: open('tasks') },
    { done: db.log.some(entry => entry.kind === 'note'), title: 'Write what happened', caption: 'One sentence in the log.', label: 'Open the log', attrs: open('log') },
  ];
}
export const showsFirstSteps = db => db.settings.guide && !firstSteps(db).every(step => step.done);

export function renderFirstSteps(db) {
  const steps = firstSteps(db);
  const next = steps.find(step => !step.done);
  const count = steps.filter(step => step.done).length;
  return card({
    title: 'Get started', surface: 'paper', size: 'md', heading: 'h2', overline: `${count} of ${steps.length} done`, controls: iconButton('Hide the first steps', 'close', { size: 'sm', attrs: 'data-action="hide-guide"' }),
    html: `<ol class="guide">${steps.map((step, index) => `<li ${step.done ? 'data-done' : ''} ${step === next ? 'aria-current="step"' : ''}>${emblem(step.done ? 'check' : '', { size: 'sm', text: step.done ? '' : index + 1 })}<span><strong>${step.title}</strong>${step.done ? '<span class="sr-only">Done</span>' : `<small>${step.caption}</small>`}</span>${step === next ? button(step.label, { variant: 'primary', attrs: step.attrs }) : ''}</li>`).join('')}</ol>`,
  });
}

/* ---------- Tour ---------- */

// A tour needs an open project. Its empty views can still teach the next action.
export const tourSteps = db => activeProjects(db).length ? tour : [];
export function renderTour(state) {
  const steps = tourSteps(state.db);
  const stop = steps[state.tour];
  if (!stop) return '';
  const step = state.phone && stop.phone ? { ...stop, ...stop.phone } : stop;
  const last = state.tour === steps.length - 1;
  const start = last && !state.desktop && !state.team ? button(state.fresh ? 'Start my own' : 'New project', { attrs: 'data-action="start-own"' }) : '';
  return `<section class="tour" id="tour" data-corner="${step.corner || 'bottom'}" aria-labelledby="tour-title"><p class="tour-count">Tour · ${state.tour + 1} of ${steps.length}</p>${iconButton('End the tour', 'close', { size: 'sm', attrs: 'data-action="tour-end"' })}
    <h2 id="tour-title" tabindex="-1">${step.title}</h2><p>${step.text}</p>${step.tryIt ? `<p class="tour-try"><strong>Try it.</strong> ${step.tryIt}</p>` : ''}
    <div class="tour-actions">${state.tour ? button('Back', { attrs: 'data-action="tour" data-value="-1"' }) : ''}${start}${last ? button('Finish the tour', { variant: 'primary', attrs: 'data-action="tour-end"' }) : button('Next', { variant: 'primary', trailing: 'right', attrs: 'data-action="tour" data-value="1"' })}</div></section>`;
}

/* ---------- Help ---------- */

export function renderQuestions(list) {
  return `<div class="faq">${list.map(({ q, a }) => disclosure(q, `<p>${a}</p>`)).join('')}</div>`;
}

export function renderHelp(state, { pathFor, projectHref }) {
  const project = activeProjects(state.db)[0];
  const link = ({ where, title }) => {
    if (!where) return '';
    const [route, view] = where;
    if (route !== 'project') return textLink(`Open ${routeLabels[route]}`, pathFor(route), `data-route="${route}"`);
    return project ? textLink(`Open ${({ board: 'a board', mindmap: 'a mind map', files: 'a project’s files' })[view]}`, projectHref(project.id, view), `data-route="project" data-record="${safe(project.id)}" data-view="${view}"`) : '';
  };
  const topic = item => disclosure(item.title, `<p>${item.text}</p><ol class="steps-list">${item.steps.map(step => `<li>${step}</li>`).join('')}</ol>${item.more ? `<p>${item.more}</p>` : ''}${link(item)}`, { id: `help-${item.id}`, open: state.topic === item.id });
  const stage = (item, index) => row({ title: `${index + 1}. ${item.title}`, caption: item.text, className: 'row-wrap', lead: emblem(item.glyph, { size: 'sm' }), attrs: `data-action="help" data-value="${item.topic}"` });
  return `${pageHeader('Help', { caption: `${plural(allTopics.length, 'topic')} and ${plural(questions.flatMap(group => group.items).length, 'question')}. Search finds them too.`, actions: tourSteps(state.db).length ? button('Take the tour', { variant: 'primary', glyph: 'spark', attrs: 'data-action="tour" data-value="start"' }) : button('New project', { variant: 'primary', glyph: 'plus', attrs: 'data-action="new-project"' }) })}
    <div class="screen-scroll"><div class="settings help">
      ${panel('A project, start to finish', `<div class="list list-plain">${lifecycle.map(stage).join('')}</div>`)}
      ${topics.map(group => panel(group.group, `<div class="faq">${group.items.map(topic).join('')}</div>`)).join('')}
      ${sectionHeader('Questions', '', { id: 'questions' })}
      ${questions.map(group => panel(group.group, renderQuestions(group.items))).join('')}
      ${panel('Keyboard', row({ title: 'See every shortcut', caption: 'Or press ? on any screen', lead: emblem('keyboard', { size: 'sm' }), attrs: 'data-action="shortcuts"' }))}
    </div></div>`;
}
