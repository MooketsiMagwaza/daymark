// Screens other than the timeline. Each one arranges components; none defines its own.
import { activityData, addDays, colorModes, demoDay, friendlyDate, friendlyTime, palettes, projects, safe, sorted, types } from './data.js';
import { channels } from './suite-data.js';
import { projectCard, projectOf, relatedLinks, taskCard, taskRow } from './records.js';
import { formatDuration } from './parse.js';
import { avatar, button, card, chip, empty, field, icon, iconButton, input, pageHeader, panel, people, row, sectionHeader, segments, select, textLink, toggle, toolbar } from './ui.js';

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const sum = (values, index) => values.reduce((total, entry) => total + entry[index], 0);

export function createScreens(state, { pathFor, base }) {
  const routeAttrs = (route, id) => `data-route="${route}"${id ? ` data-record="${safe(id)}"` : ''}`;
  const recordHref = (route, id) => `${pathFor(route)}?id=${encodeURIComponent(id)}`;
  const createButton = (label, action = 'new') => button(label, { variant: 'primary', glyph: 'plus', attrs: `data-action="${action}"` });
  const more = (kind, id, label) => iconButton(label, 'more', { attrs: `data-popover="${kind}" data-id="${safe(id)}" aria-haspopup="menu" aria-expanded="false"` });

  function dashboard() {
    const isWeek = state.period === 'week';
    const range = state.tasks.filter(task => !task.archived && task.date && (isWeek ? task.date >= demoDay && task.date <= addDays(demoDay, 6) : task.date === demoDay));
    const open = sorted(range.filter(task => task.status === 'open'));
    const focus = isWeek ? sum(activityData.current, 0) : activityData.current[0][0];
    const goal = isWeek ? 36 : 5;
    const lastWeek = sum(activityData.previous, 0);
    const featured = projects[0];
    const stat = (metric, value, label) => `<button type="button" data-metric="${metric}"><strong class="stat-value">${value}</strong><span class="stat-label">${label}</span></button>`;
    return `<header class="page-header overview-header"><div><p>${friendlyDate(demoDay)} · Sample week</p><h1 class="greeting">Hi, ${safe(state.preferences.name.split(/\s+/)[0])}.</h1></div>
        <div class="page-actions">${segments([['today', 'Today'], ['week', 'This week']], state.period, 'period', 'Overview period')}</div></header>
      <div class="overview">
        <section aria-label="Focus and priorities">
          <button class="figure" type="button" data-metric="focus-goal"><strong>${Math.round(focus * 100 / goal)}%</strong><span>${isWeek ? 'Weekly' : 'Daily'} focus goal</span><small>${focus} of ${goal} hours logged</small></button>
          ${card({ title: 'Workspace pulse', surface: 'tone', size: 'sm', tone: 'yellow', heading: 'h2', html: `<div class="stats">${stat('overview-open', open.length, 'Open')}${stat('overview-done', range.length - open.length, 'Done')}${stat('focus-goal', `${focus}h`, 'Focused')}</div>` })}
          ${card({ title: safe(featured.name), surface: 'glass', size: 'sm', overline: 'Pinned project', glyph: 'spark', open: `data-project-detail="${safe(featured.name)}"` })}
        </section>
        <section aria-labelledby="agenda-title">${sectionHeader(isWeek ? 'This week’s agenda' : 'Today’s agenda', textLink('Timeline', pathFor('timeline'), 'data-route="timeline"'), { id: 'agenda-title' })}
          <div class="card-stack">${open.length ? open.slice(0, 3).map(task => taskCard(task, 'agenda', { showDate: isWeek })).join('') : empty('A clear agenda', 'Add an issue to give this time a plan.', button('Add an issue', { attrs: 'data-action="new"' }), 'calendar')}</div>
          ${open.length > 3 ? textLink(`${open.length - 3} more on the timeline`, pathFor('timeline'), 'data-route="timeline"') : ''}
        </section>
        <section aria-labelledby="quick-title">${sectionHeader('Quick actions', '', { id: 'quick-title' })}
          <div class="list list-plain">
            ${row({ title: 'Create an issue', caption: 'Add work with or without a date', lead: icon('plus', 16), attrs: 'data-action="new"' })}
            ${row({ title: 'Find work', caption: 'Search issues, notes, and pages', lead: icon('search', 16), attrs: 'data-action="search"' })}
            ${row({ title: 'Open the timeline', caption: 'See the full week', lead: icon('calendar', 16), href: pathFor('timeline'), attrs: 'data-route="timeline"' })}
          </div>
          ${card({ title: `${lastWeek}h focused`, surface: 'glass', size: 'sm', overline: 'Last week', open: 'data-metric="overview-focus"', html: `<span class="mini-chart" aria-hidden="true">${activityData.previous.map(([hours]) => `<i style="--bar:${hours}"></i>`).join('')}</span>` })}
        </section>
      </div>`;
  }

  function projectsPage() {
    return `${pageHeader('Projects', { caption: 'Owners, progress, issues, and notes for each project.' })}<div class="project-deck">${projects.map(project => projectCard(state, project, base)).join('')}</div>`;
  }

  function tasksPage() {
    const tasks = sorted(state.tasks.filter(task => !task.archived && (!state.project || task.project === state.project) && (state.filter === 'all' || task.status === state.filter)));
    const filtered = state.project || state.filter !== 'all';
    return `${pageHeader(state.project ? safe(state.project) : 'Issues', { caption: `${tasks.length} ${tasks.length === 1 ? 'issue' : 'issues'}`, actions: createButton('New issue') })}
      ${toolbar(`${segments([['all', 'All'], ['open', 'Open'], ['done', 'Done']], state.filter, 'filter', 'Issue status')}
        <label><span class="sr-only">Project</span>${select('project', [['', 'All projects'], ...projects.map(item => [item.name, item.name])], state.project, { id: 'project-filter', attrs: 'data-change="project"' })}</label>`,
        segments([['list', 'List'], ['cards', 'Cards']], state.issueMode, 'issue-mode', 'Issue layout'))}
      ${!tasks.length ? empty('No issues here', filtered ? 'Nothing matches these filters.' : 'Create the first issue for this workspace.', filtered ? button('Clear filters', { attrs: 'data-action="clear-filters"' }) : createButton('New issue'))
        : state.issueMode === 'list' ? `<section class="list" aria-label="Issues">${tasks.map(task => taskRow(task, { check: true })).join('')}</section>`
          : `<section class="card-grid" aria-label="Issues">${tasks.map(task => taskCard(task, 'board')).join('')}</section>`}`;
  }

  function split(label, head, rows, main, mainClass = '', mainId = '') {
    return `<div class="split"><aside class="split-list" aria-label="${label}">${head}<div class="list list-plain">${rows}</div></aside><section class="split-main ${mainClass}" ${mainId ? `id="${mainId}"` : ''}>${main}</section></div>`;
  }

  function notesPage() {
    const { notes } = state.suite;
    const note = notes.find(item => item.id === state.noteId) || notes[0];
    const rows = notes.map(item => row({ title: safe(item.title || 'Untitled'), caption: safe(item.project), lead: icon('doc', 16), href: recordHref('notes', item.id), attrs: routeAttrs('notes', item.id), current: item.id === note?.id, context: `id="note-${safe(item.id)}" data-context="note" data-id="${safe(item.id)}"` })).join('');
    const names = { check: 'Checklist item', heading: 'Heading', text: 'Paragraph' };
    const editor = note ? `<form id="note-form" class="note-form" data-id="${safe(note.id)}">
        <div class="note-meta"><label><span class="sr-only">Project</span>${select('project', projects.map(item => [item.name, item.name]), note.project, { id: `note-project-${safe(note.id)}` })}</label><span class="save-state">Saved in this browser</span>${more('note', note.id, 'Note actions')}</div>
        <textarea class="note-title" id="title-${safe(note.id)}" name="title" rows="1" maxlength="90" aria-label="Note title" placeholder="Untitled">${safe(note.title)}</textarea>
        <div class="note-blocks">${note.blocks.map((block, index) => `<div class="note-block note-${block.type}">${block.type === 'check' ? `<input type="checkbox" name="done-${index}" aria-label="Complete item ${index + 1}" ${block.done ? 'checked' : ''}>` : ''}
          <textarea id="block-${safe(note.id)}-${index}" name="block-${index}" data-block="${index}" rows="1" maxlength="2600" aria-label="${names[block.type]} ${index + 1}" placeholder="Write something">${safe(block.text)}</textarea></div>`).join('')}</div>
        <div class="note-tools">${['text', 'heading', 'check'].map(type => button(names[type], { size: 'sm', glyph: 'plus', attrs: `data-action="note-block" data-value="${type}"` })).join('')}</div>
      </form>` : empty('No notes yet', 'Write a brief, a decision, or a meeting record.', createButton('New note', 'new-note'), 'doc');
    return `${pageHeader('Notes', { caption: 'Briefs and meeting notes.', actions: createButton('New note', 'new-note') })}${split('Notes', '', rows, editor, 'on-paper', note ? `editor-${safe(note.id)}` : '')}`;
  }

  function chatPage() {
    const channel = channels.find(item => item.id === state.channel) || channels[0];
    const { messages } = state.suite;
    const rows = channels.map(item => row({ title: item.name, lead: '#', href: recordHref('chat', item.id), attrs: routeAttrs('chat', item.id), current: item === channel })).join('');
    const log = messages.filter(item => item.channel === channel.id && !item.parent).map(message => {
      const replies = messages.filter(reply => reply.parent === message.id).length;
      return `<article class="message" id="message-${safe(message.id)}" data-context="message" data-id="${safe(message.id)}">${avatar(message.initials)}<div><header><strong>${safe(message.author)}</strong><time>${safe(message.time)}</time></header><p>${safe(message.text)}</p>${relatedLinks(message, pathFor)}</div>
        ${button(replies ? `${replies} ${replies === 1 ? 'reply' : 'replies'}` : 'Reply', { size: 'sm', variant: 'ghost', glyph: 'chat', attrs: `data-record-detail="message" data-id="${safe(message.id)}"` })}</article>`;
    }).join('');
    const draft = state.drafts[`chat-form:${channel.id}`]?.text || '';
    return `${pageHeader('Chat', { caption: 'Simulated conversations. Posts stay in this browser.' })}${split('Channels', '', rows, `${sectionHeader(`# ${channel.name}`, '', { caption: channel.topic })}
      <div class="messages" id="log-${channel.id}">${log}</div>
      <form id="chat-form" data-id="${channel.id}" class="composer"><textarea class="input" id="compose-${channel.id}" name="text" rows="1" maxlength="1400" aria-label="Message ${channel.name}" placeholder="Message #${channel.name}">${safe(draft)}</textarea>${button('Send', { variant: 'primary', glyph: 'plane', type: 'submit' })}</form>`, '', `channel-${channel.id}`)}`;
  }

  function mailPage() {
    const mail = state.suite.mail.filter(item => item.folder === state.mailFolder);
    const active = mail.find(item => item.id === state.mailId) || mail[0];
    const unread = state.suite.mail.filter(item => item.folder === 'inbox' && !item.read).length;
    const rows = mail.map(item => row({ title: safe(item.subject), caption: `${safe(item.person)} · ${safe(item.time)}`, lead: avatar(item.initials), trail: item.read ? '' : '<span class="dot sky"></span><span class="sr-only">Unread</span>', href: recordHref('mail', item.id), attrs: routeAttrs('mail', item.id), current: item.id === active?.id, context: `id="mail-${safe(item.id)}" data-context="mail" data-id="${safe(item.id)}"` })).join('');
    const letter = active ? `${sectionHeader(safe(active.subject), more('mail', active.id, 'Message actions'), { caption: `${active.folder === 'outbox' ? 'To' : 'From'} ${safe(active.person)} · ${safe(active.time)}` })}
      <p class="letter">${safe(active.body)}</p>${relatedLinks(active, pathFor)}
      ${active.folder === 'inbox' ? `<div class="actions">${button('Reply', { variant: 'primary', attrs: `data-action="compose-mail" data-id="${safe(active.id)}"` })}</div>` : ''}` : empty('Nothing here yet', 'Messages you write in the demo appear in the outbox.', '', 'mail');
    return `${pageHeader('Mail', { caption: 'Simulated inbox. Nothing is sent.', actions: createButton('New message', 'compose-mail') })}${split('Mailbox', segments([['inbox', unread ? `Inbox ${unread}` : 'Inbox'], ['outbox', 'Outbox']], state.mailFolder, 'mail-folder', 'Mail folder'), rows, letter, '', active ? `letter-${safe(active.id)}` : '')}`;
  }

  function meetingsPage() {
    const meetings = sorted(state.tasks.filter(task => task.type === 'meeting' && !task.archived));
    return `${pageHeader('Meetings', { caption: 'Meetings from the timeline. Rooms are simulated.', actions: createButton('New meeting', 'new-meeting') })}
      ${meetings.length ? `<div class="list">${meetings.map(task => row({ title: safe(task.title), caption: `${task.date ? `${friendlyDate(task.date)} · ${friendlyTime(task.time)}` : 'No date'} · ${formatDuration(task.duration)}`, lead: `<span class="emblem yellow" data-size="sm">${icon('video', 16)}</span>`, trail: `<span class="text">${people(projectOf(task.project)?.team || [], { label: `${task.project} team` })}</span>`, attrs: `data-task="${safe(task.id)}"`, context: `id="meeting-${safe(task.id)}" data-context="task" data-id="${safe(task.id)}"` }).replace(/<\/div>$/, `${button('Join demo room', { size: 'sm', glyph: 'video', attrs: `data-action="join-meeting" data-id="${safe(task.id)}"` })}</div>`)).join('')}</div>` : empty('No meetings scheduled', 'Add one and it appears on the timeline.', createButton('New meeting', 'new-meeting'), 'video')}`;
  }

  function activityPage() {
    const values = activityData[state.activityRange];
    const [focus, together] = [sum(values, 0), sum(values, 1)];
    const metric = (label, value, detail, glyph) => card({ title: `<span class="stat-value">${value}h</span><span class="stat-label">${label}</span>`, size: 'sm', glyph, open: `data-metric="${detail}"` });
    return `${pageHeader('Activity', { caption: 'A fixed sample log of studio hours.', actions: segments([['previous', 'Last week'], ['current', 'This week']], state.activityRange, 'activity-range', 'Activity range') })}
      <div class="activity-stats">${metric('Focus time', focus, 'activity-focus', 'focus')}${metric('Collaboration', together, 'activity-collab', 'chat')}${metric('Total tracked', focus + together, 'activity-total', 'clock')}</div>
      ${panel('Hours by day', `<div class="chart"><div class="chart-axis" aria-hidden="true">${[8, 6, 4, 2, 0].map(hours => `<span>${hours}h</span>`).join('')}</div>
        <div class="chart-plot">${values.map(([first, second], index) => `<button class="chart-day" type="button" data-popover="chart" data-index="${index}" aria-expanded="false" aria-label="${days[index]}, ${first} hours focus, ${second} hours collaboration"><span class="chart-bars"><i class="series-1" style="--hours:${first}"></i><i class="series-2" style="--hours:${second}"></i></span>${days[index]}</button>`).join('')}</div></div>`,
        { action: '<span class="legend"><span><i class="series-1"></i>Focus</span><span><i class="series-2"></i>Collaboration</span></span>', id: 'chart-title' })}`;
  }

  function settingsPage() {
    const { preferences } = state;
    const setting = (label, caption, control) => `<div class="setting"><span><strong>${label}</strong><small>${caption}</small></span>${control}</div>`;
    return `${pageHeader('Settings', { caption: 'Saved in this browser as you change them.' })}<div class="settings">
      ${panel('Profile', `<form id="profile-form">${field('Display name', input('name', { value: state.drafts['profile-form:']?.name ?? preferences.name, attrs: 'maxlength="42" autocomplete="name"' }), { name: 'name' })}${button('Save', { type: 'submit' })}</form>`)}
      ${panel('Appearance', `${setting('Color mode', 'System follows your device.', segments(colorModes, preferences.theme, 'theme', 'Color mode'))}
        ${setting('Accent', 'Used for the primary action, selection, and charts.', `<div class="swatches" role="group" aria-label="Accent">${palettes.map(([value, label]) => button(label, { size: 'sm', attrs: `data-action="palette" data-value="${value}" aria-pressed="${preferences.palette === value}"` })).join('')}</div>`)}
        ${toggle('motion', 'Motion', 'Your device’s reduced-motion setting always wins.', preferences.motion)}
        ${toggle('artwork', 'Artwork', 'Hills on Overview and objects on project cards.', preferences.artwork)}
        ${toggle('compact', 'Compact lists', 'Show more rows in the same space.', preferences.compact)}`)}
      ${panel('Demo data', `${setting('Reset the sample workspace', 'Restores the original issues, notes, chat, and mail. You can undo it.', button('Reset demo', { variant: 'danger', glyph: 'refresh', attrs: 'data-action="reset-demo"' }))}
        ${setting('Keyboard shortcuts', 'See every shortcut.', button('View shortcuts', { glyph: 'keyboard', attrs: 'data-action="shortcuts"' }))}`)}
    </div>`;
  }

  return { dashboard, projects: projectsPage, tasks: tasksPage, notes: notesPage, chat: chatPage, mail: mailPage, meetings: meetingsPage, activity: activityPage, settings: settingsPage };
}
