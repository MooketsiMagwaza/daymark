// Smoke-test the actual packaged web assets in Chromium without network access.
// This verifies the bundle, not Android's native file dialogs, WebView or back gesture.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const { version } = JSON.parse(readFileSync('package.json'));
const apk = process.argv[2] || `public/downloads/Daymark-${version}.apk`;
const origin = 'https://appassets.androidplatform.net';
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2', png: 'image/png', json: 'application/json' };
const files = new Set(execFileSync('unzip', ['-Z1', apk], { encoding: 'utf8' }).trim().split('\n'));
assert.ok(files.has('classes.dex'));
assert.ok(![...files].some(file => /\.(exe|apk)$/i.test(file)), 'Another build was embedded');
const activity = readFileSync('android/MainActivity.java', 'utf8');
const policy = activity.match(/"default-src (.+)"\s*\+ "(.+)"\)\);/);
assert.ok(policy, 'Missing HTML policy');
const dex = execFileSync('unzip', ['-p', apk, 'classes.dex']);
for (const type of ['zip', 'json']) {
  assert.ok(dex.includes(`application/${type}`) && dex.includes(`daymark.${type}`), `Missing Android ${type} export name`);
}
// Exercise the exact JS side of the one-use message channel in MainActivity.
const bridge = activity.match(/web\.evaluateJavascript\(("window\.addEventListener[\s\S]+?),\s*ignored -> web\.postWebMessage/)?.[1];
assert.ok(bridge, 'Missing Android blob export bridge');
const receiver = [...bridge.matchAll(/"([^"]*)"/g)].map(match => match[1]).join('');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--disable-gpu'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const path = 'assets/site' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : '');
    if (url.origin !== origin || !files.has(path)) { errors.push(url.href); return route.abort(); }
    const ext = path.split('.').at(-1);
    const body = execFileSync('unzip', ['-p', apk, path], { maxBuffer: 16 * 1024 * 1024 });
    const headers = ext === 'html' ? { 'content-security-policy': 'default-src ' + policy[1] + policy[2] } : {};
    await route.fulfill({ body, headers, contentType: mime[ext] || 'application/octet-stream' });
  });
  await page.goto(origin + '/dashboard/');
  await page.tap('.pocket-nav [data-route="projects"]');
  await page.tap('[data-action="print-sample"]');
  await page.tap('#row-form-scan .check');
  await page.reload();
  await page.waitForSelector('#row-form-scan');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace')).tasks.find(task => task.id === 'form-scan').status), 'done');
  await page.tap('[data-action="project-timeline"]');
  await page.waitForSelector('#calendar');
  for (const [width, height] of [[390, 844], [844, 390], [768, 1024], [1024, 768], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Clipping at ${width}`);
    assert.ok(await page.locator('[data-action="calendar-queue"]').isVisible(), 'Task list toggle hidden');
  }
  await page.goto(origin + '/settings/');
  const [download] = await Promise.all([page.waitForEvent('download'), page.tap('[data-action="backup-zip"]')]);
  assert.match(download.suggestedFilename(), /^daymark-\d{4}-\d{2}-\d{2}\.zip$/);
  const bytes = readFileSync(await download.path());
  assert.equal(bytes.subarray(0, 2).toString(), 'PK');
  await page.evaluate(receiver);
  const received = await page.evaluate(url => new Promise((resolve, reject) => {
    const { port1, port2 } = new MessageChannel();
    const timer = setTimeout(() => reject(new Error('Export bridge timed out')), 10000);
    port1.onmessage = event => { clearTimeout(timer); port1.close(); resolve(event.data); };
    window.postMessage(url, location.origin, [port2]);
  }), download.url());
  assert.ok(bytes.equals(Buffer.from(received, 'base64')), 'Export bridge did not return the ZIP bytes');
  await page.tap('[data-action="clear-workspace"]');
  await page.tap('#dialog[open] [data-action="confirm-delete"]');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace')).projects.length), 0);
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), page.tap('[data-action="import"]')]);
  await picker.setFiles({ name: 'daymark.zip', mimeType: 'application/zip', buffer: bytes });
  await page.tap('#dialog[open] [data-action="confirm-delete"]');
  await page.waitForSelector('#toast >> text=Copy opened');
  await page.reload();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace')).tasks.find(task => task.id === 'form-scan').status), 'done');
  assert.deepEqual(errors, []);
  console.log('Offline APK web assets passed. Form 01, task persistence, calendar, phone and tablet resize, ZIP export bridge and restore.');
} catch (error) {
  console.error(errors);
  throw error;
} finally { await browser.close(); }
