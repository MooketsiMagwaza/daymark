// Usage: node video/objects/mix.mjs /path/to/local-recording /private/destination
import { mixer } from '../tools/mixer.mjs'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const [track, out] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
for (const [id, name] of Object.entries({ press: '01 - Print', orbit: '02 - Midnight', flip: '03 - Departures' })) {
  const { play, wav } = mixer(12)
  const hit = (sound, s, tone, gain, pan = 0) => play(sound, s * 60, gain, { speed: tone, pan })
  if (id === 'press') {
    for (let j = 0; j < 10; j++) hit('release', 1.71 + j * 0.139, 1.16 + j * 0.09, 0.14, -0.34)
    hit('press', 4.88, 0.69, 0.83, 0.16)
    hit('release', 5.35, 1.02, 0.51, 0.21)
    for (const [n, t] of [5.06, 5.79, 6.27].entries()) {
      hit('sheet', t, 0.79 + n * 0.22, 0.4)
      for (let i = 0; i < 5; i++) hit('pencil' + (i + n), t + i * 0.07, 1.75, 0.14)
    }
    hit('bell', 7.1, 1.19, 0.28)
  } else if (id === 'orbit') {
    for (let i = 0; i < 31; i++) hit(i % 2 ? 'press' : 'release', 0.08 + i * 0.149, i % 2 ? 1.7 : 1.27, 0.11, ((i % 3) - 1) * 0.3)
    hit('turn', 1.69, 0.59, 0.32)
    hit('lift', 4.63, 0.67, 0.32)
    for (let i = 0; i < 17; i++) hit(i % 2 ? 'press' : 'release', 5 + (i * 5) / 12, 1.01 + (i % 2) * 0.53, 0.24)
  } else {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        const wave = i * 0.053 + j * 0.095
        for (const sec of [1.62 + wave * 0.92, 2.26 + wave * 0.64, 3.89 + wave * 0.68, 5 + wave * 3.9]) {
          hit('press', sec, 0.99 + 0.094 * i, 0.16, (i - 1.5) * 0.36)
          hit('release', sec + 0.32, 0.89 + 0.077 * j, 0.22, (i - 1.5) * 0.36)
        }
      }
    hit('bell', 7.09, 0.92, 0.19)
  }
  hit('drop', 5, 0.64, 0.83)
  const base = new URL('../out/objects/' + id + '/', import.meta.url).pathname
  writeFileSync(join(base, 'fx.wav'), wav())
  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-i',
    join(base, 'silent.mp4'),
    '-i',
    track,
    '-i',
    join(base, 'fx.wav'),
    '-filter_complex',
    '[1:a]atrim=start=22.1:end=34.1,asetpts=PTS-STARTPTS,aresample=48000,volume=1.63,afade=in:d=0.09,afade=out:st=11.72:d=0.28[s];[2:a]volume=0.64[e];[s][e]amix=inputs=2:normalize=0,alimiter=limit=0.78:level=false:latency=true[a]',
    '-map',
    '0:v',
    '-map',
    '[a]',
    '-t',
    '12',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '256k',
    '-movflags',
    '+faststart',
    join(out, name + '.mp4'),
  ])
}
