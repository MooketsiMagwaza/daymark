# How this look was made, and how to make it again

Everything you asked for, in order, what each request changed, and a cleaned-up prompt to reuse in another project.

- [Short version](#short-version)
- [The reusable prompt](#the-reusable-prompt)
- [Artwork prompts](#artwork-prompts)
- [Your original messages](#your-original-messages)
- [What to do differently next time](#what-to-do-differently-next-time)

## Short version

Three reference images set the look. Your corrections did the rest.

| Reference | What it gave |
| --- | --- |
| 1. Sky-blue productivity dashboard | Big serif greeting, huge percentage, white agenda cards over a pale sky, green hills along the bottom, yellow summary tile |
| 2. Dark car rental app | Near-black screens, saturated yellow and coral cards, one large object breaking into each card, faces and a rating line, generous rounding |
| 3. Calendar and urgent tasks | Paper-white week calendar beside a dark column of coloured task cards, with statistics panels underneath |

The images are in `references/` on your computer. That folder is left out of Git because they are other designers' work. You described them as coming from an open-source designers' pack; confirm that pack's licence before publishing them.

| Step | You asked for | It changed |
| --- | --- | --- |
| 1 | A static dashboard from three images, with states, hovers, morphs, loaders | First version |
| 2 | More pages, drag with resistance, popups that reposition, a brand | Timeline drag, dialogs, the Daymark name |
| 3 | "Does that look like the reference to you??" | Purple dusk replaced by daylight and hills |
| 4 | A closer match, above all the timeline and cards | Paper calendar, dark queue, statistics |
| 5 | The car cards; every number should show where it comes from | Project cards with objects; source panels |
| 6 | Notion, calendar, Jira, Slack, and Outlook in one | Notes, Issues, Chat, Mail |
| 7 | Full screen, documented, themeable | Full-width layout, palettes |
| 8 | One navigation: top bar for the landing page, sidebar elsewhere; grass and wind | The shared frame and moving scene |
| 9 | One locked design system, no one-off screens, instant, nothing jumps | Tokens, one card with variants, `/design/`, the automatic check |
| 10 | A local home for personal projects with files, a board, and a schedule | The present product |

## The reusable prompt

Attach your references, fill in the brackets, and send this as one message. It states at the start what took ten rounds here.

```text
Build [PRODUCT], for [WHO], so they can [MAIN JOB].

REFERENCES
Image 1 is for: [mood and landing, e.g. pale sky, serif greeting, white cards]
Image 2 is for: [cards, e.g. saturated colour, one large object per card, dark screens]
Image 3 is for: [the working screen, e.g. light calendar beside a dark queue]
Before writing code, list what you see in each: layout, spacing, type, colour, card
anatomy, icons, states. Match structure and proportion closely. Use original names,
text, logo, and artwork.

LOOK
- Three materials: a bright scene for arriving, near-black for working, warm paper for
  writing and scheduling.
- Interface type: Inter. Greetings and headlines only: Newsreader, large and tight.
- Pastel tones, each with one meaning everywhere: yellow [..], coral [..], mint [..],
  lilac [..], sky [..]. Never decorative.
- Rounding by size: 8 controls, 12 small cards, 16 cards and dialogs, 24 hero cards.
- Spacing: 4 px base. 8 inside a group, 16 between groups, 24 or more between sections.
- Text no smaller than 11 px, with 4.5:1 contrast in dark and light.

SYSTEM FIRST
1. Put every value in one tokens file.
2. Build one component of each kind with variants. One card, not a card per screen.
3. Build a /design page that shows every token, component, state, and page template.
4. Only then build screens, by arranging those parts.
5. Add a check that fails the build on any colour, size, radius, or timing outside the
   tokens. Write a skill file with the rules so later work follows them.

BEHAVIOUR
- Copy familiar apps for the basics: sidebar left, main action top right, details slide
  in from the right, search on Ctrl+K. Top bar on the landing page only.
- Every tab answers in the same frame. No loading screen for data you already have.
- One easing curve, three durations (100, 160, 240 ms). Things fade in over a short
  distance and leave at once. Nothing jumps.
- Define click, double-click, right-click, hover, scroll, drag, and keyboard. Right-click
  opens the same menu as the ... button.
- Every number opens the records behind it. Every change can be undone.
- Forms: good defaults, few fields first, accept loose input ("2pm"), show errors beside
  the field without moving anything.
- For real waits: skeleton after 150 ms, name the step after 1 s, progress and a way out
  after 10 s. Never invent a wait.

PAGES
[list them, each with the one thing a person does there]

DELIVER
- Demo data that makes sense together, with dates relative to today.
- Works at 390, 768, and 1440 px, by keyboard, and with reduced motion.
- README, changelog, dev log, and small Git commits. Do not credit yourself.
- Open it in a real browser, compare it with the references side by side, list the
  differences, and fix them before telling me it is done.
```

## Artwork prompts

Used with Codex image generation. Text exactly as sent.

**Hills** (`daylight-hills.webp`)

> Wide panoramic hero background artwork for an airy sky-blue productivity dashboard. Ultra-wide 3:1 panoramic landscape, use case photorealistic-natural. Classic rolling green grass hills on a sunny morning, with small delicate textured blades, warm lime highlights and deeper olive-green in the folds. One hill rises gently from near the bottom left to just under one-third up from the bottom on left-middle; valley in middle; a broad rolling hill lightly rises on the right. The grass and horizon must remain entirely within the bottom 32 percent of the composition across the whole image. Above the ridgeline the top 68 percent is an uninterrupted smooth airy pastel blue sky (#cbe9fa to #d2edfc), with just a few very faint thin misty whites close to the horizon. Luxurious modern editorial landscape photograph, clean simple shape and soft atmospheric moisture. Broad scope, quiet morning, distinct dimensional carefully lit hills. No sun disk, flowers, buildings, trees, paths, rocks, people, text, or graphics. Unframed edge-to-edge picture.

**Project objects** (`project-*.webp`, transparent background)

> Make a single wide, three-column, equal-width transparent contact sheet of three isolated photorealistic industrial design studio objects for premium editorial web product cards. Each object wholly within its own third, wide empty gutters, no overlap; same sculptural photographic treatment. Left third: one bold glossy cobalt-blue compact open laptop, floating in diagonal three-quarter perspective, the screen dark and blank with a subtle bright blue reflection, view from above, strong deep blue silhouette. Middle third: one black and coral-red professional drawing tablet and a short coral stylus lying on it, diagonal three-quarter view facing the viewer, monochromatic coral detailing. Right third: one dark forest-green precision desktop timer with a circular analog face and a brushed green housing, three-quarter view, physical dial, sculptural modern object. Similar relative scale in each third, individually isolated with REAL ALPHA transparency all around, very crisp silhouettes suitable for compositing. High-end design catalog photography, softly lit but clear contrast, detail, forward diagonal perspective, no typography, no grid lines, no brand, no watermark, no surface or base, no background.

**Portraits** (`team-portraits.webp`)

> Generate a perfectly edge-to-edge 2x2 contact sheet of four separate, original contemporary design studio staff avatar photos. Precisely equal square quadrants split at exact horizontal and vertical center, no gaps or frames. Each quadrant is a tight professional head-and-neck photo with face in the exact center of its own square for cropping to a small circular avatar. Top left: short dark curly-haired brown-skinned person against muted golden yellow. Top right: young East Asian man with neat hair against teal. Bottom left: a woman with dark swept-back hair and tan skin against warm pink. Bottom right: a man with medium brown skin, shaved hair and subtle eyeglasses against mint. Straight at camera view, natural facial expressions, casual studio clothing, rich editorial lighting and realistic true photographic color. All faces similarly sized and clear at tiny scale. No type, other people, numbers, margins, circular frames or logos.

**First landscape, replaced after step 3** (`focus-landscape.webp`, removed in 0.5.0; in git before that)

> Create a wide cinematic landscape photograph for an editorial productivity dashboard hero, an original magical-realism landscape. Soft rolling hills of dense short grass from foreground left to a smoothly curving rising ridge on the right, lit in dark eggplant, amethyst and lavender. Very fine real grass texture and visible film grain. Atmospheric violet dusk sky fading to warm rose peach along the distant horizon, distant layers of smooth darker hills. One large softly glowing pale peach full sun, at about 74% from left and 44% from top, directly above the far ridge. The left third is naturally dark violet and low contrast, clear for overlaid white interface text. Middle and right, especially the sun, are bright and beautiful. Important features all fit in central horizontal half of image height, for cropping to a wide panoramic banner. Straight on expansive view, elegant high-end cinematic color grading, vibrant saturated lavender but no neon, matte dusk, sense of calm focus. Fill the entire image with the landscape. No text, people, buildings, interfaces, frames or watermarks.

What makes these work: say where things sit in percentages, give the exact background colours, ask for several objects in one image so they share light and style, and list what must not appear.

## Your original messages

Spelling as typed. Requests to reopen the browser are left out.

**2026-12-22, with the three images**

> make a project and folder in here for e dashbaord site bases on these UI's
> it ccan be a static site with only demo data
> just break down the UI, anaylse how it's interactions would be, the landing page, the dashbaord page setting, think of button interactions, state changes, hovers, hpw some ui elments bend and morph etc
> scene changes, skelton frames, loaders etc

> have multiple other pages, think of the pop up interractions, how data would rag alone the time line, resistance, how omdals and poppups reposition acoring to space, animation durations
> other psosibele screens, the brand, responsinve ness etc
> this should just be a template for now

> have this be an astro site
> but don't attribute yourself at all

**2026-12-23**

> does that look like the refrence to you??

> close, but not close enought, there's still a lot missing, I want a 1 to 1 copy
> escpecialy the ime line is missing a lot

> especially the card desing with the mothuuiing icons etc, also you can 1 to 1 match it, it's form an open source designers pack

> whatr about the car card designs?
> also where ever there is data there shpould be a page, popup modakl, b ottom sheet etc, that shows how it gets
> also try have view and page consitency
> there should be the product home page, which is hte landing, then there should be the actuall dashbaord UI etc
> with a notion like text a notes editor
> but slack too, and jira issue list make etc
> so imagine, notion, notion calndar, jira, slack, outlook, and teams had a babby

> have it also be more full screen
> and document everything, add cchangelogs, devlogs, updated readme, modualr css and re theming etc

> theres's a discrapancy betwen using the sidebar UI and also using the top nav bar
> pic one, navbar for laning, sidebar for erything else
> also the oevrview page is mising the grass and the aire wind efect etc
> also that could also be the landing page with we move around the names etc
> it could also be the homepage with some tweaks and redigns

**2026-12-26**

The design-system request is kept whole in [ORIGINAL_REQUEST.md](ORIGINAL_REQUEST.md). Then:

> basically an entire centralized place for a workplace environment, right? [...] should this be an open source portfolio project where it's a local hosted thing with its own file system and file tree. [...] it makes graph nodes and tree links and everything, where you can design and sketch your whole schedule and links to certain nodes, certain tags, folder systems and everything, and have your own product timeline for your own hobbyist projects

> I accept this direction. So go with the full overhaul.

## What to do differently next time

1. **Say what each image is for.** The first version guessed the mood and came out purple. One line per image avoids that.
2. **Ask for the system before the screens.** Here it came last, and every screen had to be rebuilt.
3. **Decide who it is for before adding features.** Chat, mail, and meetings were built, then removed.
4. **Ask for a side-by-side check.** "Compare it with the reference and list what is missing" was the most useful correction you gave.
5. **To start from this look directly,** copy `src/styles/tokens.css`, the component styles, `src/scripts/ui.js`, `src/pages/design.astro`, `scripts/check-design.mjs`, and `.claude/skills/daymark-design/`. Then change the tokens. Daymark's licence applies to that code; as its owner you can reuse it freely.

## Added on 2026-12-27, for the product home and build docs

Each was one request to Codex with a picture attached.

**Night** (attached: the landscape)

> Edit the attached image. Keep the exact same hills, camera, horizon and composition. Change only the time to a clear late night: deep violet-navy sky with a few small sharp stars and no moon, cool moonlight from the upper right grazing the grass tips, dark blue-green grass with visible blades and soft shadows in the dips. Photographic, calm, no people, no buildings, no text.

**Sunset** (attached: the landscape)

> Edit the attached image. Keep the exact same hills, camera, horizon and composition. Change only the time to the last minutes of sunset: smooth peach-to-coral sky, soft mauve at the top, no clouds with hard edges, no visible sun, warm low light raking across the grass, long soft shadows. Photographic, calm, no people, no buildings, no text.

**Toolbox** (attached: the three project objects, for style only)

> Matte, saturated, soft studio light, clean 3D product render. Make one new object in exactly that style: an open wooden-and-bright-yellow toolbox seen from a three-quarter view, holding a folding ruler, a coral screwdriver, a mint tape measure, a cobalt pencil and a rolled paper plan. Neat, believable, a little playful. Truly transparent background, no floor, no text, no logos.

What worked: ask for one change, name what must stay the same, and attach the picture it should match.
