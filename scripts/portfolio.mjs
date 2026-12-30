// Pictures for a portfolio: real screens, on the film's own laptop, on plain colour. Run it with `npm run portfolio`, which builds first. Needs Chromium, and `npm ci` in video/ for the laptop. They go to docs/portfolio/.
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import playwright from 'playwright-core';
import { createRequire } from 'node:module';

const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://local').pathname);
  try { const body = await readFile(`dist${path.endsWith('/') ? `${path}index.html` : path}`); response.writeHead(200, { 'content-type': mime[path.endsWith('/') ? 'html' : path.split('.').at(-1)] || 'application/octet-stream' }).end(body); } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const at = `http://127.0.0.1:${server.address().port}`;
const folder = 'docs/portfolio';
await mkdir(folder, { recursive: true });
const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// The laptop is the model from the film, so it is drawn by the film's code.
const { build } = createRequire(new URL('../video/package.json', import.meta.url))('esbuild');
const model = (await build({ entryPoints: ['video/src/still.ts'], bundle: true, write: false, format: 'iife', globalName: 'Laptop', logLevel: 'warning' })).outputFiles[0].text;

/** A real screen, as a picture. The clock says ten past nine on a Wednesday. */
async function screen(path, { width = 1440, height = 900, light = true, act, part } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width < 600 ? 3 : 2, colorScheme: light ? 'light' : 'dark' });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(2026, 9, 14, 9, 10));
  if (light) {
    await page.goto(`${at}/settings/`);
    await page.getByText('Light', { exact: true }).first().click();
    await page.waitForTimeout(300);
  }
  await page.goto(at + path);
  await page.waitForSelector('#main');
  await page.reload();
  await page.waitForTimeout(1100);
  await act?.(page);
  const picture = `data:image/png;base64,${(await (part ? page.locator(part).first() : page).screenshot()).toString('base64')}`;
  await context.close();
  return picture;
}
const font = `data:font/woff2;base64,${(await readFile('public/fonts/figtree.woff2')).toString('base64')}`;
const mark = `data:image/svg+xml;base64,${(await readFile('public/assets/mark.svg')).toString('base64')}`;
/** A screen on the laptop, seen from `pose`, on a clear ground the size of the picture. */
async function onLaptop(src, pose) {
  const page = await browser.newPage();
  await page.setContent(`<style>@font-face { font-family: Figtree; src: url(${font}); font-weight: 300 900; }</style>`);
  await page.addScriptTag({ content: model });
  const picture = await page.evaluate(([src, pose]) => Laptop.still(src, 3200, 2000, pose), [src, pose]);
  await page.close();
  return `<img class="laptop" src="${picture}">`;
}
async function compose(name, ground, body) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
  await page.setContent(`<style>
    @font-face { font-family: Figtree; src: url(${font}); font-weight: 300 900; }
    * { box-sizing: border-box; margin: 0 } body { position: relative; width: 1600px; height: 1000px; overflow: hidden; background: ${ground}; font-family: Figtree, sans-serif; }
    img { position: absolute; display: block; }
    .laptop { inset: 0; width: 1600px; height: 1000px; filter: drop-shadow(0 46px 38px #0005); }
    .window { border-radius: 30px; box-shadow: 0 60px 110px #0007, 0 10px 26px #0003; }
    .lifted { position: absolute; overflow: hidden; border-radius: 34px; box-shadow: 0 50px 80px #0006, 0 10px 20px #0003; }
    .lifted img { position: static; width: calc(100% + 8px); margin: -4px; }
    .phone { width: 420px; border: 12px solid #0c0b10; border-radius: 64px; background: #0c0b10; box-shadow: 0 60px 90px #0006; }
    .tilt { position: absolute; inset: 0; perspective: 2600px; }
    .tilt img { transform-origin: 50% 50%; }
    h1 { position: absolute; font-size: 210px; font-weight: 600; line-height: .9; letter-spacing: -.055em; }
  </style>${body}`);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(image => image.decode())]));
  await page.screenshot({ path: `${folder}/${name}.png` });
  await page.close();
}
const window_ = (src, style) => `<img class="window" src="${src}" style="${style}">`;
const lifted = (src, style) => `<div class="lifted" style="${style}"><img src="${src}"></div>`;
const tilt = body => `<div class="tilt">${body}</div>`;
const closePanels = async page => { await page.locator('[data-action="studio-panels"]').dispatchEvent('click'); await page.keyboard.press('Shift+1'); await page.waitForTimeout(500); };
const flat = async page => page.addStyleTag({ content: '.card { transform: none !important; rotate: none !important; box-shadow: none !important }' });
try {
  const [today, week, projects, canvas, page, people, dark, card, person, ...phones] = await Promise.all([
    screen('/dashboard/'), screen('/timeline/', {}), screen('/projects/'), screen('/canvas/?id=c-home', { act: closePanels }), screen('/notes/?id=n-brief'), screen('/people/'), screen('/dashboard/', { light: false }),
    screen('/timeline/', { part: '#event-wire' }), screen('/people/', { act: flat, part: '.person-card:nth-child(4)' }),
    ...['/projects/', '/dashboard/', '/timeline/'].map(path => screen(path, { width: 390, height: 844 })),
  ]);
  // The laptop is drawn one at a time: each one takes the whole graphics card.
  const front = { eye: [0, 17, 66], to: [0, 7.6, 0] }, left = { eye: [-25, 20, 56], to: [0.5, 7.6, 3] }, right = { eye: [27, 15, 56], to: [-0.5, 7.8, 3] };
  const cover = await onLaptop(today, { eye: [-24, 21, 62], to: [0.5, 11.4, 2] });
  const onWeek = await onLaptop(week, right), onProjects = await onLaptop(projects, front), onPage = await onLaptop(page, left), onPeople = await onLaptop(people, { ...left, to: [3.5, 7.6, 3] }), onDark = await onLaptop(dark, right);
  await Promise.all([
    compose('01-cover', '#a259ff', `${cover}<img src="${mark}" style="left: 92px; top: 64px; width: 112px"><h1 style="left: 232px; top: 50px; font-size: 142px; color: #fff">Daymark</h1>`),
    compose('02-week', '#ffcd29', `${onWeek}${lifted(card, 'left: 64px; top: 90px; width: 350px; transform: rotate(-4deg)')}`),
    compose('03-projects', '#0d99ff', onProjects),
    compose('04-canvas', '#ff7262', tilt(window_(canvas, 'left: 40px; top: 60px; width: 1600px; transform: rotateX(24deg) rotateY(-10deg) rotateZ(9deg)'))),
    compose('05-page', '#e6e6e6', onPage),
    compose('06-people', '#0acf83', `${onPeople}${lifted(person, 'left: 1190px; top: 330px; width: 350px; transform: rotate(4deg)')}`),
    compose('07-dark', '#1abcfe', onDark),
    compose('08-phone', '#a259ff', phones.map((src, index) => `<img class="phone" src="${src}" style="left: ${[180, 610, 1040][index]}px; top: ${[110, 60, 110][index]}px; width: 380px; transform: rotate(${[-5, 0, 5][index]}deg)">`).join('')),
  ]);
} finally { await browser.close(); server.close(); }
console.log(`8 pictures in ${folder}`);
