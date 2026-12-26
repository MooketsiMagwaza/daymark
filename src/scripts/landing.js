import { demoDay, projects, sorted } from './data.js';
import { projectCard, taskCard } from './records.js';
import { button, card, emblem, icon, row, textLink } from './ui.js';

export function renderLanding(state, { brand, daylightScene, pathFor, base }) {
  const today = sorted(state.tasks.filter(task => !task.archived && task.date === demoDay && task.status === 'open')).slice(0, 2);
  const enter = (size = 'lg') => button('Open the demo', { variant: 'inverse', size, trailing: 'right', href: pathFor('dashboard'), attrs: 'data-route="dashboard"' });
  const step = (glyph, tone, title, note, route) => card({ title, note, tone, tag: '', surface: 'paper', size: 'md', heading: 'h3', href: pathFor(route), open: `data-route="${route}"`, html: '', glyph });
  const truth = (label, caption, glyph, tone) => row({ title: label, caption, lead: emblem(glyph, { size: 'sm', tone }) });
  const faq = (question, answer) => `<details><summary class="disclosure">${question}</summary><p>${answer}</p></details>`;
  return `<div class="landing on-daylight">
    <header class="landing-header">${brand()}<nav aria-label="Product"><a class="nav-link" href="#how">How it works</a><a class="nav-link" href="#real">What’s real</a></nav>${enter('md')}</header>
    <main id="main" tabindex="-1">
      <section class="landing-hero daylight">${daylightScene()}
        <div class="landing-copy"><h1>Give work a<br><em>place to land.</em></h1><p>Daymark keeps a small studio’s projects, issues, calendar, and notes in one place.</p>
          <div class="landing-actions">${enter()}<small>No account. Sample data. Changes stay in this browser.</small></div></div>
        <div class="card-stack">${today.map(task => taskCard(task, 'agenda')).join('')}</div>
      </section>
      <section class="landing-section" id="how"><h2 class="landing-title">Plan it, place it, and keep the context.</h2>
        <div class="card-grid">${step('calendar', 'peach', 'See the week, move the work', 'Drag an issue to a new slot. The plan updates with it.', 'timeline')}${step('doc', 'mint', 'Open the note from the message', 'Briefs, issues, and projects point to each other.', 'notes')}${step('activity', 'lilac', 'Check any number', 'Select a total to see the issues behind it.', 'dashboard')}</div></section>
      <section class="landing-section landing-pair"><div><h2 class="landing-title">Every project in one glance.</h2><p>Progress is completed issues divided by all active issues. Open the card to see which ones.</p>${textLink('See the projects', pathFor('projects'), 'data-route="projects"')}</div>${projectCard(state, projects[0], base)}</section>
      <section class="landing-section landing-pair" id="real"><div><h2 class="landing-title">What’s real in this demo.</h2><p>Daymark is a working prototype. It has no accounts or server yet, so your team cannot join you here.</p></div>
        <div class="list">${truth('Works', 'Projects, issues, timeline, notes, search, and settings', 'check', 'mint')}${truth('Simulated', 'Chat, mail, meeting rooms, and logged hours', 'spark', 'yellow')}${truth('Private', 'Nothing you type leaves this browser', 'user', 'sky')}</div></section>
      <section class="landing-section landing-pair"><h2 class="landing-title">Before you start.</h2>
        <div class="faq">${faq('Where is my data?', 'In this browser, on this device. Clearing the browser’s site data removes it.')}${faq('Can my team use it?', 'Not yet. There are no accounts, and the people you see are sample data.')}${faq('Can I start over?', 'Yes. Settings has a reset that restores the sample studio, with Undo.')}</div></section>
      <section class="landing-section landing-close"><h2 class="landing-title">Try it with the sample studio.</h2>${enter()}</section>
    </main>
    <footer class="landing-footer"><span>Daymark · A studio workspace prototype</span><a href="${base}design/">Design system</a></footer>
  </div>`;
}
