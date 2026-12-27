import { sorted, today } from './core.js';
import { activeProjects } from './data/workspace.js';
import { projectCard, taskCard } from './records.js';
import { lifecycle, questions } from './help-content.js';
import { renderQuestions } from './help.js';
import { button, card, emblem, row, textLink } from './ui.js';

export function renderLanding(state, { brand, daylightScene, pathFor, projectHref, base }) {
  const { db } = state;
  const agenda = sorted(db.tasks.filter(task => !task.archived && task.date === today && task.status === 'open')).slice(0, 2);
  const shown = activeProjects(db)[0];
  const enter = (size = 'lg') => button('Open the demo', { variant: 'inverse', size, trailing: 'right', href: pathFor('dashboard'), attrs: 'data-route="dashboard"' });
  const step = (glyph, title, note, view) => card({ title, note, surface: 'paper', size: 'md', heading: 'h3', glyph, ...(shown ? { href: projectHref(shown.id, view), open: `data-route="project" data-record="${shown.id}" data-view="${view}"` } : {}) });
  const fact = (label, caption, glyph, tone) => row({ title: label, caption, lead: emblem(glyph, { size: 'sm', tone }) });
  const front = questions.flatMap(group => group.items).filter(item => item.front);
  const tour = button('Take the tour', { size: 'lg', href: `${pathFor('dashboard')}?tour=1` });
  return `<div class="landing on-daylight">
    <header class="landing-header">${brand()}<nav aria-label="Product"><a class="nav-link" href="#how">How it works</a><a class="nav-link" href="#files">Your files</a><a class="nav-link" href="#questions">Questions</a></nav>${enter('md')}</header>
    <main id="main" tabindex="-1">
      <section class="landing-hero daylight">${daylightScene()}
        <div class="landing-copy"><h1 tabindex="-1">Give work a<br><em>place to land.</em></h1><p>Daymark shows everything a personal project is made of, and when you will work on it. It runs on your computer and leaves your files where they are.</p>
          <div class="landing-actions">${enter()}${tour}<small>No account. The demo stays in this browser.</small></div></div>
        <div class="card-stack">${agenda.map(task => taskCard(db, task, 'agenda')).join('')}</div>
      </section>
      <section class="landing-section" id="how"><h2 class="landing-title">Drag a file in. Connect it. Give it a day.</h2>
        <div class="card-grid">${step('folder', 'Bring in what you have', 'Link folders, files, and web pages. Nothing is moved.', 'files')}${step('board', 'Lay it out', 'Place cards on a board and draw lines between them.', 'board')}${step('calendar', 'Make time for it', 'Drop a card on a day and it is on your timeline.', 'board')}</div></section>
      <section class="landing-section" id="lifecycle"><h2 class="landing-title">From the first idea to finished.</h2>
        <div class="list">${lifecycle.map((stage, index) => row({ title: `${index + 1}. ${stage.title}`, caption: stage.text, className: 'row-wrap', lead: emblem(stage.glyph, { size: 'sm' }), href: `${pathFor('help')}?id=${stage.topic}`, attrs: `data-route="help" data-record="${stage.topic}"` })).join('')}</div></section>
      ${shown ? `<section class="landing-section landing-pair"><div><h2 class="landing-title">One place per project.</h2><p>Tasks, files, a board, notes, and a log. Progress is finished tasks divided by all tasks.</p>${textLink('See the projects', pathFor('projects'), 'data-route="projects"')}</div>${projectCard(db, shown, { base, href: projectHref })}</section>` : ''}
      <section class="landing-section landing-pair" id="files"><div><h2 class="landing-title">Your files stay yours.</h2><p>The desktop app keeps its own work as Markdown, JSON, and canvas files in a folder you choose. You can read them without Daymark.</p></div>
        <div class="list">${fact('Linked', 'Originals are never moved, renamed, or deleted', 'link', 'sky')}${fact('Readable', 'Notes open in any text editor, boards in any JSON Canvas app', 'doc', 'mint')}${fact('Private', 'No account, server, or tracking', 'user', 'lilac')}</div></section>
      <section class="landing-section landing-pair" id="questions"><div><h2 class="landing-title">Before you start.</h2>${textLink('All questions and guides', pathFor('help'), 'data-route="help"')}</div>${renderQuestions(front)}</section>
      <section class="landing-section landing-close"><h2 class="landing-title">Try it with three sample projects.</h2><div class="landing-actions">${enter()}${tour}</div></section>
    </main>
    <footer class="landing-footer"><span>Daymark · A home for personal projects</span><nav aria-label="More"><a href="${pathFor('help')}" data-route="help">Help</a><a href="${base}design/">Design system</a></nav></footer>
  </div>`;
}
