// What the voice says in the film, by the title of each step in tests/journey.mjs. The captions are made from the same words.
export const narration = {
  'Daymark': 'You are making something. A site. A zine. A shed. The files are in one place, the notes are in another, and the plan is in someone’s head. Daymark gives work a place to land. It opens on the one thing to do next. This is one project, from the first idea to the last entry.',
  'Take the tour': 'The demo opens with three sample projects, and a short tour. Today opens on one next thing, and the place to do it. Each project keeps its files, a board, and its notes. The timeline gives work a time. Tasks and the log cover everything at once. You can try things while the tour waits. Tick a task, and its project moves forward. Write a line, and the log keeps it. And when a project is over, you can close it properly.',
  'Start your own': 'When you are ready, start your own. The sample clears, and six first steps show you the way.',
  '1. Start': 'Name one thing you want to make. Here, it is a garden shed.',
  'Add a first task': 'A task is something you can finish in one sitting. Give it steps, if that helps.',
  'Think it through': 'Not sure what comes next? Open a mind map, and type. Tab goes deeper. Enter adds another. When an idea is worth doing, turn it into a task.',
  '2. Gather': 'Bring in what you already have. Link a page, or in the desktop app, a file or a whole folder. The originals stay exactly where they are.',
  'Write a page': 'Write down what it needs. It saves as you type.',
  '3. Arrange': 'On the board, put things side by side, and draw a line between the ones that belong together.',
  '4. Plan': 'Then drop a card on a day. It finds a free hour, and there it is, in your week.',
  '5. Work': 'When the day comes, it is the first thing you see. Press start. Tick off the steps, and mark it done.',
  '6. Record': 'Write one sentence about what happened. In three months, you will be glad you did.',
  'See how it connects': 'The map draws itself, from the links you already made.',
  '7. Finish': 'When everything is done, close the project with a few words. It leaves your lists, but nothing is thrown away.',
  'Change your mind': 'You can reopen it at any time. And almost everything can be undone.',
  'Keep a copy': 'Your work is yours. Save it all to one file, clear everything, and bring it back.',
  'Whenever you are stuck': 'If you get stuck, search the help. That is Daymark. Use it alone, or run a small server, and share it with your team.',
};
export const slug = value => value.toLowerCase().replace(/^\d\. /, '').replace(/[^a-z]+/g, '-');
