import {
  T,
  studio,
  group,
  solid,
  mesh,
  block,
  disc,
  bolt,
  texture,
  badge,
  label,
  symbol,
  ink,
  gum,
  chrome,
  red,
  PI,
  tau,
  sin,
  cos,
  ease,
  settle,
} from './stage.js'

const panel = solid(0x213731, 0.38, 0.28),
  green = solid(0xc6fa54, 0.31, 0.31),
  chalk = '#fffae7',
  neon = '#cdfd60',
  black = '#151b1a'
function artwork() {
  const sheets = []
  const make = (lines, bg, fg, check = false) =>
    texture(1536, 2048, (c, w, h) => {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          if (check && j < 3) continue
          const x = i * 384,
            y = j * 512
          c.save()
          c.beginPath()
          c.rect(x, y, 384, 512)
          c.clip()
          c.fillStyle = fg
          c.textAlign = 'center'
          c.textBaseline = 'middle'
          c.translate(x + 192, y + 278)
          c.scale(0.79, 1)
          c.font = '790 489px Studio'
          c.fillText(lines[j][i], 0, 0)
          c.restore()
        }
      if (check) {
        c.strokeStyle = fg
        c.lineWidth = 198
        c.lineCap = 'round'
        c.lineJoin = 'round'
        c.beginPath()
        c.moveTo(246, 756)
        c.lineTo(601, 1111)
        c.lineTo(1284, 420)
        c.stroke()
      }
      for (let j = 0; j < 8; j++) {
        const b = c.createLinearGradient(0, j * 256, 0, j * 256 + 256)
        b.addColorStop(0, '#fff1')
        b.addColorStop(0.25, '#fff0')
        b.addColorStop(0.9, '#0001')
        b.addColorStop(1, '#0003')
        c.fillStyle = b
        c.fillRect(0, j * 256, w, 256)
      }
    })
  sheets.push(make(['PLAN', 'MAKE', 'TEST', 'SHIP'], black, chalk))
  sheets.push(make(['0309', '0517', '1012', '1430'], black, '#ffac39'))
  sheets.push(make(['TUE ', 'WED ', 'THU ', 'FRI '], black, chalk))
  sheets.push(make(['PLAN', 'MAKE', 'TEST', 'SHIP'], black, neon))
  sheets.push(make(['    ', '    ', '    ', 'DONE'], neon, black, true))
  return sheets
}
export function setup(width) {
  const stage = studio(width, { wall: 0x136246, glow: 0xc2f582, edge: 0xcaffd9 })
  const { root, aim, key, spot } = stage
  const housing = group(root)
  housing.name = 'board'
  const rim = new T.PointLight(0xfff6ce, 0, 6)
  stage.scene.add(rim)
  block(housing, panel, 5.49, 7.72, 1.19, 0.4, 0, 0, -0.64, 0.21)
  block(housing, gum, 5.5, 7.72, 0.109, 0.39, 0, 0, -0.153)
  block(housing, panel, 5.6, 7.82, 0.42, 0.41, 0, 0, 0.102, 0.134)
  block(housing, gum, 5.17, 6.43, 0.108, 0.19, 0, -0.219, 0.32)
  for (let s of [-1, 1]) {
    for (let y of [-3.58, 3.56]) bolt(housing, s * 2.45, y, 0.32, 0.87)
    for (let i = 0; i < 14; i++) block(housing, gum, 0.051, 0.12, 0.65, 0.024, s * 2.74, 2.22 - i * 0.324, -0.7)
  }
  symbol(housing, green, 0.24, 0.075, -1.892, 3.376, 0.35)
  label(housing, 'Daymark', chalk, -0.855, 3.376, 0.319, 1.51, 0.45)
  label(housing, 'WEEK   42', '#c6dacc', 1.17, 3.375, 0.319, 1.08, 0.257)
  for (let i = 0; i < 4; i++) block(housing, gum, 0.5, 0.037, 0.02, 0.01, 0, -3.53 - i * 0.067, 0.32)
  const lights = []
  for (let i = 0; i < 3; i++) {
    disc(housing, ink, 0.1, 0.046, 1.91, 3.68 - 0.259 * i, 0.318)
    const m = solid(0x60685c, 0.1, 0.22, { emissive: 0xcfff57 })
    lights.push(m)
    disc(housing, m, 0.074, 0.095, 1.91, 3.68 - 0.259 * i, 0.335, 0.032)
  }
  const maps = artwork(),
    faces = maps.map((map) => solid(0xffffff, 0.02, 0.56, { map }))
  const cells = []
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const g = group(housing, (i - 1.5) * 1.233, (1.5 - j) * 1.54 - 0.219, 0.432)
      block(g, ink, 1.21, 1.51, 0.14, 0.062, 0, 0, 0.012)
      function half(up) {
        const half = group(g, 0, 0, 0.057)
        const leaf = block(half, ink, 1.166, 0.726, 0.043, 0.041, 0, up * 0.379, 0.031)
        const geo = new T.PlaneGeometry(1.139, 0.71)
        const uv = geo.attributes.uv
        for (let k = 0; k < uv.count; k++)
          uv.setXY(k, (uv.getX(k) + i) / 4, 1 - (j + (up < 0 ? 0.5 : 0) + (1 - uv.getY(k)) / 2) / 4)
        const print = mesh(half, geo, faces[0], 0, up * 0.379, 0.055)
        print.castShadow = false
        return { half, leaf, print }
      }
      const top = half(1),
        bottom = half(-1),
        moving = half(1)
      // Pivot around the horizontal shaft. The incoming reverse face is readable once it passes vertical.
      for (let s of [-1, 1]) {
        const b = disc(g, chrome, 0.047, 0.097, s * 0.565, 0, 0.111, 0.008)
        b.rotation.y = PI / 2
        block(g, gum, 0.034, 0.216, 0.036, 0.012, s * 0.545, 0, 0.125)
      }
      const wave = i * 0.053 + j * 0.095
      const times = [1.62 + wave * 0.92, 2.26 + wave * 0.64, 3.89 + wave * 0.68, 5 + wave * 3.9]
      cells.push((t) => {
        const index = times.filter((v) => t > v).length
        const k = index ? ease(t, times[index - 1], times[index - 1] + 0.34) : 1
        const was = Math.max(0, index - 1)
        const show = (piece, id) => {
          piece.print.material = faces[id]
          piece.leaf.material = id === 4 ? green : ink
        }
        show(top, index)
        show(bottom, k >= 1 ? index : was)
        moving.half.visible = k < 1
        if (k < 1) {
          show(moving, k < 0.5 ? was : index)
          const sign = k < 0.5 ? 1 : -1
          moving.half.rotation.x = k * PI - (k < 0.5 ? 0 : PI)
          moving.leaf.position.y = moving.print.position.y = sign * 0.379
          moving.print.geometry = k < 0.5 ? top.print.geometry : bottom.print.geometry
          moving.half.position.z = 0.14
        }
      })
    }
  return {
    stage,
    update(t) {
      for (const cell of cells) cell(t)
      lights.forEach((l, i) => (l.emissiveIntensity = t > 5 + 0.417 * i ? 1.6 : 0.01))
      // Hold the full board still from the last word through the final latch.
      const early = ease(t, 0.15, 1.1),
        front = ease(t, 2.87, 3.35),
        last = ease(t, 8.35, 10.21)
      const shine = ease(t, 0.1, 1.47) + ease(t, 6.99, 8.38) + ease(t, 9, 10.62)
      rim.position.set(-4 + 8 * (shine % 1), 3.95, 1.21)
      rim.intensity = 7.1 * sin(shine * PI) ** 2
      key.position.set(-4, 6, 8)
      const lit = ease(t, 5, 6.99)
      spot.position.set(0.15, 1, -2.05)
      spot.intensity = 39 + lit * 73
      stage.back.material.color.setRGB(0.005, 0.089 + 0.207 * lit, 0.051 + 0.051 * lit)
      if (t < 1.62) aim([0, 0, 0], -0.51 + 0.29 * early, 0.21 - 0.14 * early, 21.92 - 0.66 * early, 35, 0, 0.49)
      else if (t < 2.87) aim([-0.59, 0.34, 0.54], 0.93 - 0.165 * ease(t, 1.62, 2.32), -0.32, 8.33, 34, -0.21, 1.08)
      else if (t < 8.35) aim([0, -0.03, 0], -0.32 + 0.32 * front, 0.106 - 0.106 * front, 21 - 0.44 * front, 35, 0, 0.52)
      else aim([0, -0.03, 0], 0.33 * sin(last * PI) ** 2, 0.13 * sin(last * PI) ** 2, 20.56 + 0.48 * last, 35, 0, 0.56)
    },
  }
}
