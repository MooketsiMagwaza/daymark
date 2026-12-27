# Garden shed: a project from start to finish

This walks through one small project in the order you would do it. It takes about ten minutes. Follow along in the demo: open Daymark, choose **Take the tour**, then **Start my own** at the end.

[How everything works](HELP.md) · [Questions](FAQ.md) · [What can happen to each kind of record](LIFECYCLE.md)

## Before you begin

- **In a browser**, Overview opens with sample projects. In Settings, **Clear everything** starts empty. You can undo it.
- **On the desktop**, choose a folder. Daymark keeps its own files there and leaves everything else alone.

Overview then shows six first steps. Each ticks itself off when it is done, and the list leaves when all six are.

![Overview with the first steps](images/start-your-own.webp)

## 1. Start

Select **New project**. Name it "Garden shed", say what it is for, and give it a due date if it has one.

The project opens on an empty task list. Select **New task** and add "Draw the floor plan". Under **More options**, add two steps: "Measure the corner" and "Mark the door". A task does not need a date.

![The new project, before its first task](images/start.webp)

## Think it through

Open **Mind map** and select **New mind map**. Type "Garden shed" and press Enter. Tab starts a branch under it, and Enter starts another beside that one. Type what comes to mind. Escape stops writing.

When a branch is worth doing, open its ⋯ menu and choose **Make a task**. Any branches under it become the task's steps.

![A mind map of the shed](images/think-it-through.webp)

## 2. Gather

Open **Files** and select **Add files**. Add a web link to some plans you found. In the desktop app you can also link files and folders, or drag them in. They stay where they are.

Open **Notes** and write what the shed needs. It saves as you type.

![A link in the project's files](images/gather.webp)

## 3. Arrange

Open **Board**. Drag the plans and "Order the timber" in from **Not on the board**. Drag the link button on one card onto the other to connect them.

![Two connected cards on the board](images/arrange.webp)

## 4. Plan

Drag "Order the timber" onto tomorrow, at the bottom of the board. It gets the first free time that day. Open **Timeline** to see it, and use the arrows if tomorrow is in the next week. Drag it there to change the time.

![The week on the timeline](images/plan.webp)

## 5. Work

Overview shows what today holds. Select **Start** on "Draw the floor plan", open it, tick its steps, and select **Mark done**. Changed your mind? Select **Undo**, or press Ctrl+Z.

## 6. Record

Open the project's **Log** and write a sentence: "The corner is 12 cm shorter than I thought. The door moves to the long side." Finished tasks are already there.

The first steps are now done, so Overview goes back to showing only your day. **Map** shows how the parts connect.

![The map](images/see-how-it-connects.webp)

## 7. Finish

Tick the last task. The project asks whether it is finished. Select **Finish project** and write a closing line. It goes in the log.

The project leaves your lists. Find it under **Finished** on Projects, with everything still in it. **Reopen** brings it back.

![The finished project](images/finish.webp)

## Afterwards

- **Browser:** in Settings, **Export** saves everything in one file, and **Import** opens it again.
- **Desktop:** copy the Daymark folder. That is the whole backup.
- **From the browser to the desktop:** export in the browser, then **Bring in work from the demo** in the desktop app's Settings.

---

`tests/journey.mjs` follows these same steps on every test run. `npm run demo` films them and takes the pictures on this page.
