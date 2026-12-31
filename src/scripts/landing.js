// Build-time copy for the Astro landing page. No workspace state or browser code.
export const chapters = [
  ['It starts scattered.', 'A file in Downloads. A note on your phone. A tab you keep open so you won’t forget.'],
  ['Bring it in.', 'Link the files, pages, and notes you already have. The originals stay exactly where they are.'],
  ['Connect it.', 'Lay everything on a board. Draw a line between the things that belong together.'],
  ['Give it a day.', 'Drop the task on Wednesday. It has a time now, and it is on your calendar.'],
  ['Finish it.', 'Tick it off. Your progress updates and the log remembers why.'],
];

export const lines = {
  portfolio: 'Wireframes, three case studies, and a test version online by Wednesday.',
  zine: 'Fourteen scans, two cover ideas, and one print shop to call back.',
  timer: 'A parts list, a wiring plan, and a dial that drifts one second an hour.',
};

export const screens = [
  ['today', 900, 'Start with Today', 'See your next task, the week ahead and how much work is left.'],
  ['timeline', 900, 'A week of things you recognise', 'See the people, files and steps behind each task. Drag a card or tap to change its time.'],
  ['canvas', 900, 'A canvas to draw on', 'Screens, flows, sticky notes, and ink. Put a live task on it, then show it as slides.'],
  ['page', 900, 'Pages made of blocks', 'Type / for anything. Two brackets link one page to another, and the link goes both ways.'],
  ['library', 900, 'One library', 'Every folder, page, canvas, and file, like the file manager on your computer.'],
  ['board', 900, 'A board for each project', 'You arrange it. Tasks, pages, files, and loose thoughts, with lines between them.'],
  ['mindmap', 900, 'Ideas that arrange themselves', 'Type what comes to mind. Turn the branches worth keeping into tasks.'],
];

export const files = [
  ['Your folder/', '', 0], ['Garden shed/', 'one folder for each project', 1], ['project.json', 'details, tasks, links', 2], ['notes/Plan.md', 'plain Markdown', 2], ['mindmaps/Ideas.md', 'ideas, as a list', 2], ['canvases/Layout.json', 'every shape and line', 2],
  ['board.canvas', 'opens in other canvas apps', 2], ['log.json', 'what happened, and when', 2], ['.daymark/trash/', 'earlier versions, kept', 1],
];

export const without = [
  ['account to try it', 'Solo stays in your browser.'], ['company in between', 'Teams is in development for self-hosting.'], ['tracking cookies', 'Solo keeps your work in this browser.'],
  ['AI', 'It does not read, sort, or write for you.'], ['reminders', 'Late work is listed, quietly.'],
];
