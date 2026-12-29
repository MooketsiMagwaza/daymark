// What Daymark says about itself. The Help screen, the tour, the landing page, and docs/guide/ all read from here.
// After a change, run `npm run docs:guide`.

// A project from the first idea to the end. `topic` is the help topic that says more.
export const lifecycle = [
  { id: 'start', title: 'Start', glyph: 'spark', text: 'Name one thing you want to make. A sentence about why is enough.', topic: 'project' },
  { id: 'gather', title: 'Gather', glyph: 'folder', text: 'Link the files, folders, and pages you already have. Nothing is moved.', topic: 'files' },
  { id: 'arrange', title: 'Arrange', glyph: 'board', text: 'Put them on the board and draw lines between what belongs together.', topic: 'board' },
  { id: 'plan', title: 'Plan', glyph: 'calendar', text: 'Drop a card on a day. It becomes a task with a time.', topic: 'plan' },
  { id: 'work', title: 'Work', glyph: 'check', text: 'Start, tick the steps, finish. Today shows the one thing to do next.', topic: 'tasks' },
  { id: 'record', title: 'Record', glyph: 'log', text: 'Write down what happened and what you decided.', topic: 'log' },
  { id: 'finish', title: 'Finish', glyph: 'flag', text: 'Close the project with a few words. Everything stays, and you can reopen it.', topic: 'finish' },
];

// `where` is [route, view] of the screen a topic is about.
export const topics = [
  { group: 'The basics', items: [
    { id: 'project', title: 'Start a project', where: ['projects'], text: 'A project is one thing you are making. It holds its own tasks, files, board, mind maps, canvases, pages, and log.', steps: ['Select “New project” and name it.', 'Say what it is for. Add a due date if there is one.', 'Pick a color. The project keeps it everywhere.'], more: 'Daymark makes a short key from the name, such as GS for Garden shed. Tasks are numbered with it: GS-1, GS-2.' },
    { id: 'tasks', title: 'Add and finish tasks', where: ['tasks'], text: 'A task is a piece of work you can finish in one sitting.', steps: ['Press C anywhere, or select “New task”.', 'Give it a title. A date is optional.', 'Open “More options” for steps, a repeat, a link, or high priority.', 'Select “Start” when you begin, and the box when you are done.'], more: 'A repeating task makes its next one when you finish it. If you finish late, the next date counts from today.' },
    { id: 'plan', title: 'Plan your time', where: ['timeline'], text: 'The calendar shows a week or a day, from 7 AM to 11 PM.', steps: ['Select an empty hour to plan something there.', 'Drag a task to move it. With the keyboard, focus its grip and use the arrow keys.', 'Use the options button to show a day, the workweek, or the whole week.'], more: 'On a touch screen, open the task’s menu and choose “Edit or reschedule”.' },
    { id: 'overview', title: 'See what today holds', where: ['dashboard'], text: 'Today opens on one next thing: work you have begun, or what is planned next for you.', steps: ['Do the step in the dashed box, then select “Tick it off”.', 'Select “To sort out” to give late and loose tasks a day.', 'Switch to “Next 7 days” to look further ahead.'], more: 'The landscape follows the time of day. Settings can fix it. Every number is counted from your tasks.' },
  ] },
  { group: 'Working together', items: [
    { id: 'people', title: 'Put people on tasks', where: ['people'], text: 'Faces show who is on what: on cards, in lists, and on Today.', steps: ['On People, select “Add person”.', 'Open a task, select “Edit”, and choose who it is on.', 'People shows what each person is doing now.'], more: 'Without a team server these are only names. Nobody is told.' },
    { id: 'team', title: 'Share it with your team', text: 'On a team server everyone sees the same work, and changes show at once.', steps: ['An owner selects “Invite” in Settings and sends the link.', 'Members add and change everything. Viewers look.', 'Faces near the bottom of the dock show who is here, and where.'], more: 'Two people can change different parts of the same task. If they change the same part, the later one stays. Undo takes back only what you did.' },
    { id: 'offline', title: 'Keep working offline', text: 'If the connection drops, your changes wait in this browser and are sent when it is back.', steps: ['A dashed ring around your picture means you are offline.', 'Keep working. Leave the window open if you can.', 'The ring goes away when everything is saved for everyone.'] },
  ] },
  { group: 'Inside a project', items: [
    { id: 'files', title: 'Find it in the library', where: ['library'], text: 'The library holds every folder, page, canvas, mind map, and file, as the file manager on your computer does.', steps: ['Double-click a project or a folder to open it. One click shows what something is.', 'Select “New” for a page, a canvas, a folder, or a web link. Drag files in from your computer to add them.', 'Drag anything onto a folder to move it, or choose “Move to…” from its menu.'], more: 'Daymark never moves, renames, or deletes a linked file. Moving it here changes only where Daymark lists it. A file added in the browser is a copy: on a team it is kept on your team’s server and everyone can open it, in the demo it stays in your browser. Pictures, tables, and text show beside the list.' },
    { id: 'board', title: 'Lay it out on the board', where: ['project', 'board'], text: 'The board is a surface for arranging a project: tasks, pages, files, and loose cards.', steps: ['Drag something in from “Not on the board”, or add a card and write on it.', 'Drag the link button on a card onto another card to connect them.', 'Drop a card on a day at the bottom to plan it.'], more: 'A group carries the cards inside it. With the keyboard, arrow keys move a card and Shift with arrow keys resizes it.' },
    { id: 'mindmap', title: 'Think in a mind map', where: ['project', 'mindmap'], text: 'A mind map is for getting ideas out before they have a place. It arranges itself while you type.', steps: ['Open a project, choose “Mind map”, and name the idea in the middle.', 'Press Tab for a branch under the chosen one, and Enter for one beside it.', 'Press Space to fold a branch. Drag it, or use Alt and the arrow keys, to move it.', 'From a branch’s ⋯ menu, make it a task or a page. The branches under a task become its steps.'], more: 'Press Escape to stop writing, and Shift+Tab to leave the map with the keyboard. The desktop app keeps each map as a Markdown list, so any editor can open it.' },
    { id: 'notes', title: 'Write a page', where: ['notes'], text: 'A page is made of blocks: writing, headings, lists, to-dos, toggles, pictures, and things from Daymark.', steps: ['Select “New page” and give it a title.', 'Type / for every kind of block, or type “# ”, “- ”, or “[] ” at the start of a line.', 'Type [[ to link to another page. The other page shows the link too.', 'Drag a block by the dots beside it, or press Alt with the up and down arrows.'], more: 'Tab puts a block under the one above. Ctrl+B and Ctrl+I make words bold and italic. The desktop app keeps each page as a Markdown file.' },
    { id: 'canvas', title: 'Draw on a canvas', where: ['canvas'], text: 'A canvas is an endless sheet for screens, flows, and rough ideas.', steps: ['Start blank, or from a phone, a web page, a flow, or a person.', 'Press R for a box, T for text, S for a sticky note, A for an arrow, P for a pen, and F for a frame.', 'Draw an arrow from one thing to another. It follows them when they move.', 'Select “Something from Daymark” to put a live task or page on it.'], more: 'Hold Space to move around and Ctrl while scrolling to zoom. Frames become slides when you select “Present”, and pages when you export a PDF. A sticky note can become a task from its menu.' },
    { id: 'log', title: 'Keep a log', where: ['log'], text: 'The log is the project’s memory: what you wrote, and what you finished.', steps: ['Write one or two sentences when something happens.', 'Finished tasks appear by themselves.', 'Open an entry’s ⋯ menu to correct it.', 'Choose “Your entries” to see only what you wrote.'], more: 'Entries you write are kept for good. The oldest automatic ones are dropped after 400.' },
    { id: 'finish', title: 'Finish a project', where: ['projects'], text: 'When the work is over, close the project. It leaves your lists and stays readable.', steps: ['Open the project’s ⋯ menu and choose “Finish project”.', 'Write what you made or learned. It goes in the log.', 'Find it later under “Finished” on Projects. “Reopen” brings it back.'], more: 'Tasks that are still open stay as they are. Archive a project instead when you are only pausing it.' },
  ] },
  { group: 'Finding your way', items: [
    { id: 'map', title: 'See how things connect', where: ['map'], text: 'The map draws itself from your links, tags, and boards.', steps: ['Rest on a dot to see what it is connected to.', 'Select a dot to open it.', 'Use the filters to hide a kind.'] },
    { id: 'search', title: 'Search', text: 'Search covers projects, tasks, pages, canvases, files, your log, and this help.', steps: ['Press Ctrl+K, or ⌘K on a Mac.', 'Type a word, a tag such as #print, or a task number such as PS-4.', 'Press Enter to open the first result.'] },
    { id: 'undo', title: 'Undo', text: 'Nothing asks “are you sure?”. Deleting happens at once, and you can take it back.', steps: ['Select “Undo” in the message, or press Ctrl+Z.', 'Press it again to go further back.'], more: 'Daymark remembers the last 50 changes until you close it. Typing on a page has its own undo.' },
    { id: 'keyboard', title: 'Use the keyboard', text: 'Everything works without a mouse. Press ? to see every shortcut.', steps: ['C starts a task. Ctrl+K searches.', 'Ctrl+\\ keeps the dock open, or lets it close by itself.', 'G and then a letter goes to a screen: G T opens Calendar.', 'Shift+F10 opens the menu of whatever is focused.'], more: 'Single-letter shortcuts can be turned off in Settings if you use dictation or a screen reader.' },
  ] },
  { group: 'Your data', items: [
    { id: 'calendars', title: 'Show another calendar', where: ['settings'], text: 'Events from other calendars appear beside your tasks. Daymark never changes them.', steps: ['Export an .ics file from your calendar.', 'In Settings, select “Choose file” under Calendars.', 'In the desktop app you can add a calendar address instead, and it stays up to date.'], more: 'Daymark shows events from three months back to about a year ahead. Reading a calendar address is the only time it uses the network.' },
    { id: 'backup', title: 'Back up, move, and restore', where: ['settings'], text: 'Your work is yours to copy.', steps: ['Desktop: copy the Daymark folder. That is the whole backup.', 'Browser: in Settings, select “Export” to save everything you wrote in one file. Files you added are not in it.', 'To restore, choose the folder again, or select “Import” in the browser.'], more: 'Clearing the browser’s site data deletes the demo. Export first if you want to keep it. On a team server, whoever runs it makes the backups.' },
    { id: 'folder', title: 'What is in the Daymark folder', text: 'One ordinary folder for each project, readable without Daymark.', steps: ['project.json has the details, tasks, and links to files.', 'notes/ and mindmaps/ have one Markdown file for each page and map. canvases/ has one file for each canvas.', 'board.canvas opens in other JSON Canvas apps. log.json has the log.', '.daymark/trash/ keeps earlier versions of anything replaced or removed.'], more: 'You can edit these files in other apps while Daymark is open. It picks up the change.' },
  ] },
  { group: 'When something goes wrong', items: [
    { id: 'missing', title: 'A linked file is missing', text: 'It was moved, renamed, or deleted outside Daymark, or its drive is not connected.', steps: ['Open the file in Daymark. It says what is missing.', 'Select “Find it” to look nearby by name, size, and date.', 'Select “Choose it” to point to it yourself.'] },
    { id: 'unsaved', title: '“Your changes are not being saved”', text: 'In the browser, storage is full or blocked, often by a private window. On the desktop, the folder cannot be written to.', steps: ['Do not close Daymark yet.', 'Browser: export a copy from Settings.', 'Desktop: check that the drive is connected and has space, then make another change.'] },
    { id: 'lost', title: 'Something disappeared', text: 'It is usually hidden or recoverable.', steps: ['Check that the filters say “All” and “All projects”.', 'Look under Finished and Archived on Projects, and in the archive in the calendar’s options.', 'Select “Undo” if it just happened.', 'Desktop: look in .daymark/trash/ inside your folder.'] },
    { id: 'unreadable', title: '“Could not read” a project', text: 'Its project.json was damaged or half synced. Daymark leaves the file as it is.', steps: ['Open the file in a text editor and look for a missing bracket or a sync conflict.', 'Or replace it with an earlier version from .daymark/trash/.', 'Come back to Daymark. It reads the folder again.'] },
  ] },
];
export const allTopics = topics.flatMap(group => group.items);

// `front` questions also appear on the landing page.
export const questions = [
  { group: 'About Daymark', items: [
    { q: 'Who is it for?', a: 'Two to six people making something together: a site, a zine, a synth. It works for one person too.', front: true },
    { q: 'Can my team use it?', a: 'Yes. Someone runs the server, which takes one command, and invites the others with a link. Everyone sees changes as they happen.', front: true },
    { q: 'What does it cost?', a: 'Nothing. It is open source under the AGPL.', front: true },
    { q: 'Does it use AI?', a: 'No. Nothing you write is sent anywhere. The artwork was made with an AI image tool.' },
    { q: 'Why not use a notes app or a task app?', a: 'You can. Daymark is for when the files, the plan, the drawings, and the writing for one thing are in three places and you want to see them together.' },
  ] },
  { group: 'The demo and the desktop app', items: [
    { q: 'What can the demo do?', a: 'Everything one person can do, with real sample documents to open. Files you add are kept in this browser, up to 25 MB each. Working together needs a team server, and linking folders on your computer needs the desktop app.', front: true },
    { q: 'Where does the demo save?', a: 'In this browser, on this device. Other browsers and devices do not see it, and clearing site data deletes it.' },
    { q: 'Can I start my own work in the demo?', a: 'Yes. Select “Clear everything” in Settings to start empty. Export a copy now and then.', front: true },
    { q: 'Can I move from the demo to the desktop app?', a: 'Yes. Select “Export” in the demo’s Settings, then “Bring in work from the demo” in the desktop app’s Settings. It adds your projects and changes nothing that is already there.' },
    { q: 'Which systems does the desktop app run on?', a: 'It has been tried on Windows 11, Ubuntu, Fedora, and Arch Linux. It has not been built for macOS yet.' },
    { q: 'Why does Windows warn me about the installer?', a: 'The installer is not signed yet, so Windows does not recognize the publisher.' },
    { q: 'Is there a phone app?', a: 'No. The demo fits a phone screen, but it saves separately in that phone’s browser.' },
  ] },
  { group: 'Privacy and files', items: [
    { q: 'Is anything sent anywhere?', a: 'The demo and the desktop app send nothing, except to read a calendar address you add. With a team, your work goes to your team’s own server and nowhere else.', front: true },
    { q: 'Will it touch my files?', a: 'No. Linked files are never moved, renamed, or deleted. “Keep a copy of files” makes a copy in the project’s folder and leaves the original.', front: true },
    { q: 'How do I back it up?', a: 'Desktop: copy the Daymark folder, or keep it in a folder that already syncs. Browser: export a copy from Settings.', front: true },
    { q: 'Can I use it on two computers?', a: 'Yes, with a synced folder. Use one at a time: if both save at the same moment, the last one wins and the other version goes to .daymark/trash/.' },
    { q: 'What happens to my work if I stop using Daymark?', a: 'It stays in your folder as Markdown, JSON, and canvas files. Uninstalling does not remove it.', front: true },
  ] },
  { group: 'Everyday use', items: [
    { q: 'What is the difference between Finish and Archive?', a: 'Finish means the project is over: you write a closing line and it is listed with its date. Archive means you are putting it away for now. Both keep everything and both can be reversed.' },
    { q: 'How is progress counted?', a: 'Finished tasks divided by all tasks in the project. Archived tasks do not count.' },
    { q: 'Board or mind map?', a: 'A mind map is for thinking: you type and it arranges itself. The board is for planning: you place each card and give it a day. “Put on board” takes a branch from one to the other.' },
    { q: 'What is the difference between the board and the map?', a: 'You arrange the board yourself, one for each project. The map draws itself and covers every project.' },
    { q: 'Can it remind me?', a: 'No. Daymark has no notifications. Late tasks are listed on Today, each with a way to move it.' },
  ] },
];

// The tour runs on whatever is in the workspace. `target` is what the step points at.
// `corner: 'top'` moves the tour out of the way of something at the bottom.
export const tour = [
  { route: 'dashboard', target: '.flow', title: 'This is today', text: 'The big card is the one thing to do next. The rest of the day is under it, and what is coming up is on the right.', tryIt: 'Select “Start”, then tick off a step.' },
  { route: 'projects', target: '.project-deck', title: 'One place per project', text: 'Each project holds its tasks, files, board, mind maps, pages, and log. The bar shows how much is finished.', tryIt: 'Open a project’s ⋯ menu to see what you can do with it.' },
  { route: 'library', target: '.shelf-main', title: 'Gather what you have', text: 'Every folder, page, canvas, and file is here. Linked files stay where they are on your computer.', tryIt: 'Double-click a project, then drag something into a folder.' },
  { route: 'notes', target: '.page', title: 'Write it down', text: 'A page takes writing, lists, pictures, and live things from Daymark. Two square brackets link it to another page.', tryIt: 'Select an empty line and type /.' },
  { route: 'canvas', target: '.studio-wall', title: 'Draw it', text: 'A canvas is for what is easier to draw than to write: a screen, a flow, a rough idea.', tryIt: 'Open one and drag something around.' },
  { route: 'project', view: 'board', target: '.board-frame', title: 'Lay it out', text: 'Put anything from the project on the board and draw lines between what belongs together.', tryIt: 'Drag a card, then drop it on a day at the side.', corner: 'top' },
  { route: 'timeline', target: '.calendar', title: 'Give it time', text: 'What you drop on a day lands here. Drag to move it, or select an empty hour to plan something new.', tryIt: 'Drag a task to another day, or open its menu to reschedule it.' },
  { route: 'tasks', target: '#main .day-groups', title: 'Work through it', text: 'Every task from every project. Tick one off and its project moves forward.', tryIt: 'Tick a task, then select “Undo”.' },
  { route: 'log', target: '#log-form', title: 'Write down what happened', text: 'A sentence now saves an hour in three months. Finished tasks are added for you.', tryIt: 'Write one line and select “Add”.' },
  { route: 'projects', target: '.project-deck', title: 'Finish it', text: 'When the work is over, choose “Finish project” from the ⋯ menu and write a closing line. Everything stays, and you can reopen it.', tryIt: '' },
];
