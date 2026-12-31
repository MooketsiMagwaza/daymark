// Draws the story and writes the files to post: node story/render.mjs
//   node story/render.mjs --stills 100,300 out/look   a few frames only
//   node story/render.mjs --serve                     watch it live in a browser
//   node story/render.mjs --song some.mp3 folder      also a cut with the song it was timed to, from 0:00. Never put that one in Git: the song is not ours
// It needs the built app (npm run build), Chromium and ffmpeg. The page is captured from the app. The cover map is drawn for the film.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import playwright from 'playwright-core';
import { inspect } from './qa.mjs';
import { cut, FPS, H, LENGTH, STOPS, T, TICKS, W } from './time.js';

const root = new URL('../..', import.meta.url).pathname, here = join(root, 'video/story'), out = join(root, 'video/out', cut === 'vogue' ? 'story' : 'story-' + cut);
const SHUTTER = Number(process.env.SHUTTER || 4); // moments in one picture, over half of its time
const WORKERS = Number(process.env.WORKERS || 4);
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
let parts = {}; const views = {};
const server = createServer(async (request, response) => {
  const path = posix.normalize(decodeURIComponent(new URL(request.url, 'http://local').pathname));
  const file = path.endsWith('/') ? `${path}index.html` : path;
  try {
    let body;
    if (path === '/story/parts.json') body = JSON.stringify(parts);
    else if (path.startsWith('/story/view/')) { body = views[path.slice(12)]; response.setHeader('content-type', 'image/jpeg'); }
    else if (path === '/story/three.module.js' || path === '/story/three.core.js') {
      body = await readFile(join(root, 'video/node_modules/three/build', file.slice(7)));
    } else if (path === '/story/') {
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

/** Real screens while they are used: a picture after each thing that is done, and where it was done, for the hand. */
async function film(browser, id, path, { side = 0, top = 0, wide: around = 0, tall: under = 0, shown = 1.14 }, act) {
  const [wide, tall] = STOPS.find(stop => stop.id === id).size;
  const context = await browser.newContext({ viewport: { width: Math.round(side + wide * shown + around), height: Math.round(top + tall * shown + under) }, deviceScaleFactor: 2, colorScheme: 'light' });
  const page = await context.newPage(), clip = { x: side, y: top, width: wide * shown, height: tall * shown }, places = [];
  page.setDefaultTimeout(5000); page.on('pageerror', error => console.error(path, error.message));
  await page.clock.setFixedTime(new Date(2026, 9, 14, 9, 10));
  const go = async where => { await page.goto(at + where); await page.waitForTimeout(1200); await page.addStyleTag({ content: '*:focus, *:focus-visible { outline: none !important; box-shadow: none !important }' }); };
  await page.goto(`${at}/settings/`); await page.locator('.look [data-value="light"]').dispatchEvent('click'); await page.waitForTimeout(300);
  await go(path);
  const shot = async (x = 0, y = 0) => { await page.waitForTimeout(90); views[`${id}-${places.length}`] = await page.screenshot({ clip, type: 'jpeg', quality: 93 }); places.push([(x - clip.x) / shown, (y - clip.y) / shown].map(Math.round)); };
  await act(page, shot, go);
  parts.films[id] = places;
  await context.close();
}
const middle = async item => { const box = await item.boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2]; };
const FILMED = [
  browser => film(browser, 'page', '/notes/?id=n-print', { side: 488, top: 16, wide: 24, tall: 74 }, async (page, shot) => {
    const boxes = page.locator('#main input[type="checkbox"]'), spots = [await middle(boxes.nth(0)), await middle(boxes.nth(1))];
    await shot(...spots[0]);
    for (const spot of spots) { await page.mouse.click(...spot); await shot(...spot); }
    const line = page.getByText('Budget is for one hundred'), box = await line.boundingBox();
    await line.click(); await page.keyboard.press('End'); await page.keyboard.press('Enter');
    for (const part of ['Use', ' black', ' ink', ' on', ' lime', ' stock', '.']) { await page.keyboard.type(part); await shot(box.x + 260, box.y + 60); }
  }),
];
async function stage(browser) {
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
  page.on('pageerror', error => console.error('page:', error.message));
  await page.goto(`${at}/story/?cut=${cut}`);
  await page.evaluate(() => window.ready);
  if (process.argv.includes('--qa')) return page.evaluate(inspect, { T, TICKS, W, H });
  const shoot = await page.context().newCDPSession(page);
  return async (f, quality = 95) => { await page.evaluate(f => window.draw(f), f); for (let go = 0; ; go += 1) try { return Buffer.from((await shoot.send('Page.captureScreenshot', { format: 'jpeg', quality })).data, 'base64'); } catch (error) { if (go > 3) throw error; await page.waitForTimeout(500); } };
}
const run = async (...args) => { const [code] = await once(spawn('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' }), 'close'); if (code) throw new Error('ffmpeg stopped'); };

await mkdir(out, { recursive: true });
const browser = await launch();
// Looking at stills again and again, the parts of last time will do.
const saved = join(out, 'parts.json');
if (process.argv.includes('--again')) { const last = JSON.parse(await readFile(saved, 'utf8')); parts = last.parts; for (const [id, data] of Object.entries(last.views)) views[id] = Buffer.from(data, 'base64'); }
else { parts = { films: {} }; await Promise.all(FILMED.map(take => take(browser))); await writeFile(saved, JSON.stringify({ parts, views: Object.fromEntries(Object.entries(views).map(([id, view]) => [id, view.toString('base64')])) })); }
const stills = process.argv.indexOf('--stills');
if (process.argv.includes('--serve')) { await browser.close(); console.log(`${at}/story/?play&cut=${cut}`); await new Promise(() => {}); }
else if (process.argv.includes('--qa')) {
  try { console.log(cut, await stage(browser)); }
  finally { await browser.close(); server.close(); }
} else if (stills > 0) {
  const folder = process.argv[stills + 2]; await mkdir(folder, { recursive: true });
  const shoot = await stage(browser);
  for (const f of process.argv[stills + 1].split(',')) await writeFile(join(folder, `${f.padStart(4, '0')}.jpg`), await shoot(Number(f)));
} else if (!process.argv.includes('--sound-only')) {
  // Each worker draws its own stretch, and ffmpeg lays the moments of a picture over each other.
  await browser.close();
  const size = Math.ceil(LENGTH / WORKERS); let made = 0;
  await Promise.all(Array.from({ length: WORKERS }, async (_, i) => {
    let mine = await launch(), shoot = await stage(mine);
    // Any moment can be drawn alone, so a browser that gives up is replaced, and goes on from where it was.
    const draw = async at => { for (let go = 0; ; go += 1) try { return await shoot(at); } catch (error) { if (go > 2) throw error; console.log(`Browser ${i} again, at ${at}: ${error.message.split('\n')[0]}`); await mine.close().catch(() => {}); mine = await launch(); shoot = await stage(mine); } };
    const film = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS * SHUTTER), '-c:v', 'mjpeg', '-i', '-', '-vf', `tmix=frames=${SHUTTER},select='eq(mod(n,${SHUTTER}),${SHUTTER - 1})',setpts=N/${FPS}/TB,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-r', String(FPS), '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', join(out, `part${i}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = i * size; f < Math.min(LENGTH, (i + 1) * size); f += 1) {
      for (let n = 0; n < SHUTTER; n += 1) if (!film.stdin.write(await draw(f + n / SHUTTER / 2))) await once(film.stdin, 'drain');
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
  const [gain, fade, limit] = { vogue: [.6,1.4,.74], kt: [.78,.92,.77], original: [.76,1.16,.77], press: [1.72,.22,.77] }[cut];
  const long = LENGTH / FPS, folder = process.argv[song + 2];
  await mkdir(folder, { recursive: true });
  await run('-i', join(out, 'daymark-story-silent.mp4'), '-i', process.argv[song + 1], '-i', join(out, 'sound.wav'), '-filter_complex', `[1:a]atrim=0:${long},aresample=48000,volume=${gain},afade=t=out:st=${long - fade}:d=${fade}[s];[2:a]volume=.55[c];[s][c]amix=inputs=2:normalize=0,alimiter=limit=${limit}:level=false:latency=true[a]`, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-t', String(long), '-movflags', '+faststart', join(folder, 'daymark-story.mp4'));
}
await browser.close(); server.close();
