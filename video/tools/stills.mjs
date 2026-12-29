// A sheet of chosen frames, for a quick look: node tools/stills.mjs 60 150 240
import { execFileSync } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';

const frames = process.argv.slice(2).map(Number);
const root = new URL('..', import.meta.url).pathname;
await rm(`${root}out/stills`, { recursive: true, force: true });
await mkdir(`${root}out/stills`, { recursive: true });
const since = Date.now();
const say = what => console.log(`${((Date.now() - since) / 1000).toFixed(1)} s  ${what}`);
const serveUrl = await bundle({  entryPoint: `${root}src/index.tsx`, publicDir: `${root}public`, symlinkPublicDir: true });
say('bundled');
const setup = { browserExecutable: process.env.CHROMIUM || '/usr/bin/chromium', chromeMode: 'chrome-for-testing', chromiumOptions: { gl: 'angle-egl' } };
const browser = await openBrowser('chrome', setup);
const composition = await selectComposition({ serveUrl, id: 'Film', puppeteerInstance: browser, ...setup });
say('open');
const files = [];
for (const frame of frames) {
  const output = `${root}out/stills/${String(frame).padStart(4, '0')}.png`;
  await renderStill({ serveUrl, composition, frame, output, onBrowserLog: log => console.log(log.type, log.text.slice(0, 300)), timeoutInMilliseconds: 25000, puppeteerInstance: browser, ...setup });
  files.push(output);
  say(frame);
}
await browser.close({ silent: true });
execFileSync('montage', [...files, '-tile', '4x', '-geometry', '640x360+6+6', '-background', '#777', `${root}out/stills/sheet.png`]);
process.exit();
