# The film

## On the home page

[From idea to print](../../public/assets/film/form-01.mp4) follows Studio North's yellow card from a chat to a finished zine. It uses the 2,206-frame widescreen Form 01 edit with the effects from `video/story/sound.mjs`. The desktop picture is 1080p at 60 fps. At widths up to 860 pixels the player offers a [720p copy](../../public/assets/film/form-01-mobile.mp4) at 30 fps. Both use the same 48 kHz stereo effects, [English captions](../../public/assets/film/form-01.vtt) and a cover frame at 17.4 seconds. The music mix stays in local review.

## Original landscape film

Start with the [production and QA guide](FILM-QA.md) and the [timestamped cut review](FILM-REVIEW.md). The rules below describe the original landscape film. Other treatments can use different staging.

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

A team takes a sketchbook zine from a chat to the printer in 37 seconds. The frame is 1080 × 1920 at 60 frames a second.

| Time | Picture | Words |
|---|---|---|
| 0:00 | A message is typed in a group chat, sent, and liked | Got an idea? |
| 0:02.7 | Three take hold of it and it stretches. It snaps, and the pieces are tasks | Pull it apart. |
| 0:04.5 | All three land on their days in one rattle, and the numbers under the week move | Give it a day. |
| 0:07 | The list of zine tasks makes room for “Send to print” | Set priorities. |
| 0:10 | On the printer's page, Jun ticks two boxes and specifies black ink on lime stock | Plan the print. |
| 0:12.1 | Jun opens the cover map. Five coloured branches connect to the proof and the notes land at 0:17 | Build a cover. |
| 0:18 | The selected proof comes off the grid. Three copies of *Form* fan out | Form Nº 01. |
| 0:21 | The cover becomes the project thumbnail on the phone. The same three tasks from the calendar are ticked three pulses apart | Off to print. |
| 0:26.5 | At 100%, the cards gather into a ring | |
| 0:29.6 | The ring snaps into one large tick | Done. |
| 0:30.9 | A flock of pointers writes the name | One home for a small team's ideas, pages, and days. |

The printer’s page is captured from the built app with a film-specific link over the bottom. The chat, calendar, task list, mind map, cover and phone are drawn for the film. The phone uses the same colours and tasks as the calendar. Daymark's mobile dashboard has its own layout, and Daymark has no chat.

| File | |
|---|---|
| [`story/time.js`](../../video/story/time.js) | The one timeline, which picture and sound both read. It is counted in beats |
| [`story/story.js`](../../video/story/story.js) | The camera, the hands, the springs, and the drawing of a frame |
| [`story/goo.js`](../../video/story/goo.js) | Shapes that melt together, drawn as distances so that they end as exactly the card |
| [`story/board.js`](../../video/story/board.js) | The week, the column of tasks, the numbers, and the chat |
| [`story/edition.js`](../../video/story/edition.js) | The mind map, the stack of copies and the phone checklist |
| [`story/render.mjs`](../../video/story/render.mjs) | Captures the page, draws subframes for motion blur and writes the files |

```sh
npm run build && cd video && npm ci
npm run story                       # to video/out/story, with the desk's sounds, and silent
npm run story -- --serve            # or watch it live
```

The cut runs at 129 BPM with three subframes per picture for the review export (`SHUTTER=3`). The `--song` option takes a local file and a folder outside Git.

### Reviewing a cut

The four portrait timelines share the same scene controls, shot cues and effects. Switching the track changes the timing. The default remains v7. The longer print sequence adds a [three.js book](../../video/story/press.js) with 16 moving leaves, five illustrated spreads and a chase through the loose sheets.

| STORY_CUT | Frames | Map lands | Large tick | Review filename |
|---|---:|---:|---:|---|
| vogue | 2206 | 17.02 s | 29.57 s | daymark-story.mp4 |
| original | 2263 | 16.80 s | 30.52 s | Daymark - Snoh Aalegra.mp4 |
| kt | 2346 | 19.10 s | 32.33 s | Daymark - ktmelodies.mp4 |
| press | 3000 | 18.03 s | 43.77 s | Daymark - Fitzpleasure - Form.mp4 |

Use the video directory after the build. The layout check photographs the printer’s page unless you add `-- --again` to reuse captures from the same cut. It checks the link response, arrival of the map, continuity of the artwork, phone card bounds, navigation clearance, thumbnail, check timing and progress throughout the settled hold. The export check decodes the MP4, compares its streams with the selected timeline and measures the mix. Use `--silent` after the filename for the silent master.

```sh
export STORY_CUT=kt
npm run qa:story
npm run story -- --again --stills 806,808,891,1146,1401 out/kt-proof
npm run story -- --again
npm run qa:export -- out/story-kt/daymark-story-silent.mp4 --silent
```

The render directory is `out/story` for Vogue and `out/story-$STORY_CUT` for the others. The local `--song` option writes `daymark-story.mp4`. Use a separate empty destination per cut, then give each mixed file its review name. To build the offline player beside them run `node tools/review.mjs "$REVIEW_FOLDER"` with that folder set. Open `Film review.html`. Select a shot and change the cut to compare the same event. **Save report** writes the current cut’s checks and notes to a text file. Save before closing the tab. **Open local file** also works with a different project.

## Five directions for the second story

Treat A–E as motion studies. The [independent review](FILM-REVIEW.md) explains which decisions to revisit before finishing them. Each direction is 50 seconds at 1080 × 1920 and 30 fps. The [renderer](../../video/field/render.mjs) uses a portrait canvas. Each script holds its shot list, camera moves, copy and drawing instructions. The [review page](../../video/field/boards.mjs) pairs each shot with a still and a playback cue.

| Film | Project | What changes at 27.10 seconds |
|---|---|---|
| [A · Night Run](../../video/field/A.js) | A race poster | The publish control opens onto a road full of chasing pointers |
| [B · Night Shift](../../video/field/B.js) | Rooftop radio | The broadcast goes live across the displays |
| [C · First Light](../../video/field/C.js) | A concert at sunrise | Light exposes the first colour of the poster |
| [D · In an instant](../../video/field/D.js) | An instant camera | The drawing becomes a camera in studio light |
| [E · Room for two](../../video/field/E.js) | A supper club | A team rotates the table to fit two more guests |

Run from the project root after building the app. For E, prepare silent JPEG sequences in the folder named by `FOOTAGE`. The original stock clips are [5475311](https://www.pexels.com/video/young-graphic-designers-working-together-5475311/) and [7686671](https://www.pexels.com/video/a-team-planning-and-discussing-ideas-7686671/) on Pexels.

```sh
export FOOTAGE="$PWD/video/out/footage"
mkdir -p "$FOOTAGE"
for id in 5475311 7686671; do
  ffmpeg -i "$id.mp4" -an -vf fps=30 -start_number 0 -q:v 3 "$FOOTAGE/$id-%d.jpg"
done
for id in A B C D E; do
  node video/field/render.mjs "$id" --boards
  node video/field/render.mjs "$id"
done
node video/field/boards.mjs
```

The silent masters are in `video/out/field`. Put the five films named `A-Night-Run.mp4`, `B-Night-Shift.mp4`, `C-First-Light.mp4`, `D-In-an-Instant.mp4` and `E-Room-for-Two.mp4` next to `Storyboards.html` to enable playback. Keep the music and mixed films outside the repository.

## Three object studies

Three 12-second studies use a shared [lighting and camera setup](../../video/objects/stage.js). Each starts 22.10 seconds into the local recording, with the first impact at frame 300. These are imaginary machines for a portfolio film. They have no connection to user data.

Run from the root with dependencies installed here and in `video`. Use Chromium with WebGL 2 and FFmpeg. Give the mixer a recording you have locally and a private output directory outside this checkout.

```sh
node video/objects/render.mjs press --audit
node video/objects/render.mjs flip --audit
node video/objects/render.mjs orbit --audit
node video/objects/render.mjs press --frames 0.5,4.9,5.1,7.7,11
for id in press flip orbit; do
  node video/objects/render.mjs "$id"
done
node video/objects/mix.mjs "$TRACK" "$PRIVATE_OUTPUT"
```

Silent renders go to `video/out/objects`. The [framing check](../../video/objects/audit.js) walks all three animations at 60 fps. It projects the corners of the selected subject and the moving edges of the paper through the lens. The margins in each row are the closest side, top and bottom distances in pixels. A held shot also checks that the projected subject moves less than 0.05 pixels from the first held frame.

For Print, follow the dial, the press through release, then the full receipt. For Departures, the hinge detail gives way to a stationary view of the entire board before it changes. For Midnight, the test checks the displayed date throughout the sequence and the alignment of all three hands at frame 426. Inspect the actual exports for obscured type, lighting, panel motion and the timing of the first impact.

## The pictures in the walkthrough

`npm run demo` runs [the journey test](../../tests/journey.mjs) slowly and takes the pictures for [the walkthrough](../guide/README.md). It can also speak: the voice is [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open model that runs on your computer. Its setup is at the top of [`voice.py`](../../scripts/voice.py). The narrated film was on the product home until 0.7; it showed too much at once.
