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

Thirty-eight seconds, 1080 × 1920, 60 frames a second, for a phone. The film above is calm and follows one card. Here pointers do everything, and nothing is cut: the camera flies from one place to the next, and stays long enough to look.

| Time | Picture | Words |
|---|---|---|
| 0:00 | A message is typed in a group chat, sent, and liked | Got an idea? |
| 0:02.7 | Three take hold of it and it stretches. It snaps, and the pieces are tasks | Pull it apart. |
| 0:04.5 | All three land on their days in one rattle, and the numbers under the week move | Give it a day. |
| 0:07 | One card is carried on. First to the tasks: the list makes room, and people join | See what's next. |
| 0:10 | To a page: two boxes are ticked and a line is typed | Write it down. |
| 0:13 | To a canvas. Five people bring a note each and hold them up while the song is silent. All land together at 0:16.8 | Make it together. |
| 0:18 | To a phone: three tasks are ticked, and 5h 45m left becomes 0m | Take it with you. |
| 0:21.5 | To the map, which grows as each kind of thing is turned on | See it connect. |
| 0:25 | To the projects, where the zine goes from 25% to 75% | Watch it grow. |
| 0:28 | Every card is pulled into one ring, and squeezed | |
| 0:30.5 | It lets go: one large tick | Done. |
| 0:32 | A flock of pointers writes the name | One home for a small team's ideas, pages, and days. |

The page, canvas, phone, map, and projects are the built app, photographed after each thing that is done in it. The map's lines and dots are drawn bolder than in the app, and all of it is fitted to the window. **The week, its cards, the column of tasks, the chat, and the five notes are not the app.** They are drawn for this film, the week after the reference the board was designed from, with sample data and made-up numbers. Daymark has no chat.

| File | |
|---|---|
| [`story/time.js`](../../video/story/time.js) | The one timeline, which picture and sound both read. It is counted in beats |
| [`story/story.js`](../../video/story/story.js) | The camera, the hands, the springs, and the drawing of a frame |
| [`story/goo.js`](../../video/story/goo.js) | Shapes that melt together, drawn as distances so that they end as exactly the card |
| [`story/board.js`](../../video/story/board.js) | The week, the column of tasks, the numbers, and the chat |
| [`story/render.mjs`](../../video/story/render.mjs) | Uses the app and photographs it, draws four moments for each picture, and writes the files |

```sh
npm run build && cd video && npm ci
npm run story                       # to video/out/story, with the desk's sounds, and silent
npm run story -- --serve            # or watch it live
```

It is timed to a song of 70 beats a minute that is not in this repository, because it is not mine to share. `--song` adds one to a copy outside it.

## The pictures in the walkthrough

`npm run demo` runs [the journey test](../../tests/journey.mjs) slowly and takes the pictures for [the walkthrough](../guide/README.md). It can also speak: the voice is [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open model that runs on your computer. Its setup is at the top of [`voice.py`](../../scripts/voice.py). The narrated film was on the product home until 0.7; it showed too much at once.
