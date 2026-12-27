# What can happen to each kind of record

Every change can be undone with Ctrl+Z, up to 50 steps back, until Daymark closes. On the desktop, removed files also stay in `.daymark/trash/`.

| | Make | Change | Close or put away | Bring back | Remove |
| --- | --- | --- | --- | --- | --- |
| **Project** | New project | Edit project | Finish, or Archive | Reopen, or Restore | Delete. Takes its tasks, notes, links, board, and log with it |
| **Task** | New task, C, an empty hour, a board card, a note, a file, or an event | Edit, drag, tick steps, Start | Mark done, or Archive | Reopen, or Restore from the timeline's archive | Delete |
| **Repeating task** | A task with a date and a repeat | As a task | Mark done. The next one is made | Reopen, or Undo, which also removes the next one | Delete stops the repeat |
| **Note** | New note | Type. It saves itself | | | Delete note |
| **File or folder** | Link it, drag it in, or keep a copy | Edit details, Find it, Choose it | | | Remove from Daymark. The file itself stays |
| **Web link** | Add a web link | Edit details | | | Remove from Daymark |
| **Board card** | Add a card, or drag something in | Write, move, resize, connect, group | | | Delete card. Tasks, notes, and files only leave the board |
| **Mind map** | New mind map | Type, move, fold. Turn a branch into a task or note | | | Delete mind map, or one branch. Tasks and notes made from it stay |
| **Log entry** | Write one | Edit | | | Delete |
| **Calendar** | Choose a file, or add an address on the desktop | Replace the file, or read it again | Hide events | Show events | Remove from Daymark |
| **Workspace** | Open the demo, or choose a folder | | Export, or copy the folder | Import, or choose the folder | Clear everything, in the browser |

## What tests cover

| Life | Test in `tests/browser.mjs` |
| --- | --- |
| Landing page, tour, first steps, one whole project, export, clear, import | one project, from the landing page to finished… |
| The same on the desktop, down to the files on disk | desktop: from the first start to a finished project on disk |
| Task | a task: made, changed, archived, restored, deleted… |
| Repeating task | finishing a repeating task adds the next one… |
| Note and log entry | a note and a log entry: made, changed… |
| Web link and board card | a link and a board card: made, changed… |
| Mind map | a mind map typed without the mouse…, a branch is dragged…, desktop: a mind map is a Markdown list… |
| Linked file that moves | desktop: files preview, dropped files link, and a moved one is found |
| Calendar | a calendar: added, hidden, shown, removed… |
| From the demo to the desktop | desktop: an empty folder starts with the first steps, and a demo copy can be brought in |

The desktop tests use a stand-in for the shell. The real file handling is tested by `npm run test:desktop`.
