// Silent renders. node video/objects/render.mjs press [--frames 0,4.9,5.1]
import { createServer } from 'node:http'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const id = process.argv[2]
assert(['press', 'orbit', 'flip'].includes(id))
const opts = process.argv.slice(3),
  option = (k) => (opts.includes(k) ? opts[opts.indexOf(k) + 1] : null)
const still = option('--frames'),
  width = Number(option('--width') || 1080),
  fps = 60
const start = Number(option('--start') || 0),
  end = Number(option('--end') || 720)
const out = new URL('../out/objects/' + id + '/', import.meta.url)
await mkdir(out, { recursive: true })
const files = {
  '/audit.js': './audit.js',
  '/font': '../../public/fonts/figtree.woff2',
  '/three.js': '../node_modules/three/build/three.module.js',
  '/three.core.js': '../node_modules/three/build/three.core.js',
  '/stage.js': './stage.js',
  '/model.js': './' + id + '.js',
}
const server = createServer(async ({ url }, response) => {
  if (url === '/') return response.end('<!doctype html><script type="importmap">{"imports":{"three":"/three.js"}}</script>')
  if (url === '/favicon.ico') return response.writeHead(204).end()
  if (!files[url]) return response.writeHead(404).end()
  response
    .writeHead(200, { 'Content-Type': url === '/font' ? 'font/woff2' : 'text/javascript' })
    .end(await readFile(new URL(files[url], import.meta.url)))
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
try {
  const page = await browser.newPage()
  page.on('console', (v) => console.log(v.text().slice(0, 500)))
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.evaluate(async (width) => {
    const f = new FontFace('Studio', 'url(/font)', { weight: '300 900' })
    document.fonts.add(await f.load())
    const { setup } = await import('/model.js')
    const { stage, update } = setup(width)
    window.measure = async (id) => (await import('/audit.js')).audit(stage, update, id)
    window.capture = (t) => {
      update(t)
      stage.render()
      if (stage.renderer.getContext().isContextLost()) throw Error('Lost renderer')
      return stage.renderer.domElement.toDataURL('image/jpeg', 0.985).split(',')[1]
    }
  }, width)
  const frame = async (t) => Buffer.from(await page.evaluate((s) => window.capture(s), t), 'base64')
  if (opts.includes('--audit')) {
    const report = await page.evaluate((id) => window.measure(id), id)
    console.table(report)
    assert(
      report.every((v) => v.ok),
      'Subject crossed its margin',
    )
  } else if (still) {
    for (const t of still.split(','))
      await writeFile(
        new URL(
          'f' +
            Math.round(+t * 60)
              .toString()
              .padStart(4, '0') +
            '.jpg',
          out,
        ),
        await frame(+t),
      )
  } else {
    const name = start === 0 && end === 720 ? 'silent.mp4' : 'proof-' + start + '.mp4'
    const ff = spawn(
      process.env.ENCODER || 'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-c:v',
        'mjpeg',
        '-i',
        '-',
        '-vf',
        'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        '-color_primaries',
        'bt709',
        '-colorspace',
        'bt709',
        '-color_trc',
        'bt709',
        '-c:v',
        'libx264',
        '-threads',
        '5',
        '-crf',
        '16',
        '-preset',
        'fast',
        '-movflags',
        '+faststart',
        new URL(name, out).pathname,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    )
    const done = once(ff, 'close')
    try {
      for (let n = start; n < end; n++) {
        if (!ff.stdin.write(await frame(n / fps))) await once(ff.stdin, 'drain')
        if ((n - start) % 60 === 0) console.log(id, n, end, new Date().toISOString())
      }
    } finally {
      ff.stdin.end()
    }
    assert.equal((await done)[0], 0)
  }
  console.log(id, 'ready')
} finally {
  await browser.close()
  server.close()
}
