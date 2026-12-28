// The product home. The page is one day: it opens in the morning, follows one task to done, and ends on the same hills at night.
// landing-motion.js moves it. Without that, everything is still readable. Why it looks like this: docs/research/LANDING.md.
import { icon, safe } from './core.js';
import { createSample } from './data/seed.js';
import { projectStats } from './records.js';
import { questions } from './help-content.js';
import { renderQuestions } from './help.js';
import { button, card, chip, textLink } from './ui.js';

// The page describes the sample, never the visitor's own projects.
const sample = createSample();
const objects = { portfolio: ['project-launch', 560, 542], zine: ['project-design', 560, 428], timer: ['project-ops', 534, 582] };

const statement = 'The files are in a folder. The notes are in an app. The dates are in a calendar. *The plan is in your head.*';

const chapters = [
  ['It starts scattered.', 'A file in Downloads. A note somewhere. A tab you never close. A plan you keep in your head.'],
  ['Bring it in.', 'Link the files, pages, and notes you already have. The originals stay exactly where they are.'],
  ['Connect it.', 'Lay everything on a board. Draw a line between the things that belong together.'],
  ['Give it a day.', 'Drop the task on Wednesday. It has a time now, and it is on your calendar.'],
  ['Finish it.', 'Tick it off. Everyone sees it move, and the log remembers why.'],
];

const lines = {
  portfolio: 'Wireframes, three case studies, and a test version online by Wednesday.',
  zine: 'Fourteen scans, two cover ideas, and one print shop to call back.',
  timer: 'A parts list, a wiring plan, and a dial that drifts one second an hour.',
};

const screens = [
  ['today', 900, 'It opens on one thing', 'What to do next, and the place to do it. Below it: the rest of the day, what needs someone, and who is on what.'],
  ['timeline', 900, 'A week of things you recognise', 'A call shows its people, a design its picture, a task its steps. Drag one to move it, and your team sees it move.'],
  ['canvas', 900, 'A canvas to draw on', 'Screens, flows, sticky notes, and ink. Put a live task on it, then show it as slides.'],
  ['page', 900, 'Pages made of blocks', 'Type / for anything. Two brackets link one page to another, and the link goes both ways.'],
  ['library', 900, 'One library', 'Every folder, page, canvas, and file, like the file manager on your computer.'],
  ['board', 900, 'A board for each project', 'You arrange it. Tasks, pages, files, and loose thoughts, with lines between them.'],
  ['mindmap', 900, 'Ideas that arrange themselves', 'Type what comes to mind. Turn the branches worth keeping into tasks.'],
];

const files = [
  ['Your folder/', '', 0], ['Garden shed/', 'one folder for each project', 1], ['project.json', 'details, tasks, links', 2], ['notes/Plan.md', 'plain Markdown', 2], ['mindmaps/Ideas.md', 'ideas, as a list', 2], ['canvases/Layout.json', 'every shape and line', 2],
  ['board.canvas', 'opens in other canvas apps', 2], ['log.json', 'what happened, and when', 2], ['.daymark/trash/', 'earlier versions, kept', 1],
];

const without = [
  ['account to try it', 'The demo stays in your browser.'], ['company in between', 'Your team runs its own server.'], ['tracking', 'Nobody counts what you do.'],
  ['AI', 'It does not read, sort, or write for you.'], ['reminders', 'Late work is listed, quietly.'],
];

const words = text => { let strong = false; const list = text.split(' '); return list.map((word, index) => { if (word.startsWith('*')) strong = true; const html = `<span style="--i:${index}" ${strong ? 'data-strong' : ''}>${safe(word.replaceAll('*', ''))}</span>`; return html; }).join(' '); };

export function renderLanding(state, { brand, pathFor, projectHref, base }) {
  const toDemo = 'data-route="dashboard"';
  const enter = (size = 'lg') => button('Open the demo', { variant: 'inverse', size, trailing: 'right', href: pathFor('dashboard'), attrs: toDemo });
  const tour = button('Take the tour', { size: 'lg', href: `${pathFor('dashboard')}?tour=1` });
  const picture = (name, width, height, attrs = 'loading="lazy"') => `<img src="${base}assets/${name}.webp" width="${width}" height="${height}" alt="" ${attrs}>`;
  const object = id => picture(...objects[id], 'fetchpriority="high"');
  const front = questions.flatMap(group => group.items).filter(item => item.front);
  const piece = (name, label, options) => `<div class="piece" data-piece="${name}"><span class="piece-from">${label}</span>${card({ size: 'sm', surface: 'paper', ...options })}</div>`;

  return `<div class="landing on-daylight" data-landing>
    <header class="landing-header">${brand()}<nav aria-label="Product"><a class="nav-link" href="#how">How it works</a><a class="nav-link" href="#film">Film</a><a class="nav-link" href="#screens">Screens</a><a class="nav-link" href="#files">Your files</a><a class="nav-link" href="#questions">Questions</a></nav>${state.served ? `<a class="nav-link landing-signin" href="${pathFor('signin')}">Sign in</a>` : ''}<time class="landing-clock" aria-hidden="true">6:40 AM</time>${enter('md')}</header>
    <main id="main" tabindex="-1">
      <section class="landing-hero" data-progress>
        <h1 tabindex="-1"><span>Give work a</span> <em>place to land.</em></h1>
        <div class="landing-intro"><p>A home for the things you make together. Open it, and it shows the one thing to do next.</p><div class="landing-actions">${enter()}${tour}</div></div>
        <div class="landing-field" aria-hidden="true"><i class="landing-sun"></i>${['zine', 'portfolio', 'timer'].map(id => `<div class="landing-object" data-object="${id}">${object(id)}</div>`).join('')}</div>
      </section>

      <section class="landing-statement" data-progress><p style="--count:${statement.split(' ').length}">${words(statement)}</p></section>

      <section class="story on-paper" id="how" data-step="0" aria-label="How it works">
        <div class="story-text">${chapters.map(([title, text], index) => `<div class="story-chapter" data-chapter="${index}"><div><h2>${title}</h2><p>${text}</p></div></div>`).join('')}</div>
        <div class="story-stage" aria-hidden="true"><div class="story-table">
          <svg class="story-lines" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M36 25C46 25 44 47 54 47"/><path d="M36 47H54"/><path d="M36 69C46 69 44 47 54 47"/></svg>
          <div class="story-week">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(name => `<span>${name}</span>`).join('')}</div>
          ${piece('file', 'Downloads', { title: 'wireframes.pdf', glyph: 'file', overline: 'File' })}
          ${piece('note', 'A notes app', { title: 'What this site is for', glyph: 'doc', overline: 'Note' })}
          ${piece('link', 'Tab 23', { title: 'Homepage design file', glyph: 'globe', overline: 'Web link' })}
          ${piece('task', 'In your head', { title: 'Settle the homepage layout', glyph: 'design', overline: '<b data-when="undated">Task</b><b data-when="dated">Wed · 9:30 AM</b>', surface: 'tone', tone: 'peach', html: `<ul class="story-checks">${['Look at it on a phone', 'Ask one friend', 'Choose'].map(step => `<li><i>${icon('check', 14)}</i>${step}</li>`).join('')}</ul>` })}
          <div class="story-done">${icon('check', 20)}<span>Done, Wednesday</span></div>
        </div></div>
      </section>

      <section class="bands" id="projects" aria-label="Three sample projects">
        ${sample.projects.map(project => { const { completed, tasks } = projectStats(sample, project.id); return `<article class="band ${project.tone}"><div class="band-text"><h2>${safe(project.name)}</h2><p>${lines[project.id]}</p><div class="band-foot">${chip(`${completed} of ${tasks.length} tasks done`)}${textLink('Look inside', projectHref(project.id), `data-route="project" data-record="${project.id}"`)}</div></div>${picture(...objects[project.id])}</article>`; }).join('')}
      </section>

      <section class="landing-film" id="film" aria-labelledby="film-title"><h2 class="landing-title" id="film-title">One shed,<br><em>start to finish.</em></h2>
        <video controls preload="none" playsinline width="1280" height="800" poster="${base}assets/film/walkthrough.webp" aria-label="Narrated walkthrough of Daymark"><source src="${base}assets/film/walkthrough.mp4" type="video/mp4"><track kind="captions" srclang="en" label="English" src="${base}assets/film/walkthrough.vtt"></video>
        <p>The real app, from the first idea to the last entry. The voice is synthetic. ${textLink('Read it instead', `${base}docs/walkthrough/`, '')}</p></section>

      <section class="landing-screens" id="screens"><h2 class="landing-title">Then sit down<br><em>and do the work.</em></h2>
        ${screens.map(([name, height, title, text]) => `<figure data-screen="${name}"><img src="${base}assets/screens/${name}.webp" width="1440" height="${height}" alt="${title}, in the Daymark app" loading="lazy"><figcaption><h3>${title}</h3><p>${text}</p></figcaption></figure>`).join('')}</section>

      <section class="landing-files on-paper" id="files"><div><h2 class="landing-title">Your files<br><em>stay yours.</em></h2><p>The desktop app writes ordinary files in a folder you choose. Read them without Daymark. Copy the folder and you have a backup. A team keeps everything in one file on its own server. What you link is never moved, renamed, or deleted.</p></div>
        <ul class="file-tree" aria-label="What Daymark keeps in your folder">${files.map(([name, note, level]) => `<li style="--level:${level}">${icon(name.endsWith('/') ? 'folder' : 'file', 20)}<code>${name}</code>${note ? `<span>${note}</span>` : ''}</li>`).join('')}</ul></section>

      <section class="landing-without" aria-label="What Daymark leaves out"><ul>${without.map(([thing, note]) => `<li><strong>No ${thing}</strong><span>${note}</span></li>`).join('')}</ul></section>

      <div class="landing-evening">
        <section class="landing-questions" id="questions"><div><h2 class="landing-title">Before<br><em>you start.</em></h2>${textLink('All questions and guides', pathFor('help'), 'data-route="help"')}</div>${renderQuestions(front)}</section>
        <section class="landing-close" data-progress><h2>Good night.<br><em>It will be here in the morning.</em></h2><div class="landing-actions">${button('Open the demo', { variant: 'primary', size: 'lg', trailing: 'right', href: pathFor('dashboard'), attrs: toDemo })}${tour}</div>
          <div class="landing-field" aria-hidden="true"><i class="landing-moon"></i>${['zine', 'portfolio', 'timer'].map(id => `<div class="landing-object" data-object="${id}">${picture(...objects[id])}</div>`).join('')}</div></section>
        <footer class="landing-footer"><p>Daymark is a portfolio project. Free and open source.</p>
          <nav aria-label="Product pages"><strong>Use it</strong><a href="${pathFor('dashboard')}" ${toDemo}>Demo</a><a href="${pathFor('help')}" data-route="help">Help</a><a href="${pathFor('help')}#questions" data-route="help">Questions</a></nav>
          <nav aria-label="How it is built"><strong>See how it is built</strong><a href="${base}docs/">Build docs</a><a href="${base}design/">Design system</a><a href="${base}docs/changelog/">Changelog</a></nav></footer>
      </div>
    </main>
  </div>`;
}
