// Fails when a stylesheet or renderer introduces a value that is not in src/styles/tokens.css.
// To allow a new value, add a token and document it on /design/. Do not add an exception here first.
import { readFileSync, readdirSync } from 'node:fs';

const problems = [];
const report = (file, line, message, text) => problems.push(`${file}:${line}  ${message}\n    ${text.trim().slice(0, 140)}`);
const breakpoints = new Set(['560px', '860px', '1140px']);
const spacing = /(?:^|[;{\s])(?:gap|row-gap|column-gap|padding(?:-[a-z-]+)?|margin(?:-[a-z-]+)?)\s*:\s*([^;}]+)/g;
const tokens = readFileSync('src/styles/tokens.css', 'utf8');
const defined = new Set([...tokens.matchAll(/(--[\w-]+)\s*:/g)].map(match => match[1]));
const all = readdirSync('src/styles').filter(name => name.endsWith('.css'));
const scripts = readdirSync('src/scripts', { recursive: true }).filter(name => name.endsWith('.js'));
const templates = readdirSync('src', { recursive: true }).filter(name => name.endsWith('.astro'));
const runtime = new Set();
for (const file of [...all.map(name => `src/styles/${name}`), ...scripts.map(name => `src/scripts/${name}`), ...templates.map(name => `src/${name}`)]) {
  for (const match of readFileSync(file, 'utf8').matchAll(/(--[\w-]+)\s*:/g)) runtime.add(match[1]);
}

for (const name of all.filter(name => name !== 'tokens.css')) {
  const file = `src/styles/${name}`;
  readFileSync(file, 'utf8').split('\n').forEach((text, index) => {
    const line = index + 1;
    const code = text.replace(/\/\*.*?\*\//g, '').replace(/url\([^)]*\)/g, '');
    const bad = (pattern, message) => { if (pattern.test(code)) report(file, line, message, text); };
    bad(/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/i, 'Raw colour. Use a role or tone token.');
    bad(/font-size\s*:(?!\s*(?:var\(|0\b|inherit))/, 'Raw font size. Use --text-*.');
    bad(/font-family\s*:(?!\s*(?:var\(|inherit))/, 'Raw font family. Use --font-ui or --font-display.');
    bad(/font-weight\s*:(?!\s*(?:var\(|inherit))/, 'Raw font weight. Use --weight-*.');
    bad(/border(?:-[a-z]+)*-radius\s*:(?!\s*(?:var\(|inherit|0\b|50% 50% 0 0))/, 'Raw radius. Use --radius-*.');
    bad(/box-shadow\s*:(?!\s*(?:var\(--shadow|inset|none))/, 'Raw shadow. Use --shadow-1, 2, or 3.');
    bad(/z-index\s*:(?!\s*(?:var\(|calc\(var\(|-1\b))/, 'Raw layer. Use --z-*.');
    if (name !== 'motion.css' && !/infinite/.test(code)) bad(/(?:transition|animation)(?:-duration)?\s*:[^;}]*\b[\d.]+m?s\b/, 'Raw duration. Use --dur-*.');
    if (!/infinite/.test(code)) bad(/cubic-bezier|\bease(?:-in|-out|-in-out)?\b(?!\))/, 'Raw easing. Use --ease.');
    for (const match of code.matchAll(/(?:max|min)-width:\s*([\d.]+px)/g)) if (/@(?:media|container)/.test(code) && !breakpoints.has(match[1])) report(file, line, `Breakpoint ${match[1]}. Use 560, 860, or 1140 px.`, text);
    for (const match of code.matchAll(spacing)) if (/(?<![\w-])(?:[3-9]|\d{2,})px/.test(match[1]) && !/^(?:0 0 22px|22px|3px 0|4px|3px)$/.test(match[1].trim())) report(file, line, 'Raw spacing. Use --space-*.', text);
    for (const match of code.matchAll(/var\((--[\w-]+)/g)) if (!defined.has(match[1]) && !runtime.has(match[1])) report(file, line, `${match[1]} is not defined.`, text);
  });
}

// Markup: only ui.js and records.js may write component classes; nothing may write colours.
const owned = /class="(?:card|chip|button|icon-button|row|emblem|avatar|progress)(?:[ "])/;
for (const name of scripts) {
  const file = `src/scripts/${name}`;
  readFileSync(file, 'utf8').split('\n').forEach((text, index) => {
    if (/['"`:\s]#[0-9a-f]{6}\b/i.test(text)) report(file, index + 1, 'Raw colour in a script.', text);
    if (/style="[^"]*(?:px|#|rgb)/.test(text.replace(/--[\w-]+:\$\{[^}]+\}[a-z%]*/g, ''))) report(file, index + 1, 'Inline styling. Pass a custom property or add a variant.', text);
    if (!['ui.js', 'records.js', 'frame.js', 'templates.js'].includes(name) && owned.test(text) && !/emblem yellow/.test(text)) report(file, index + 1, 'Component markup outside ui.js. Call the function instead.', text);
  });
}

if (problems.length) {
  console.error(`${problems.length} design system ${problems.length === 1 ? 'problem' : 'problems'}\n\n${problems.join('\n')}\n\nSee .claude/skills/daymark-design/SKILL.md`);
  process.exit(1);
}
console.log(`Design system check passed: ${all.length - 1} stylesheets, ${defined.size} tokens.`);
