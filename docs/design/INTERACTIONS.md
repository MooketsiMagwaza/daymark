# Interaction contract

Each input means one thing everywhere. The behaviours marked ✓ are covered by `tests/browser.mjs`.

## Pointer

| Input | Result |
| --- | --- |
| Click a card or row | Opens the record in the side panel |
| Click a checkbox | Completes or reopens. Toast with Undo |
| Click navigation | Shows the screen in the same frame. The drop falls to it ✓ |
| Point at the dock on the left | It opens over the screen, and closes when the pointer leaves ✓ |
| Point at the bar in the lower bezel | The lower dock opens: task, page, canvas, link, search. Not on a canvas, a board, or a mind map, which have tools there ✓ |
| Point at a tilted card | It straightens and turns toward the pointer ✓ |
| Click a segment or chip | Changes the view in place |
| Click a number | Opens the records behind it |
| Click outside | Closes the top layer. An edited form keeps a draft |
| Double-click | Counts once ✓ |
| Right-click a record | Same menu as its ⋯ button ✓ |
| Right-click text, inputs, or empty space | The browser's own menu ✓ |
| Ctrl/Cmd-click or middle-click a link | New tab |
| Start, then Finish, on a task card | Marks it in progress, then done, without opening it. Undo restores ✓ |
| Hover | Card rises 2 px, controls appear. Nothing is available only on hover |
| Drag a calendar card by its grip | Starts after 6 px, snaps to half hours, Escape cancels, Undo restores ✓ |
| Click an empty calendar slot | New task at that time |
| Drag a board card | Moves it on a 16 px grid. Dropped on a day, it is scheduled and returns to its place ✓ |
| Drop a file, note, or text card on a day | Makes a task for it, connected on the board ✓ |
| Drag a card's link button to another card | Connects them ✓ |
| Drag a card's corner | Resizes it on the 16 px grid. The card menu has Usual size ✓ |
| Drag a group | Takes the cards inside it along ✓ |
| Drop files from outside | Adds them to the project, or to the board where they land ✓ |
| Click a paragraph in a note | Shows its Markdown for editing ✓ |
| Click an event from a calendar | Its details, and Make a task ✓ |
| Tick it off, on Today | Finishes the next step. The one after it takes its place. Undo restores ✓ |
| Give it a day, Move to today | Plans a loose or late task without opening it ✓ |
| Click a line | Menu to remove the connection |
| Drag from the list beside the board | Places it there. Selecting it places it in the first free spot ✓ |
| Scroll | Moves only the region under the pointer |

## Touch

Controls are at least 44 px high. The grip is hidden; reschedule from ⋯. On the board, drag cards; select list items to add them. Dialogs and panels become bottom sheets. The timeline starts with one day ✓. The sidebar becomes a drawer ✓.

## Keyboard

| Key | Result |
| --- | --- |
| Ctrl/Cmd+K, `/` | Search ✓ |
| C | New task ✓ |
| G, then a letter | Go to a screen ✓ |
| ? | Shortcut list |
| Ctrl/Cmd+\ | Keeps the dock open, or lets it close by itself. It stays that way ✓ |
| Ctrl/Cmd+Enter | Submit the form ✓ |
| Ctrl/Cmd+Z outside a text field | Undo the last change ✓ |
| Shift+F10 | Item menu |
| Arrows on a calendar grip | Move by a day or half hour ✓ |
| Arrows on a board card | Move it by 16 px ✓ |
| Shift+arrows on a board card | Resize it by 16 px ✓ |
| Tab, Enter on a branch | New branch under it, or beside it ✓ |
| Arrows on a branch | Move between branches ✓ |
| Alt+arrows on a branch | Move the branch itself ✓ |
| Space, F2, Delete on a branch | Fold, edit, remove ✓ |
| Shift+Tab on a branch | Leave the mind map ✓ |
| Ctrl/Cmd+B, Ctrl/Cmd+I in a note | Bold, italic ✓ |
| Enter on a card's link button | Choose what to connect it to ✓ |
| Arrows in the file tree | Move between rows; open and close folders |
| Enter, Backspace in a note | Add a block; remove an empty one ✓ |
| Escape | Close the top layer; focus returns to where it was ✓ |

## Feedback

| Moment | Response |
| --- | --- |
| Press | 98% scale, 100 ms |
| Page, dialog, menu, toast enters | Fade and 8 px, 160 ms |
| Side panel, drawer enters | Fade and slide, 240 ms |
| Dock opens or closes | Starts gently and settles, 620 ms, after 90 ms of rest. Its places can be pressed from the start ✓ |
| The drop moves | Its front arrives in 300 ms and its end in 520 ms ✓ |
| Anything leaves | Immediately |
| Reduced motion, or motion off in Settings | No animation. Cards lie straight, the ring is gone, and the docks open at once ✓ |
| Invalid field | Message in a reserved line; the form does not change size ✓ |
| Browser storage blocked or full, or a file cannot be written | A message that changes will not be kept |

## Real waits

Saving to disk happens in the background and is mentioned only if it fails. Never leave a spinner without a label. Under 150 ms show nothing; up to 1 s a skeleton; past 1 s name the step; past 10 s show progress and a way to leave.

## With a team

| Moment | Response |
| --- | --- |
| A teammate changes something | It moves on your screen. No message ✓ |
| You are writing a note, dragging, or in a menu | It waits until you are done |
| Saving, offline | A ring around your picture; dashed when offline. Work goes on ✓ |
| Undo | Takes back what you did, never what a teammate did since ✓ |
| A viewer tries to change something | It is refused with the reason, and nothing moves ✓ |
