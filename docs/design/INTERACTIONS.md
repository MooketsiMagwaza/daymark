# Interaction contract

Each input means one thing everywhere. The behaviours marked ✓ are covered by `tests/browser.mjs` and `tests/*-interactions.mjs`.

## Pointer

| Input | Result |
| --- | --- |
| Click a card or row | Opens the record in the side panel |
| Click a checkbox | Completes or reopens. Toast with Undo |
| Click navigation | Opens the screen and updates the current place in the same frame ✓ |
| Click a segment or chip | Changes the view in place |
| Click a number | Opens the records behind it |
| Click outside | Closes the top layer. An edited form keeps a draft |
| Double-click | Counts once ✓ |
| Right-click a record | Same menu as its ⋯ button ✓ |
| Right-click text, inputs, or empty space | The browser's own menu ✓ |
| Ctrl/Cmd-click or middle-click a link | New tab |
| Start, then Finish, on a task card | Marks it in progress, then done, without opening it. Undo restores ✓ |
| Hover | Reveals secondary controls. Each action also has a keyboard or tap path |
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

Aim for touch targets at least 44 px high. Swipe a task to scroll. Hold a scheduled task still for 360 ms to pick it up. The preview shows its destination and time range in half-hour steps. Stay near a visible edge to scroll. Drop on a day button to preserve the original time. Releasing outside a destination cancels. Tap and choose Edit for exact times. On the board, drag cards; select list items to add them. Dialogs and panels become bottom sheets. The timeline starts with one day ✓. The dock opens Calendar, Projects, Today, Search and Everything else. Pull down a phone panel or form by its header to dismiss it. A short pull returns it to its place. Close and Escape stay available. Drafts follow the same rules as closing with the button.

## Keyboard

| Key | Result |
| --- | --- |
| Ctrl/Cmd+K, `/` | Search ✓ |
| C | New task ✓ |
| G, then a letter | Go to a screen ✓ |
| ? | Shortcut list |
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
| Change the color mode or accent | The indicator slides to the selection in 160 ms. Labels stay put |
| Anything leaves | Immediately |
| Reduced motion, or motion off in Settings | No animation. ✓ |
| Invalid field | Message in a reserved line; the form does not change size ✓ |
| Browser storage blocked or full, or a file cannot be written | A message that changes will not be kept |

## Recovery

Record deletion, subtree removal, workspace replacement and loss of access ask for a second decision. The dialog names the item and what will change. Cancel has initial focus. Escape, Back or closing the dialog never approves the action. Access changes that cannot be undone say so. Small edits keep immediate Undo. On a phone, open Everything else to undo a recent change after its message has gone. The history is local to the current session.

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
