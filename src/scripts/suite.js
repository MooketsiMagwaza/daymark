import { demoDay, friendlyDate, friendlyTime, icon, projects, safe, sorted } from './data.js';
import { channels, projectProfiles } from './suite-data.js';

export function portrait(initials) {
  return `<span class="person-chip" data-person="${safe(initials)}" aria-hidden="true">${safe(initials)}</span>`;
}

export function projectStats(state, name) {
  const tasks = state.tasks.filter(task => !task.archived && task.project === name);
  const completed = tasks.filter(task => task.status === 'done').length;
  return { tasks, completed, percent: tasks.length ? Math.round(completed * 100 / tasks.length) : 0 };
}

function participants(name) {
  return `<span class="project-people">${(projects.find(project => project.name === name)?.team || []).map(portrait).join('')}</span>`;
}

export function projectVisual(profile, base) {
  return `<img class="project-object" width="360" height="290" src="${base}assets/project-${profile.art}.webp" alt="">`;
}

export function relatedLinks(item, pathFor) {
  return `${item.task ? `<button class="record-link" type="button" data-task="${safe(item.task)}">${icon('task', 15)} Open linked issue ${icon('upRight', 13)}</button>` : ''}
    ${item.note ? `<a class="record-link" href="${pathFor('notes')}?id=${encodeURIComponent(item.note)}" data-route="notes" data-record="${safe(item.note)}">${icon('doc', 15)} Open linked note ${icon('upRight', 13)}</a>` : ''}`;
}

export function createSuiteViews(state, { heading, pathFor, base }) {
  function projectsPage() {
    return `${heading('WORKSPACE', 'Projects', 'Open a project to see its owners, progress, issues, and notes.')}
      <div class="project-deck">${projectProfiles.map(profile => {
        const { tasks, completed, percent } = projectStats(state, profile.name);
        return `<button class="project-product ${profile.tone}" type="button" data-project-detail="${safe(profile.name)}">
          <span class="project-product-content"><span class="product-emblem">${icon('spark', 21)}</span><span class="product-label">${profile.key} · Project</span>
          <strong>${profile.name}</strong><span class="product-team">${participants(profile.name)} <span>${profile.owner}</span></span>
          <small class="product-count">${completed} of ${tasks.length} issues complete</small></span>
          ${projectVisual(profile, base)}
          <span class="product-foot"><span><small>Progress</small><strong>${percent}%</strong></span><i>${icon('right', 19)}</i></span>
        </button>`;
      }).join('')}</div>`;
  }

  function notesPage() {
    const { notes } = state.suite;
    const note = notes.find(item => item.id === state.noteId) || notes[0];
    return `${heading('WORKSPACE', 'Notes', 'Write project briefs and meeting notes in editable blocks.')}
      <div class="suite-split">
        <aside class="suite-list"><div class="suite-list-head"><h2>Pages</h2><button class="button primary" type="button" data-action="new-note">${icon('plus', 15)} New page</button></div>
          ${notes.map(item => `<a class="suite-list-row" href="${pathFor('notes')}?id=${encodeURIComponent(item.id)}" data-route="notes" data-record="${safe(item.id)}" ${item.id === note?.id ? 'aria-current="page"' : ''}>${icon('doc', 17)}<span><strong>${safe(item.title || 'Untitled')}</strong><small>${safe(item.project)}</small></span></a>`).join('')}
        </aside>
        ${note ? `<section class="suite-main note-paper" aria-label="Notes editor">
          <form id="note-form" data-id="${safe(note.id)}">
            <div class="note-meta"><span>${icon('doc', 16)} <label class="sr-only" for="note-project">Note project</label><select id="note-project" name="project">${projects.map(project => `<option ${project.name === note.project ? 'selected' : ''}>${project.name}</option>`).join('')}</select></span>
              <button class="button secondary" type="button" data-record-detail="note" data-id="${safe(note.id)}">${icon('more', 16)} Page details</button></div>
            <label class="sr-only" for="note-title">Page title</label><input id="note-title" name="title" class="note-title" value="${safe(note.title)}" maxlength="90" placeholder="Untitled">
            <div class="note-blocks">${note.blocks.map((block, index) => `<label class="note-block note-${block.type}">
              ${block.type === 'check' ? `<input type="checkbox" name="done-${index}" aria-label="Complete checklist item ${index + 1}" ${block.done ? 'checked' : ''}>` : ''}
              <textarea name="block-${index}" rows="${block.type === 'text' ? 2 : 1}" maxlength="2600" aria-label="${block.type === 'check' ? 'Checklist item' : block.type === 'heading' ? 'Heading' : 'Paragraph'} ${index + 1}" placeholder="Write something…">${safe(block.text)}</textarea></label>`).join('')}</div>
            <div class="note-tools"><label><span class="sr-only">Block type</span><select name="blockType" aria-label="Block type"><option value="text">Text</option><option value="heading">Heading</option><option value="check">Checklist item</option></select></label><button class="button secondary" type="button" data-action="note-block">${icon('plus', 15)} Add block</button><button class="button primary" type="submit">Save page</button></div>
          </form>
        </section>` : ''}
      </div>`;
  }

  function chatPage() {
    const channel = channels.find(item => item.id === state.channel) || channels[0];
    const messages = state.suite.messages.filter(item => item.channel === channel.id && !item.parent);
    return `${heading('WORKSPACE', 'Chat', 'Keep studio conversations alongside the work they refer to.')}
      <div class="suite-split">
        <aside class="suite-list"><div class="suite-list-head"><h2>Channels</h2></div>
          ${channels.map(item => `<a class="suite-list-row" href="${pathFor('chat')}?id=${encodeURIComponent(item.id)}" data-route="chat" data-record="${item.id}" ${item === channel ? 'aria-current="page"' : ''}><span class="hash-icon">#</span><strong>${item.name}</strong></a>`).join('')}
        </aside>
        <section class="suite-main conversation" aria-label="Channel messages">
          <header class="suite-detail-head"><div><h2># ${channel.name}</h2><p>${channel.topic}</p></div><button type="button" class="button secondary" data-record-detail="channel" data-id="${channel.id}">Channel details</button></header>
          <div class="chat-log">${messages.map(message => `<article class="chat-message">${portrait(message.initials)}<div><header><strong>${safe(message.author)}</strong><time>${safe(message.time)}</time></header><p>${safe(message.text)}</p>${relatedLinks(message, pathFor)}</div>
            <button class="button secondary chat-thread" type="button" data-record-detail="message" data-id="${safe(message.id)}" aria-label="Open message thread">${icon('chat', 14)} ${state.suite.messages.filter(reply => reply.parent === message.id).length || 'Reply'}</button></article>`).join('')}</div>
          <form id="chat-form" data-id="${channel.id}" class="chat-compose"><label class="sr-only" for="chat-message">Message</label><textarea id="chat-message" name="text" rows="2" maxlength="1400" required placeholder="Message #${channel.name}"></textarea><button class="button primary" type="submit">${icon('plane', 16)} Post</button></form>
        </section>
      </div>`;
  }

  function mailPage() {
    const mail = state.suite.mail.filter(item => item.folder === state.mailFolder);
    const active = mail.find(item => item.id === state.mailId) || mail[0];
    const unread = state.suite.mail.filter(item => item.folder === 'inbox' && !item.read).length;
    return `${heading('WORKSPACE', 'Mail', 'Review studio updates and write messages in the demo inbox.', '<button type="button" class="button primary" data-action="compose-mail">' + icon('plus', 16) + ' Compose</button>')}
      <div class="suite-split mailbox">
        <aside class="suite-list"><div class="suite-list-head"><h2>Mailbox</h2></div><div class="mail-folders" role="group" aria-label="Mail folders">
          ${[['inbox', `Inbox ${unread ? `(${unread})` : ''}`], ['outbox', 'Outbox']].map(([key, label]) => `<button class="button secondary" type="button" data-action="mail-folder" data-value="${key}" aria-pressed="${key === state.mailFolder}">${label}</button>`).join('')}</div>
          ${mail.map(item => `<a class="suite-list-row ${!item.read ? 'mail-unread' : ''}" href="${pathFor('mail')}?id=${encodeURIComponent(item.id)}" data-route="mail" data-record="${safe(item.id)}" ${item.id === active?.id ? 'aria-current="page"' : ''}>${portrait(item.initials)}<span><strong>${safe(item.subject)}</strong><small>${safe(item.person)} · ${safe(item.time)}</small></span></a>`).join('')}
        </aside>
        <section class="suite-main letter" aria-label="Reading pane">${active ? `<header class="suite-detail-head"><div><h2>${safe(active.subject)}</h2><p>${active.folder === 'outbox' ? 'To' : 'From'} ${safe(active.person)} · ${safe(active.time)}</p></div>
          <button class="button secondary" type="button" data-record-detail="mail" data-id="${safe(active.id)}">${icon('more', 15)} Message details</button></header>
          <p class="letter-body">${safe(active.body)}</p>${relatedLinks(active, pathFor)}
          ${active.folder === 'inbox' ? `<div class="letter-actions"><button type="button" class="button primary" data-action="compose-mail" data-id="${safe(active.id)}">Reply</button>
            <button class="button secondary" type="button" data-action="mail-read" data-id="${safe(active.id)}">Mark as ${active.read ? 'unread' : 'read'}</button></div>` : ''}`
          : '<div class="suite-empty"><h2>Nothing here yet</h2><p>Messages posted in the demo appear in your outbox.</p></div>'}</section>
      </div>`;
  }

  function meetingsPage() {
    const meetings = sorted(state.tasks.filter(task => task.type === 'meeting' && !task.archived));
    return `${heading('WORKSPACE', 'Meetings', 'Review the agenda, reschedule, or enter a demo room.', '<button type="button" class="button primary" data-action="new-meeting">' + icon('plus', 16) + ' New meeting</button>')}
      <div class="meeting-list">${meetings.map(task => `<article class="meeting-row panel"><span class="meeting-symbol">${icon('video', 22)}</span><div><button class="meeting-title" data-task="${safe(task.id)}" type="button">${safe(task.title)}</button><p>${friendlyDate(task.date)} · ${friendlyTime(task.time)} · ${task.duration} min</p></div><span class="meeting-project">${participants(task.project)} ${safe(task.project)}</span>
        <button class="button secondary" data-action="join-meeting" data-id="${safe(task.id)}" type="button">${icon('video', 16)} Join demo room</button></article>`).join('') || '<div class="suite-empty"><h2>No meetings scheduled</h2></div>'}</div>
      <a class="text-link workspace-backlink" href="${pathFor('timeline')}" data-route="timeline">Open the calendar ${icon('right', 16)}</a>`;
  }

  return { projectsPage, notesPage, chatPage, mailPage, meetingsPage };
}
