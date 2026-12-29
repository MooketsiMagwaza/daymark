// Makes the sample documents in public/samples from scripts/samples, their small pictures, and the list the sample workspace reads.
// Run it after changing a document: npm run samples. Needs Chromium and pdftoppm (poppler).
import { execFile } from 'node:child_process';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import playwright from 'playwright-core';
import { portfolio } from './samples/portfolio.mjs';
import { timer } from './samples/timer.mjs';
import { zine } from './samples/zine.mjs';

const run = promisify(execFile);
const root = 'public/samples';
const font = (await readFile('public/fonts/figtree.woff2')).toString('base64');
const style = `<style>@font-face{font-family:Figtree;src:url(data:font/woff2;base64,${font});font-weight:300 900}${await readFile('scripts/samples/style.css', 'utf8')}</style>`;
const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
const list = {};
await rm(root, { recursive: true, force: true });
try {
  await Promise.all([...portfolio, ...zine, ...timer].map(async item => {
    const file = join(root, item.path);
    const thumb = join(root, 'small', `${item.path.replaceAll('/', '-')}.webp`);
    await Promise.all([mkdir(dirname(file), { recursive: true }), mkdir(dirname(thumb), { recursive: true })]);
    if (item.text) await writeFile(file, item.text());
    else {
      const page = await browser.newPage({ viewport: { width: item.width || 1000, height: item.height || 1000 } });
      await page.setContent(`<!doctype html><html lang="en"><title>${item.path.split('/').at(-1)}</title><meta charset="utf-8">${style}<body>${item.html()}</body></html>`);
      await page.evaluate(() => document.fonts.ready);
      const spill = await page.evaluate(() => [...document.querySelectorAll('.sheet')].findIndex(sheet => { const limit = (sheet.querySelector('.foot') || { getBoundingClientRect: () => ({ top: sheet.getBoundingClientRect().bottom }) }).getBoundingClientRect().top; return [...sheet.children].some(child => !child.matches('.foot, svg, span') && child.getBoundingClientRect().bottom > limit); }));
      if (spill >= 0) throw new Error(`${item.path}: page ${spill + 1} runs over its edge`);
      if (item.width) { await page.screenshot({ path: file, ...(file.endsWith('.jpg') ? { type: 'jpeg', quality: 84 } : {}) }); await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-vf', 'scale=480:-1', '-quality', '80', thumb]); }
      else {
        await page.pdf({ path: file, printBackground: true, ...(item.wide ? { width: '297mm', height: '210mm' } : item.a5 ? { width: '148mm', height: '210mm' } : { format: 'A4' }) });
        await run('pdftoppm', ['-singlefile', '-png', '-scale-to', '640', file, thumb.replace(/\.webp$/, '')]);
        await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', thumb.replace(/webp$/, 'png'), '-quality', '80', thumb]);
        await rm(thumb.replace(/webp$/, 'png'));
      }
      await page.close();
    }
    list[item.path] = { size: (await stat(file)).size, ...(item.text ? {} : { small: true }) };
  }));
} finally { await browser.close(); }
const lines = Object.keys(list).sort().map(path => `  '${path}': { size: ${list[path].size}${list[path].small ? ', small: true' : ''} },`);
await writeFile('src/scripts/data/sample-files.js', `// Made by scripts/samples.mjs. \`small\` means there is a picture of it in public/samples/small.\nexport const sampleFiles = {\n${lines.join('\n')}\n};\n`);
console.log(`${lines.length} documents in ${root}`);
