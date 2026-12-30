// Pictures for a portfolio: real screens on plain colour. Run it with `npm run portfolio`, which builds first. Needs Chromium. They go to docs/portfolio/.
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import playwright from 'playwright-core';

const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://local').pathname);
  try { const body = await readFile(`dist${path.endsWith('/') ? `${path}index.html` : path}`); response.writeHead(200, { 'content-type': mime[path.endsWith('/') ? 'html' : path.split('.').at(-1)] || 'application/octet-stream' }).end(body); } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const at = `http://127.0.0.1:${server.address().port}`;
const folder = 'docs/portfolio';
await mkdir(folder, { recursive: true });
const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });

/** A real screen, as a picture. The clock says ten past nine on a Wednesday. */
async function screen(path, { width = 1440, height = 900, light = false, act, part } = {}) {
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
async function compose(name, ground, body) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
  await page.setContent(`<style>
    @font-face { font-family: Figtree; src: url(${font}); font-weight: 300 900; }
    * { box-sizing: border-box; margin: 0 } body { position: relative; width: 1600px; height: 1000px; overflow: hidden; background: ${ground}; font-family: Figtree, sans-serif; }
    img { position: absolute; display: block; }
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
  const [today, week, projects, canvas, page, people, light, card, person, ...phones] = await Promise.all([
    screen('/dashboard/'), screen('/timeline/', {}), screen('/projects/'), screen('/canvas/?id=c-home', { act: closePanels }), screen('/notes/?id=n-brief'), screen('/people/'), screen('/dashboard/', { light: true }),
    screen('/timeline/', { part: '#event-wire' }), screen('/people/', { act: flat, part: '.person-card:nth-child(4)' }),
    ...['/projects/', '/dashboard/', '/timeline/'].map(path => screen(path, { width: 390, height: 844, light: true })),
  ]);
  await Promise.all([
    compose('01-cover', '#a259ff', `<img src="${mark}" style="left: 92px; top: 72px; width: 132px"><h1 style="left: 256px; top: 56px; font-size: 166px; color: #fff">Daymark</h1>${tilt(window_(today, 'left: 130px; top: 290px; width: 1480px; transform: rotateX(16deg) rotateY(-13deg) rotateZ(4deg)'))}`),
    compose('02-week', '#ffcd29', `${window_(week, 'left: 170px; top: 72px; width: 1370px')}${lifted(card, 'left: 56px; top: 560px; width: 440px; transform: rotate(-4deg)')}`),
    compose('03-projects', '#0d99ff', window_(projects, 'left: 115px; top: 72px; width: 1370px')),
    compose('04-canvas', '#ff7262', tilt(window_(canvas, 'left: 40px; top: 60px; width: 1600px; transform: rotateX(24deg) rotateY(-10deg) rotateZ(9deg)'))),
    compose('05-page', '#e6e6e6', window_(page, 'left: 115px; top: 72px; width: 1370px')),
    compose('06-people', '#0acf83', `${window_(people, 'left: -90px; top: 72px; width: 1500px')}${lifted(person, 'left: 1140px; top: 380px; width: 390px; transform: rotate(4deg)')}`),
    compose('07-light', '#1abcfe', window_(light, 'left: 115px; top: 72px; width: 1370px')),
    compose('08-phone', '#a259ff', phones.map((src, index) => `<img class="phone" src="${src}" style="left: ${[180, 610, 1040][index]}px; top: ${[110, 60, 110][index]}px; width: 380px; transform: rotate(${[-5, 0, 5][index]}deg)">`).join('')),
  ]);
} finally { await browser.close(); server.close(); }
console.log(`8 pictures in ${folder}`);
