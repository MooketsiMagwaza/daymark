# Assets

All paths are inside `public/assets/`.

| File | Use |
| --- | --- |
| `mark.svg` | App mark and favicon |
| `brand/lockup-*.svg`, `wordmark-*.svg`, `mark-mono-*.svg` | Brand files. `light` is for light backgrounds, `dark` for dark ones |
| `brand/icon-180.png`, `icon-512.png` | App icons |
| `brand/share.png` | Link preview, 1200 × 630. Made by `npm run shots` |
| `daylight-hills.webp` | Today |
| `hills.webp` | The same landscape without its sky, for the product home |
| `hills-dusk.webp`, `hills-night.webp` | The same hills at sunset and at night, for the end of the product home |
| `film/` | The film, its first picture, and its words as captions. Made in `video/`, see [the film](../build/FILM.md). Its sounds are public-domain recordings, listed in [`video/foley/`](../../video/foley/README.md) |
| `toolbox.webp` | The build docs home. A stack of building pieces |
| `project-*.webp` | Project card objects, also on the product home |
| `screens/*.webp` | Photographs of the app with its sample projects. `npm run build && npm run shots` makes them again |
| `team-portraits.webp` | The sample person in the profile |

The sample documents in `public/samples/` (PDFs, tables, pictures, and a small program) are made by `npm run samples` from `scripts/samples/`. They are original, and every person, shop, and price in them is made up. The program was written for the sample and has not run on a real board.

The landscape, project objects, and portraits are AI-generated, as confirmed by the owner on 2026-12-26. The people are not real. They were made with OpenAI's image generation through Codex, on 2026-12-22 and 23. The prompts are in [ARTWORK_PROMPTS.md](ARTWORK_PROMPTS.md). The sunset and the night were made the same way on 2026-12-27, from the landscape. The project objects and the building pieces were made again, as one set, on 2026-12-30.

What that means, as far as could be checked; this is not legal advice:

- OpenAI's [Terms of Use](https://openai.com/policies/row-terms-of-use/) (rest of world, effective January 1, 2026; read December 26, 2026) assign the output to the person who made it: "we hereby assign to you all our right, title, and interest, if any, in and to Output", as far as the law allows. Europe has separate terms, which were not read again.
- The same terms say others may receive similar output, and that output must not be presented as made by a person when it was not. Say it is AI-generated wherever the artwork is credited.
- The [Service Terms](https://openai.com/policies/service-terms/) (updated December 14, 2026) have no rule about labelling or publishing generated images. They note that code from Codex may be subject to other people's licences.
- Images made wholly by AI may have no copyright protection in the US, so others may be free to reuse them. The AGPL in `LICENSE` covers the code.

Calendar files are read with [ical.js](https://github.com/kewisch/ical.js), under the Mozilla Public License 2.0. It is used unchanged.

The voice in the film is Kokoro, a synthetic voice under the Apache License 2.0.

Fonts in `public/fonts/` are Inter and Newsreader, under the SIL Open Font License included there.
