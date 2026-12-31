// Draws the story and writes the files to post: node story/render.mjs
//   node story/render.mjs --stills 100,300 out/look   a few frames only
//   node story/render.mjs --serve                     watch it live in a browser
//   node story/render.mjs --song some.mp3 folder      also a cut with the song it was timed to, from 0:00. Never put that one in Git: the song is not ours
// It needs the built app (npm run build), Chromium and ffmpeg. The cards are taken from the app itself each time.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import playwright from 'playwright-core';
import { FPS, H, LENGTH, PLACE, STOPS, W } from './time.js';

const root = new URL('../..', import.meta.url).pathname, here = join(root, 'video/story'), out = join(root, 'video/out/story');
const SHUTTER = 4; // moments in one picture, over half of its time
const WORKERS = Number(process.env.WORKERS || 4);
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
let parts = {}; const views = {};
const server = createServer(async (request, response) => {
  const path = posix.normalize(decodeURIComponent(new URL(request.url, 'http://local').pathname));
  const file = path.endsWith('/') ? `${path}index.html` : path;
  try {
    let body;
    if (path === '/story/parts.json') body = JSON.stringify(parts);
    else if (path.startsWith('/story/view/')) body = views[path.slice(12)];
    else if (path === '/story/') {
      const page = await readFile(join(root, 'dist/timeline/index.html'), 'utf8');
      const styles = [...page.matchAll(/<link[^>]+rel="stylesheet"[^>]*>|<style[\s\S]*?<\/style>/g)].map(([tag]) => tag).join('');
      body = (await readFile(join(here, 'index.html'), 'utf8')).replace('<!--app-styles-->', styles);
    } else body = await readFile(path.startsWith('/story/') ? join(here, file.slice(7)) : join(root, 'dist', file));
    response.writeHead(200, { 'content-type': mime[file.split('.').at(-1)] || 'application/octet-stream' }).end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(process.argv.includes('--serve') ? 4391 : 0, '127.0.0.1', done));
const at = `http://127.0.0.1:${server.address().port}`;
const launch = () => playwright.chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--hide-scrollbars'] });

/** The sample's own cards, as the calendar draws them, before anything on them is done. */
async function harvest(browser) {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1100 }, colorScheme: 'dark' })).newPage();
  await page.clock.setFixedTime(new Date(2026, 9, 14, 9, 10));
  await page.goto(`${at}/timeline/`);
  await page.waitForSelector('.event');
  await page.waitForTimeout(500);
  parts = await page.evaluate(ids => Object.fromEntries(ids.map(id => {
    const card = document.getElementById(`event-${id}`).cloneNode(true);
    if ('done' in card.dataset) { delete card.dataset.done; card.querySelectorAll('.card-overline > *').forEach(item => item.remove()); }
    card.querySelector('.card-controls')?.remove(); card.removeAttribute('id'); card.removeAttribute('style');
    return [id, { tone: [...card.classList].find(name => ['lilac', 'peach', 'mint', 'yellow', 'sky'].includes(name)), html: card.outerHTML }];
  })), Object.keys(PLACE));
  await page.context().close();
  // Three other screens, for the places the last card is carried to.
  const shots = { page: ['/notes/?id=n-print', 488, 16], canvas: ['/canvas/?id=c-home', 268, 16], project: ['/project/?id=zine', 268, 16] };
  for (const { id, size: [wide, tall] } of STOPS) {
    const [path, x, y] = shots[id], shown = id === 'page' ? 1.12 : 1.18;
    const view = await (await browser.newContext({ viewport: { width: Math.round(x + wide * shown + 70), height: Math.round(tall * shown + (id === 'canvas' ? 32 : 90)) }, deviceScaleFactor: 2.5, colorScheme: 'dark' })).newPage();
    view.setDefaultTimeout(5000); view.on('pageerror', error => console.error(path, error.message)); view.on('console', line => line.type() === 'error' && console.error(path, line.text(), line.location().url));
    await view.clock.setFixedTime(new Date(2026, 9, 14, 9, 10));
    await view.goto(`${at}/dashboard/`); await view.waitForTimeout(500);
    await view.goto(at + path); await view.waitForTimeout(1300);
    if (process.env.KEEP) await view.screenshot({ path: join(out, `${id}.png`) });
    if (id === 'canvas') { await view.locator('[data-action="studio-panels"]').dispatchEvent('click'); await view.keyboard.press('Shift+1'); await view.waitForTimeout(600); }
    views[id] = await view.screenshot({ clip: { x, y, width: wide * shown, height: tall * shown } });
        await view.context().close();
  }
}
async function stage(browser) {
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
  page.on('pageerror', error => console.error('page:', error.message));
  await page.goto(`${at}/story/`);
  await page.evaluate(() => window.ready);
  const shoot = await page.context().newCDPSession(page);
  return async (f, quality = 95) => { await page.evaluate(f => window.draw(f), f); return Buffer.from((await shoot.send('Page.captureScreenshot', { format: 'jpeg', quality })).data, 'base64'); };
}
const run = async (...args) => { const [code] = await once(spawn('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' }), 'close'); if (code) throw new Error('ffmpeg stopped'); };

await mkdir(out, { recursive: true });
const browser = await launch();
// Looking at stills again and again, the parts of last time will do.
const saved = join(out, 'parts.json');
if (process.argv.includes('--again')) { const last = JSON.parse(await readFile(saved, 'utf8')); parts = last.parts; for (const [id, data] of Object.entries(last.views)) views[id] = Buffer.from(data, 'base64'); }
else { await harvest(browser); await writeFile(saved, JSON.stringify({ parts, views: Object.fromEntries(Object.entries(views).map(([id, view]) => [id, view.toString('base64')])) })); }
const stills = process.argv.indexOf('--stills');
if (process.argv.includes('--serve')) { await browser.close(); console.log(`${at}/story/?play`); await new Promise(() => {}); }
else if (stills > 0) {
  const folder = process.argv[stills + 2]; await mkdir(folder, { recursive: true });
  const shoot = await stage(browser);
  for (const f of process.argv[stills + 1].split(',')) await writeFile(join(folder, `${f.padStart(4, '0')}.jpg`), await shoot(Number(f)));
} else if (!process.argv.includes('--sound-only')) {
  // Each worker draws its own stretch, and ffmpeg lays the moments of a picture over each other.
  const size = Math.ceil(LENGTH / WORKERS); let made = 0;
  await Promise.all(Array.from({ length: WORKERS }, async (_, i) => {
    const mine = await launch(), shoot = await stage(mine);
    const film = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS * SHUTTER), '-c:v', 'mjpeg', '-i', '-', '-vf', `tmix=frames=${SHUTTER},select='eq(mod(n,${SHUTTER}),${SHUTTER - 1})',setpts=N/${FPS}/TB,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-r', String(FPS), '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', join(out, `part${i}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = i * size; f < Math.min(LENGTH, (i + 1) * size); f += 1) {
      for (let n = 0; n < SHUTTER; n += 1) if (!film.stdin.write(await shoot(f + n / SHUTTER / 2))) await once(film.stdin, 'drain');
      if (++made % 120 === 0) console.log(`${made} of ${LENGTH}`);
    }
    film.stdin.end(); await once(film, 'close'); await mine.close();
  }));
  await writeFile(join(out, 'parts.txt'), Array.from({ length: WORKERS }, (_, i) => `file part${i}.mp4\n`).join(''));
  await import('./sound.mjs');
  const picture = ['-f', 'concat', '-i', join(out, 'parts.txt')], look = ['-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart'];
  await run(...picture, '-i', join(out, 'sound.wav'), ...look, '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-shortest', join(out, 'daymark-story.mp4'));
  await run('-i', join(out, 'daymark-story.mp4'), '-c', 'copy', '-an', '-movflags', '+faststart', join(out, 'daymark-story-silent.mp4'));
  for (let i = 0; i < WORKERS; i += 1) await rm(join(out, `part${i}.mp4`));
  await rm(join(out, 'parts.txt'));
}
const song = process.argv.indexOf('--song');
if (song > 0) {
  const long = LENGTH / FPS, folder = process.argv[song + 2];
  await mkdir(folder, { recursive: true });
  await run('-i', join(out, 'daymark-story-silent.mp4'), '-i', process.argv[song + 1], '-i', join(out, 'sound.wav'), '-filter_complex', `[1:a]atrim=0:${long},aresample=48000,volume=.8,afade=t=out:st=${long - 1.4}:d=1.4[s];[2:a]volume=.42[c];[s][c]amix=inputs=2:normalize=0,alimiter=limit=.74:level=false[a]`, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-t', String(long), '-movflags', '+faststart', join(folder, 'daymark-story.mp4'));
}
await browser.close(); server.close();
