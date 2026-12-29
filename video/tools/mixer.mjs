// Lays recordings on a stretch of silence. First made for my film of Tandem. Where the recordings come from: foley/README.md
import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'

const RATE = 48000,
  FPS = 60

/** Paper is broad noise, so it sounds louder than its peak. */
const MIX = { sheet: 0.8 }

const folder = new URL('../foley/', import.meta.url).pathname
/** Every recording, as loud as the next: the loudest moment of each is 1. */
const kit = Object.fromEntries(
  readdirSync(folder).filter((n) => n.endsWith('.flac')).map((n) => {
    const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', folder + n, '-f', 'f32le', '-ac', '1', '-ar', String(RATE), '-'], { maxBuffer: 1 << 26 }),
      wave = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)),
      peak = wave.reduce((a, v) => Math.max(a, Math.abs(v)), 0)
    return [n.slice(0, -5), wave.map((v) => (v / peak) * (MIX[n.slice(0, -5).slice(0, 5)] ?? 1))]
  }),
)

export function mixer(seconds) {
  const n = Math.round(RATE * seconds),
    left = new Float32Array(n),
    right = new Float32Array(n)
  let seed = 7
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  /** Plays a recording. [speed] also moves its pitch, and [soft] takes the edge off, from 0 to 1. */
  const play = (name, frame, loud, { pan = 0, speed = 1, soft = 0 } = {}) => {
    const wave = kit[name],
      // A recording begins a moment before its loudest part.
      start = Math.round((frame / FPS - 0.02) * RATE)
    let held = 0
    for (let i = 0; i * speed < wave.length - 1 && start + i < n; i++) {
      if (start + i < 0) continue
      const at = i * speed,
        k = at - Math.floor(at),
        v = wave[Math.floor(at)] * (1 - k) + wave[Math.floor(at) + 1] * k
      held += (v - held) * (1 - soft * 0.93)
      left[start + i] += held * loud * Math.sqrt(0.5 - pan / 2) * Math.SQRT2
      right[start + i] += held * loud * Math.sqrt(0.5 + pan / 2) * Math.SQRT2
    }
  }
  /** The finished sound, as a WAV file. */
  const wav = () => {
    const out = Buffer.alloc(44 + n * 4)
    out.write('RIFF', 0)
    out.writeUInt32LE(36 + n * 4, 4)
    out.write('WAVEfmt ', 8)
    out.writeUInt32LE(16, 16)
    out.writeUInt16LE(1, 20)
    out.writeUInt16LE(2, 22)
    out.writeUInt32LE(RATE, 24)
    out.writeUInt32LE(RATE * 4, 28)
    out.writeUInt16LE(4, 32)
    out.writeUInt16LE(16, 34)
    out.write('data', 36)
    out.writeUInt32LE(n * 4, 40)
    // Rounds off a hit that is too loud, the way tape does, so nothing clips.
    const press = (v) => Math.round(Math.tanh(v * 2.6) * 0.57 * 32767)
    for (let i = 0; i < n; i++) {
      out.writeInt16LE(press(left[i]), 44 + i * 4)
      out.writeInt16LE(press(right[i]), 46 + i * 4)
    }
    return out
  }
  return { play, wav }
}
