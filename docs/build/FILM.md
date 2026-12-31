# The film

Twenty-five seconds, 1920 × 1080, 60 frames a second. It follows one card: an idea on a canvas becomes a task, gets a day, and is finished by someone else. Everything in it was filmed from the real app, with two people on a real team server. Only the laptops are drawn.

[Watch it, with sound](../../public/assets/film/daymark.mp4)

## The rule

**One thing to look at.** Someone who saw an earlier film of mine did not know whether to read the words or watch the screen, nor which part of the screen. So:

1. One card carries the whole film. It never leaves the picture.
2. Only that card has its own colours. The rest of the app is a faint print in one flat colour.
3. Words stand right above the card, four at most. They are there for at least three quarters of a second before anything moves, and step back when it does.
4. Each scene begins where the last one ended.

`npm run check` in `video/` measures this at every frame: how far the thing to look at moves, and how far it is from the words.

## Second by second

| Time | Picture | Words | Ground |
|---|---|---|---|
| 0:00 | The name, in small cards, one letter after the other | | Black |
| 0:01.5 | They gather into one sticky note | | Violet, spreading from it |
| 0:03 | "Print the cover" is written on it | Start with an idea. | Violet |
| 0:06 | A right-click, and one line of the menu | Make it a task. | Violet |
| 0:08.5 | The note is a task | | Blue, spreading from it |
| 0:10 | The task on the calendar. It is picked up | Give it a day. | Blue |
| 0:12 | The camera pulls back while it is still in the hand: two laptops | Everyone sees it. | The room, black |
| 0:14.5 | It is put down on Friday. The other laptop changes | | |
| 0:16 | Into the other screen, a page of Jun's with the same task in it | Jun finishes it. | Blue |
| 0:18 | A tick | Done, for everyone. | Mint, spreading from the tick |
| 0:20 | The card comes apart and spells the name | One home for a small team's ideas, pages, and days. | Black |

## How it is made

| Step | |
|---|---|
| [`tools/capture.mjs`](../../video/tools/capture.mjs) | Starts a team server, signs two people in, and works the app by hand. The page's clock moves only when a picture has been taken, so 60 frames a second are never late. It also writes down where the card and the pointer are |
| [`src/direction.ts`](../../video/src/direction.ts) | When, where, and which colour. Pure numbers |
| [`src/stage.ts`](../../video/src/stage.ts) | Draws a frame with [three.js](https://threejs.org): the screens, the laptops, and a shutter's blur made of 12 to 32 moments |
| [`src/Film.tsx`](../../video/src/Film.tsx) | The words, the pointer, and the name, put together with [Remotion](https://remotion.dev) |
| [`tools/sound.mjs`](../../video/tools/sound.mjs) | A desk: paper, a pencil, a trackpad, and a counter bell, each on the frame where it is seen |
| [`tools/loop.mjs`](../../video/tools/loop.mjs) | The silent loop in the README |

```sh
npm run build                    # the app, which is what gets filmed
cd video && npm ci
npm run capture && npm run check && npm run sound
npm run render && npm run loop   # needs Chromium and ffmpeg
```

The laptops, the lamps, and the way of filming come from [Tandem](https://github.com/MooketsiMagwaza/tandem), another project of mine. Remotion is free for one person and for small companies; [its licence](https://remotion.dev/license) says who has to pay. Nothing of it is in the app.

## The story

A team takes a sketchbook zine from a chat to the printer in 38 seconds. The frame is 1080 × 1920 at 60 frames a second.

| Time | Picture | Words |
|---|---|---|
| 0:00 | A message is typed in a group chat, sent, and liked | Got an idea? |
| 0:02.7 | Three take hold of it and it stretches. It snaps, and the pieces are tasks | Pull it apart. |
| 0:04.5 | All three land on their days in one rattle, and the numbers under the week move | Give it a day. |
| 0:07 | The list of zine tasks makes room for “Send to print” | Set priorities. |
| 0:10 | On the printer's page, Jun ticks two boxes and adds a note about blue ink | Plan the print. |
| 0:13 | Five people bring their ideas to the canvas. All five notes land at 0:16.8 | Pick a cover. |
| 0:18 | The winning sketch lifts off the canvas. Three copies of *Rain* fan out | The rain one. |
| 0:20.5 | The cover becomes the project thumbnail on the phone. The same three tasks from the calendar are ticked two beats apart | Off to print. |
| 0:28 | At 100%, the cards gather into a ring | |
| 0:30.5 | The ring snaps into one large tick | Done. |
| 0:32 | A flock of pointers writes the name | One home for a small team's ideas, pages, and days. |

The printer's page and the canvas are pictures of the built app. The chat, calendar, task list, five notes, cover and phone screen are drawn for the film. The phone uses the same colours and tasks as the calendar. Daymark's mobile dashboard has its own layout, and Daymark has no chat.

| File | |
|---|---|
| [`story/time.js`](../../video/story/time.js) | The one timeline, which picture and sound both read. It is counted in beats |
| [`story/story.js`](../../video/story/story.js) | The camera, the hands, the springs, and the drawing of a frame |
| [`story/goo.js`](../../video/story/goo.js) | Shapes that melt together, drawn as distances so that they end as exactly the card |
| [`story/board.js`](../../video/story/board.js) | The week, the column of tasks, the numbers, and the chat |
| [`story/edition.js`](../../video/story/edition.js) | The illustrated cover, the stack of copies and the phone checklist |
| [`story/render.mjs`](../../video/story/render.mjs) | Uses the app and photographs it, draws four moments for each picture, and writes the files |

```sh
npm run build && cd video && npm ci
npm run story                       # to video/out/story, with the desk's sounds, and silent
npm run story -- --serve            # or watch it live
```

It is timed to a song of 70 beats a minute that is not in this repository, because it is not mine to share. `--song` adds one to a copy outside it.

## The pictures in the walkthrough

`npm run demo` runs [the journey test](../../tests/journey.mjs) slowly and takes the pictures for [the walkthrough](../guide/README.md). It can also speak: the voice is [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open model that runs on your computer. Its setup is at the top of [`voice.py`](../../scripts/voice.py). The narrated film was on the product home until 0.7; it showed too much at once.
