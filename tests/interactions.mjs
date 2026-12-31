// Run an interaction suite against a fresh, isolated Solo origin, under the production CSP.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { after, before, test } from 'node:test';
import playwright from 'playwright-core';
import { createApp, readSite } from '../server/app.js';

const engine = process.env.ENGINE || 'chromium';
let app, browser, origin;
before(async () => {
  const site = await readSite(resolve(process.env.BUILD_DIR || 'dist'), { demo: true });
  app = createApp({ demo: true, site });
  await new Promise((done, reject) => app.server.once('error', reject).listen(0, '127.0.0.1', done));
  origin = 'http://127.0.0.1:' + app.server.address().port;
  browser = await playwright[engine].launch(engine === 'chromium' ? { executablePath: process.env.CHROMIUM || '/usr/bin/chromium' } : {});
});
after(async () => {
  await browser?.close();
  app?.server.close();
});

export function check(name, path, run, { only, ...options } = {}) {
  if (only && !only.includes(engine)) return;
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  if (engine === 'firefox') delete options.isMobile;
  test(name, async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
    context.setDefaultTimeout(5000 * (Number(process.env.PACE) || 2));
    const problems = [];
    context.on('page', page => page.on('pageerror', e => problems.push(e.message)));
    context.on('request', request => {
      const url = new URL(request.url());
      if (url.pathname.startsWith('/api/') || (url.protocol.startsWith('http') && url.origin !== origin)) problems.push(url.href);
    });
    try {
      const page = await context.newPage();
      const response = await page.goto(origin + path);
      assert.equal(response.status(), 200);
      await page.waitForSelector('html:not([data-loading]) #main');
      await run(page, context, { engine, origin, browser });
      assert.deepEqual(problems, []);
    } finally { await context.close(); }
  });
}
