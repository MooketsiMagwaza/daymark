// Films tests/journey.mjs at a readable pace, and takes the pictures in docs/guide/. Needs `npm run build`, Chromium, and ffmpeg.
// The film goes to demo/daymark-walkthrough.mp4, which Git ignores.
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import playwright from 'playwright-core';
import { journey } from '../tests/journey.mjs';

const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://local').pathname);
  const file = path.endsWith('/') ? `${path}index.html` : path;
  try { response.writeHead(200, { 'content-type': mime[file.split('.').at(-1)] || 'application/octet-stream' }).end(await readFile(`dist${file}`)); } catch { response.writeHead(404).end(); }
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
await mkdir('docs/guide/images', { recursive: true });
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
const slug = value => value.toLowerCase().replace(/^\d\. /, '').replace(/[^a-z]+/g, '-');
const target = async selector => { const item = page.locator(selector).first(); await item.waitFor(); await item.scrollIntoViewIfNeeded(); return item; };
const hands = {
  async say(title, line = '') {
    if (!title) { await wait(1500); return; }
    if (words) {
      await wait(700);
      // The picture of a step is the screen it ends on, without the pointer and caption.
      await page.evaluate(() => { document.querySelector('#film').style.visibility = 'hidden'; });
      const picture = await page.screenshot({ type: 'png' });
      await page.evaluate(() => { document.querySelector('#film').style.visibility = ''; });
      await writeFile(`demo/${slug(words)}.png`, picture);
    }
    words = title;
    await show(`<strong style="font-size:18px">${title}</strong><br><span style="opacity:.8">${line}</span>`);
    await wait(1700);
    await show('');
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
try { await journey(page, `http://127.0.0.1:${server.address().port}`, hands); await wait(1500); } catch (error) { failure = error; }
await film.send('Page.stopScreencast').catch(() => {});
const end = Date.now() / 1000;
await Promise.all(writes);
await browser.close();
server.close();
if (failure) throw failure;

// Frames arrive only when the screen changes, so each is held until the next one.
await writeFile('demo/frames.txt', `${frames.map(([name, time], index) => `file '${name}'\nduration ${Math.max(0.01, (frames[index + 1]?.[1] ?? end) - time).toFixed(4)}`).join('\n')}\nfile '${frames.at(-1)[0]}'\n`);
const run = (...parts) => { const { status, stderr } = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...parts], { encoding: 'utf8' }); if (status) throw new Error(stderr); };
run('-f', 'concat', '-safe', '0', '-i', 'demo/frames.txt', '-vf', `scale=${size.width}:${size.height},fps=30,format=yuv420p`, '-c:v', 'libx264', '-crf', '21', '-preset', 'veryfast', '-movflags', '+faststart', 'demo/daymark-walkthrough.mp4');
for (const name of ['start-your-own', 'start', 'gather', 'plan', 'see-how-it-connects', 'finish', 'arrange']) run('-i', `demo/${name}.png`, '-vf', 'scale=1080:-1', '-quality', '82', `docs/guide/images/${name}.webp`);
await rm('demo/frames', { recursive: true });
await rm('demo/frames.txt');
console.log(`demo/daymark-walkthrough.mp4, ${Math.round(end - frames[0][1])} seconds`);
