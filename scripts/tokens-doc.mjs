// Writes docs/design/TOKENS.md from src/styles/tokens.css. `--check` fails if the document is out of date.
import { readFileSync, writeFileSync } from 'node:fs';

const file = 'docs/design/TOKENS.md';
const css = readFileSync('src/styles/tokens.css', 'utf8').replace(/@font-face[^}]*}/g, '');
let out = '# Token values\n\nGenerated from `src/styles/tokens.css` by `npm run docs:tokens`. Do not edit by hand.\n';
for (const [, comment, selector, body] of css.matchAll(/(?:\/\*([^*]*(?:\*(?!\/)[^*]*)*)\*\/\s*)?([^{}/]+)\{([^}]*)\}/g)) {
  const rows = [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => `| \`${name}\` | \`${value.trim()}\` |`);
  if (rows.length) out += `\n## \`${selector.trim().replace(/\s+/g, ' ')}\`\n${comment ? `\n${comment.trim().replace(/\s*\n\s*/g, ' ')}\n` : ''}\n| Token | Value |\n| --- | --- |\n${rows.join('\n')}\n`;
}
if (process.argv.includes('--check')) {
  let current = '';
  try { current = readFileSync(file, 'utf8'); } catch { /* Missing counts as out of date. */ }
  if (current !== out) { console.error(`${file} is out of date. Run: npm run docs:tokens`); process.exit(1); }
} else writeFileSync(file, out);
