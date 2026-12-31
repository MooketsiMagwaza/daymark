// Photographs the real app for the landing page. Needs `npm run build` and Chromium. Run it again when a screen changes.
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, readFile, rm } from 'node:fs/promises';
import playwright from 'playwright-core';

const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://local').pathname);
  const file = path.endsWith('/') ? `${path}index.html` : path;
  try { const body = await readFile(`dist${file}`); response.writeHead(200, { 'content-type': mime[file.split('.').at(-1)] || 'application/octet-stream' }).end(body); } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));

const shots = [
  ['today', '/dashboard/', 1440, 900],
  ['project', '/project/?id=zine', 1440, 900],
  ['timeline', '/timeline/', 1440, 900],
  ['mindmap', '/project/?id=form-01&view=mindmap', 1440, 900],
  ['board', '/project/?id=portfolio&view=board', 1440, 900],
  ['canvas', '/canvas/?id=c-home', 1440, 900],
  ['page', '/notes/?id=n-brief', 1440, 900],
  ['library', '/library/', 1440, 900],
  ['people', '/people/', 1440, 900],
];
const folder = 'public/assets/screens';
await mkdir(folder, { recursive: true });
const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
try {
  for (const [name, path, width, height] of shots) {
    // Noon on a Wednesday, so the week is full on both sides whatever day this runs.
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date(2026, 9, 14, 12, 10));
    await page.goto(`http://127.0.0.1:${server.address().port}/dashboard/`);
    if (name === 'mindmap') {
      await page.goto(`http://127.0.0.1:${server.address().port}/project/?id=form-01`);
      await page.click('[data-action="print-sample"]');
    } else {
      await page.click('.look [data-value="dark"]');
    }
    await page.waitForTimeout(400);
    await page.goto(`http://127.0.0.1:${server.address().port}${path}`);
    await page.waitForSelector('#main');
    // The typeface is used only when it is there in time, which it is on a second visit.
    await page.reload();
    await page.waitForFunction(() => document.fonts.check('16px "Figtree Daymark"') && [...document.fonts].some(face => face.status === 'loaded'));
    await page.waitForTimeout(900); // entrances and the drop come to rest
    await page.evaluate(() => Promise.allSettled(document.getAnimations().filter(item => item.effect.getComputedTiming().endTime < 5000).map(item => item.finished)).then(() => {}));
    await page.screenshot({ path: `${folder}/${name}.png` });
    const { status, stderr } = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${folder}/${name}.png`, '-vf', 'scale=1680:-1', '-quality', '84', `${folder}/${name}.webp`], { encoding: 'utf8' });
    if (status) throw new Error(stderr);
    await rm(`${folder}/${name}.png`);
    await context.close();
  }
  // The picture shown when a link to Daymark is shared: the first screen, without its buttons.
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.addStyleTag({ content: '.landing-header nav, .landing-header time, .landing-header .button, .landing-intro > small, .print-caption, .landing-hero .landing-actions { display: none !important } .landing-header { background: none; box-shadow: none; border-color: transparent; justify-content: flex-start } html { scrollbar-gutter: auto; overflow: hidden } .landing-hero { height: 530px; min-height: 0; padding-block: 0 }' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'public/assets/brand/share.png' });
} finally { await browser.close(); server.close(); }
console.log(`${shots.length} pictures in ${folder}, and the link preview`);
