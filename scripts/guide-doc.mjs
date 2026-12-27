// Writes docs/guide/HELP.md and docs/guide/FAQ.md from src/scripts/help-content.js. `--check` fails if they are out of date.
import { readFileSync, writeFileSync } from 'node:fs';
import { lifecycle, questions, topics } from '../src/scripts/help-content.js';

const text = value => value.replace(/([*_`<>])/g, '\\$1');
const note = 'Generated from `src/scripts/help-content.js` by `npm run docs:guide`. Do not edit by hand.';
const files = {
  'docs/guide/HELP.md': `# How Daymark works\n\n${note} The same text is in the app under Help.\n\n## A project, start to finish\n\n${lifecycle.map((stage, index) => `${index + 1}. **${stage.title}.** ${text(stage.text)}`).join('\n')}\n${topics.map(group => `\n## ${group.group}\n${group.items.map(item => `\n### ${text(item.title)}\n\n${text(item.text)}\n\n${item.steps.map((step, index) => `${index + 1}. ${text(step)}`).join('\n')}\n${item.more ? `\n${text(item.more)}\n` : ''}`).join('')}`).join('')}`,
  'docs/guide/FAQ.md': `# Questions\n\n${note}\n${questions.map(group => `\n## ${group.group}\n${group.items.map(({ q, a }) => `\n**${text(q)}**\n\n${text(a)}\n`).join('')}`).join('')}`,
};
for (const [file, content] of Object.entries(files)) {
  if (!process.argv.includes('--check')) { writeFileSync(file, content); continue; }
  let current = '';
  try { current = readFileSync(file, 'utf8'); } catch { /* Missing counts as out of date. */ }
  if (current !== content) { console.error(`${file} is out of date. Run: npm run docs:guide`); process.exit(1); }
}
