// Films tests/journey.mjs at a readable pace with a voice, and takes the pictures in docs/guide/.
// Needs `npm run build`, Chromium, ffmpeg, and the voice from docs/build/FILM.md. Without the voice the film is silent.
// demo/daymark-walkthrough.mp4 is the full size. public/assets/film/ gets the smaller one for the product home, with captions.
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import playwright from 'playwright-core';
import { journey } from '../tests/journey.mjs';
import { narration, slug } from './narration.mjs';

const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://local').pathname);
  const file = path.endsWith('/') ? `${path}index.html` : path;
  try { const body = await readFile(`dist${file}`); response.writeHead(200, { 'content-type': mime[file.split('.').at(-1)] || 'application/octet-stream' }).end(body); } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));

const size = { width: 1440, height: 900 };
const wait = ms => new Promise(done => setTimeout(done, ms));
const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
const page = await (await browser.newContext({ viewport: size })).newPage();
page.setDefaultTimeout(8000);

// A pointer and a caption, drawn over the page only while filming.
await page.addInitScript(() => {
  const add = () => {
    const layer = document.createElement('div');
    layer.id = 'film';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;margin:0;padding:0;border:0;background:none;width:100%;height:100%;overflow:hidden';
    layer.popover = 'manual';
    layer.innerHTML = '<div id="film-caption" style="position:absolute;left:50%;top:20px;translate:-50% 0;padding:12px 22px;border-radius:14px;background:#ffe169;color:#17151f;font:500 15px/1.4 Inter,sans-serif;text-align:center;box-shadow:0 8px 30px #0006;opacity:0;transition:opacity .25s"></div><svg id="film-pointer" width="26" height="26" viewBox="0 0 24 24" style="position:absolute;left:0;top:0;translate:720px 450px"><path d="M4 2l15 11-7 1-4 7z" fill="#111" stroke="#fff" stroke-width="1.600"/></svg>';
    document.documentElement.append(layer);
    layer.showPopover();
    const pointer = layer.querySelector('#film-pointer');
    addEventListener('mousemove', event => { pointer.style.translate = `${event.clientX - 4}px ${event.clientY - 2}px`; }, true);
    // A dialog opens above everything, so the layer goes back on top.
    new MutationObserver(() => { layer.hidePopover(); layer.showPopover(); }).observe(document.querySelector('#dialog'), { attributeFilter: ['open'] });
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', add) : add();
});

await rm('demo', { recursive: true, force: true });
await mkdir('demo/frames', { recursive: true });
await mkdir('demo/voice', { recursive: true });
await mkdir('docs/guide/images', { recursive: true });
const run = (...parts) => { const { status, stderr } = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...parts], { encoding: 'utf8' }); if (status) throw new Error(stderr); };

// Everything is spoken first, so the film knows how long each step has to last.
const voiceHome = process.env.DAYMARK_VOICE || `${homedir()}/.cache/daymark-voice`;
let speech = {};
if (existsSync(`${voiceHome}/kokoro-v1.0.onnx`)) {
  const lines = Object.fromEntries(Object.entries(narration).map(([title, text]) => [slug(title), text.match(/[^.?]+[.?]/g).map(line => line.trim())]));
  const { status, stdout, stderr } = spawnSync(`${voiceHome}/venv/bin/python`, ['-I', 'scripts/voice.py'], { input: JSON.stringify({ out: 'demo/voice', lines }), encoding: 'utf8', env: { ...process.env, DAYMARK_VOICE: voiceHome } });
  if (status) throw new Error(stderr);
  speech = JSON.parse(stdout);
} else console.log('No voice found, so the film will be silent. See docs/build/FILM.md.');
const spoken = [];
let quiet = 0;
const frames = [];
const writes = [];
const film = await page.context().newCDPSession(page);
film.on('Page.screencastFrame', ({ data, sessionId, metadata }) => {
  const name = `frames/${String(frames.length).padStart(5, '0')}.jpg`;
  frames.push([name, metadata.timestamp]);
  writes.push(writeFile(`demo/${name}`, Buffer.from(data, 'base64')));
  film.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});

let at = [720, 450];
let words = '';
const glide = async to => { const steps = Math.max(8, Math.round(Math.hypot(to[0] - at[0], to[1] - at[1]) / 28)); for (let step = 1; step <= steps; step += 1) { const t = step / steps; const ease = t * t * (3 - 2 * t); await page.mouse.move(at[0] + (to[0] - at[0]) * ease, at[1] + (to[1] - at[1]) * ease); await wait(12); } at = to; };
const show = value => page.evaluate(html => { const caption = document.querySelector('#film-caption'); if (!caption) return; caption.innerHTML = html; caption.style.opacity = html ? 1 : 0; }, value);
const target = async selector => { const item = page.locator(selector).first(); await item.waitFor(); await item.scrollIntoViewIfNeeded(); return item; };
const hands = {
  async say(title, line = '') {
    if (!title) { await wait(words === 'Take the tour' ? 2100 : 1500); return; }
    // The voice finishes its sentence before the next step begins.
    await wait(Math.max(0, quiet - Date.now()));
    if (words) {
      await wait(700);
      // The picture of a step is the screen it ends on, without the pointer and caption.
      await page.evaluate(() => { document.querySelector('#film').style.visibility = 'hidden'; });
      const picture = await page.screenshot({ type: 'png' });
      await page.evaluate(() => { document.querySelector('#film').style.visibility = ''; });
      await writeFile(`demo/${slug(words)}.png`, picture);
    }
    words = title;
    const lines = speech[slug(title)];
    if (lines) { spoken.push([slug(title), Date.now() / 1000]); quiet = Date.now() + lines.at(-1)[1] * 1000 + 350; }
    await show(`<strong style="font-size:18px">${title}</strong><br><span style="opacity:.8">${line}</span>`);
    await wait(1700);
    await show('');
  },
  // Reads down the product home while the voice introduces it.
  async look() {
    const time = Math.max(9000, quiet - Date.now() - 800);
    await page.evaluate(ms => new Promise(done => {
      const start = performance.now();
      const end = document.documentElement.scrollHeight - innerHeight;
      const step = now => { const t = Math.min(1, (now - start) / ms); scrollTo({ top: end * (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2), behavior: 'instant' }); if (t < 1) requestAnimationFrame(step); else done(); };
      requestAnimationFrame(step);
    }), time);
    await wait(900);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await wait(500);
  },
  async keys(...parts) {
    for (const part of parts) {
      if (/^(Tab|Enter|Escape|F2|Arrow\w+)$/.test(part)) await page.keyboard.press(part); else await page.keyboard.type(part, { delay: 45 });
      await wait(320);
    }
  },
  async click(selector) {
    const item = await target(selector);
    const box = await item.boundingBox();
    await glide([box.x + Math.min(box.width / 2, 220), box.y + box.height / 2]);
    await wait(180);
    await item.click();
    await wait(350);
  },
  async type(selector, text) {
    const item = await target(selector);
    await item.click();
    await item.pressSequentially(text, { delay: 22 });
    await wait(250);
  },
  async drag(from, to) {
    await glide(from);
    await wait(200);
    await page.mouse.down();
    await glide([from[0] + 20, from[1] + 20]);
    await glide(to);
    await wait(250);
    await page.mouse.up();
    await wait(500);
  },
};

await page.goto(`http://127.0.0.1:${server.address().port}/`);
await film.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: size.width, maxHeight: size.height });
let failure;
try { await journey(page, `http://127.0.0.1:${server.address().port}`, hands); await wait(Math.max(1500, quiet - Date.now() + 1200)); } catch (error) { failure = error; }
await film.send('Page.stopScreencast').catch(() => {});
const end = Date.now() / 1000;
await Promise.all(writes);
await browser.close();
server.close();
if (failure) throw failure;

// Frames arrive only when the screen changes, so each is held until the next one.
await writeFile('demo/frames.txt', `${frames.map(([name, time], index) => `file '${name}'\nduration ${Math.max(0.01, (frames[index + 1]?.[1] ?? end) - time).toFixed(4)}`).join('\n')}\nfile '${frames.at(-1)[0]}'\n`);
const first = frames[0][1];
const voices = spoken.flatMap(([name]) => ['-i', `demo/voice/${name}.wav`]);
const mix = spoken.length ? ['-filter_complex', `${spoken.map(([, time], index) => `[${index + 1}:a]adelay=${Math.max(0, Math.round((time - first) * 1000))}:all=1[a${index}]`).join(';')};${spoken.map((entry, index) => `[a${index}]`).join('')}amix=inputs=${spoken.length}:normalize=0,loudnorm=I=-17:TP=-1.5,aresample=48000[voice]`, '-map', '0:v', '-map', '[voice]', '-c:a', 'aac', '-b:a', '128k'] : [];
run('-f', 'concat', '-safe', '0', '-i', 'demo/frames.txt', ...voices, ...mix, '-vf', `scale=${size.width}:${size.height},fps=30,format=yuv420p`, '-c:v', 'libx264', '-crf', '21', '-preset', 'veryfast', '-movflags', '+faststart', 'demo/daymark-walkthrough.mp4');
for (const name of ['start-your-own', 'start', 'gather', 'plan', 'see-how-it-connects', 'finish', 'arrange', 'think-it-through']) run('-i', `demo/${name}.png`, '-vf', 'scale=1080:-1', '-quality', '82', `docs/guide/images/${name}.webp`);
// The product home gets a smaller film, a picture to show before it plays, and captions.
if (spoken.length) {
  await mkdir('public/assets/film', { recursive: true });
  run('-i', 'demo/daymark-walkthrough.mp4', '-vf', 'scale=1280:800,fps=24', '-c:v', 'libx264', '-profile:v', 'high', '-crf', '29', '-preset', 'slow', '-c:a', 'aac', '-ac', '1', '-b:a', '64k', '-movflags', '+faststart', 'public/assets/film/walkthrough.mp4');
  run('-i', 'demo/think-it-through.png', '-vf', 'scale=1280:800', '-quality', '84', 'public/assets/film/walkthrough.webp');
  const stamp = seconds => new Date(Math.max(0, seconds) * 1000).toISOString().slice(11, 23);
  await writeFile('public/assets/film/walkthrough.vtt', `WEBVTT\n\n${spoken.flatMap(([name, time]) => speech[name].map(([from, to, line]) => `${stamp(time - first + from)} --> ${stamp(time - first + to)}\n${line}\n`)).join('\n')}`);
  await copyFile('public/assets/film/walkthrough.vtt', 'demo/daymark-walkthrough.vtt');
}
await rm('demo/voice', { recursive: true });
await rm('demo/frames', { recursive: true });
await rm('demo/frames.txt');
console.log(`demo/daymark-walkthrough.mp4, ${Math.round(end - frames[0][1])} seconds`);
