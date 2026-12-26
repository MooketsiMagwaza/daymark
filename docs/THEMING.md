# Theming

All values are in `src/styles/tokens.css` and listed in [design/TOKENS.md](design/TOKENS.md).

- **Mode:** `data-theme="dark"` or `"light"` on `<html>`. System follows the device. A small script in `layouts/Document.astro` applies it before the first paint.
- **Accent:** `data-palette="daymark"`, `"orchid"`, or `"lagoon"`. Changes `--accent*` and chart colours only.
- **Context:** `.on-paper` and `.on-daylight` redefine the roles for everything inside them.
- **Tone:** `.yellow`, `.peach`, `.mint`, `.lilac`, `.sky` set `--tone` and `--tone-ink`. They never change with mode or accent, because they carry meaning.

To add an accent, copy an existing palette block, add it to `palettes` in `data.js`, then run `npm run docs:tokens` and `npm test`. Add its name to the contrast test too.
