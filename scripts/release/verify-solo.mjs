// Default release gate requires both packaged previews. For clean static builds
// use --web-only. Add --browser to exercise the served site with Chromium.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createApp, readSite } from '../../server/app.js';

const { values } = parseArgs({ options: {
  'web-only': { type: 'boolean' }, browser: { type: 'boolean' }, 'out-dir': { type: 'string', default: 'dist' },
} });
const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const prefix = (process.env.BASE_PATH || '').replace(/^\/+|\/+$/g, '');
const base = prefix ? '/' + prefix + '/' : '/';
const site = await readSite(resolve(values['out-dir']), { demo: true });
// Mount the static output exactly where a subdirectory host would serve it.
// Missing prefixes must fail instead of resolving against a fallback at /.
site.files = new Map([...site.files].map(([path, file]) => [base + path.slice(1), file]));
const app = createApp({ demo: true, site });
await new Promise(done => app.server.listen(0, '127.0.0.1', done));
const origin = 'http://127.0.0.1:' + app.server.address().port;
const get = path => fetch(origin + base + path, { redirect: 'manual' });
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

async function openPage(path) {
  const res = await get(path);
  assert.equal(res.status, 200, path);
  assert.match(res.headers.get('content-type'), /^text\/html/, path);
  const html = await res.text();
  assert.ok(html.includes('data-base="' + base + '"'), 'Wrong site base on ' + path);
  assert.doesNotMatch(html, /<body[^>]+data-server/, path);
  assert.match(html, /<main\b[^>]*id="main"/, path);
  if (process.env.SITE_URL) {
    const canonical = new URL(base + path.split('?')[0], process.env.SITE_URL).href;
    const image = new URL(base + 'assets/brand/share.png', process.env.SITE_URL).href;
    assert.ok(html.includes('rel="canonical" href="' + canonical + '"'), 'Missing canonical URL ' + canonical);
    assert.ok(html.includes('property="og:image" content="' + image + '"'), 'Missing social preview ' + image);
  }
  return html;
}

async function checkBrowser() {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const page = await browser.newPage();
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => { if (response.status() >= 400) failures.push(response.status() + ' ' + response.url()); });
    await page.route('**/*', route => {
      const url = route.request().url();
      if (url.startsWith(origin + base) && !url.startsWith(origin + base + 'api/')) return route.continue();
      failures.push('Unexpected Solo request ' + url);
      return route.abort();
    });
    await page.goto(origin + base);
    await page.locator('.landing-hero [data-route="dashboard"]').click();
    await page.waitForSelector('html:not([data-loading]) #main h1');
    assert.equal(new URL(page.url()).pathname, base + 'dashboard/');
    assert.match(await page.locator('#main h1').first().innerText(), /^Today/);
    await page.goto(origin + base + 'downloads/');
    await page.locator('a[href*="project/"][href*="id=form-01"]').click();
    await page.locator('[data-action="print-sample"]').click();
    await page.locator('#row-form-scan .check').click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('daymark.workspace'))?.tasks.some(task => task.id === 'form-scan' && task.status === 'done'));
    await page.reload();
    await page.waitForSelector('html:not([data-loading]) #row-form-scan');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace')));
    assert.equal(saved.projects.filter(item => item.id === 'form-01').length, 1);
    assert.equal(saved.tasks.find(item => item.id === 'form-scan')?.status, 'done');
    assert.deepEqual(failures, []);
  } finally { await browser.close(); }
}

try {
  const missing = site.files.get(base + '404.html')?.body.toString();
  assert.match(missing, /name="robots" content="noindex"/);
  assert.doesNotMatch(missing, /rel="canonical"/);
  const home = await openPage('');
  const downloads = await openPage('downloads/');
  const dashboard = await openPage('dashboard/');
  assert.match(home, /data-landing\b/);
  assert.match(home, /name="generator" content="Astro v?\d/);
  assert.ok(home.includes(`href="${base}docs/changelog/">Daymark v${version}</a>`));
  assert.ok(home.includes(`href="${base}docs/">Built with Astro</a>`));
  assert.ok(downloads.includes(`Daymark v${version}`));
  assert.ok(downloads.includes(`https://github.com/MooketsiMagwaza/daymark/archive/refs/tags/v${version}.zip`));
  assert.ok(downloads.includes(`${base}docs/operations/#build-the-previews`));
  assert.ok((await openPage('docs/operations/')).includes('id="build-the-previews"'));
  assert.ok((await openPage('settings/')).includes(`Daymark v${version}`));
  await openPage('docs/changelog/');
  const links = Array.from(home.matchAll(/<a\b[^>]*\shref="([^"]+)"/g), ([, href]) => new URL(href.replaceAll('&amp;', '&'), origin + base));
  const local = path => links.filter(url => url.origin === origin && url.pathname === base + path);
  assert.ok(local('dashboard/').some(url => !url.searchParams.has('tour')), 'Missing Solo link');
  assert.ok(local('dashboard/').some(url => url.searchParams.get('tour') === '1'), 'Missing tour link');
  assert.ok(local('project/').some(url => url.searchParams.get('id') === 'form-01'), 'Missing Form 01 link');
  assert.ok(local('downloads/').length, 'Missing downloads link');
  for (const html of [home, dashboard]) assert.match(html, /<script[^>]*type="module"[^>]*src="/);
  const resources = new Set([base + 'assets/brand/share.png', base + 'docs/search.json']);
  for (const html of [home, dashboard, downloads]) {
    for (const [, path] of html.matchAll(/\s(?:href|src|poster)="(\/[^"]*)"/g)) resources.add(path.split(/[?#]/)[0]);
  }
  for (const path of resources) {
    assert.ok(path.startsWith(base), 'Link outside base path ' + path);
    assert.doesNotMatch(path.slice(base.length), /^(?:api|signin)\//, 'Team link in Solo ' + path);
    const file = site.files.get(path.endsWith('/') ? path + 'index.html' : path);
    assert.ok(file?.body.length, 'Missing or empty resource ' + path);
  }
  for (const path of ['project/?id=form-01', 'timeline/', 'notes/', 'docs/', 'docs/api/', 'docs/operations/']) await openPage(path);
  assert.equal((await get('api/session')).status, 404, 'Solo cannot offer shared accounts');

  for (const [suffix, magic] of [['-x64-setup.exe', 'MZ'], ['.apk', 'PK']]) {
    const path = 'downloads/Daymark-' + version + suffix;
    const linked = downloads.includes('href="' + base + path + '"');
    const source = 'public/' + path;
    if (values['web-only'] && !existsSync(source)) {
      assert.ok(!linked && !site.files.has(base + path), 'Stale preview ' + path);
      continue;
    }
    assert.ok(linked, 'No download link for ' + path);
    const res = await get(path);
    assert.equal(res.status, 200, path);
    const data = Buffer.from(await res.arrayBuffer());
    assert.equal(data.subarray(0, 2).toString(), magic, path);
    const sha = digest(data);
    assert.equal(sha, digest(await readFile(source)), 'Rebuild the website after packaging');
    assert.ok(downloads.includes(sha), 'Wrong checksum on the downloads page for ' + path);
    console.log(path, data.length, 'bytes', sha);
  }
  if (values.browser) await checkBrowser();
  console.log('Solo verified at', base, 'with', resources.size, 'local resources.');
} finally { await app.stop(); }
