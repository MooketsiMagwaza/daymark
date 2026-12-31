import {
  T,
  studio,
  group,
  solid,
  mesh,
  block,
  disc,
  hoop,
  ring,
  ridges,
  bolt,
  badge,
  label,
  type,
  symbol,
  ink,
  gum,
  chrome,
  brass,
  PI,
  tau,
  sin,
  cos,
  ease,
  settle,
  lerp,
} from './stage.js'

const dark = solid(0x222839, 0.87, 0.23),
  blue = solid(0x182438, 0.45, 0.34),
  gold = solid(0xf1bb61, 0.76, 0.24)
const fire = solid(0xff551c, 0.27, 0.25, { emissive: 0xed3105, emissiveIntensity: 0.32 })
const green = solid(0xc4ff69, 0.04, 0.27, { emissive: 0x74c02e, emissiveIntensity: 0.45 })
export function setup(width) {
  const stage = studio(width, { wall: 0x0e1728, glow: 0x417acd, edge: 0x9ac7ff })
  const { root, aim, key, spot, edge, scene, back } = stage
  key.color.set(0xffe1b5)
  edge.intensity = 5
  const glint = new T.PointLight(0xff751f, 6, 9)
  scene.add(glint)
  const movement = group(root),
    barrel = group(movement),
    work = group(movement),
    face = group(movement),
    dial = group(movement),
    hands = group(movement)
  const stacks = [barrel, work, face, dial, hands]
  // Back, fluted case and crown.
  disc(barrel, dark, 2.08, 0.57, 0, 0, -0.36, 0.088)
  hoop(barrel, chrome, 1.975, 0.063, -0.621)
  hoop(barrel, brass, 1.982, 0.032, -0.61)
  disc(barrel, chrome, 2.151, 0.24, 0, 0, -0.196, 0.06)
  disc(barrel, gum, 2.16, 0.115, 0, 0, -0.14)
  ridges(barrel, chrome, 180, 2.15, 0.041, 0.038, 0.081, -0.144)
  disc(barrel, blue, 2.07, 0.128, 0, 0, -0.052, 0.036)
  for (let i = 0; i < 9; i++) hoop(barrel, dark, 0.3 + i * 0.187, 0.015, 0.012)
  const knob = group(barrel, 2.217, 0, -0.25)
  knob.rotation.y = PI / 2
  disc(knob, chrome, 0.263, 0.34, 0, 0, 0.025, 0.05)
  ridges(knob, chrome, 44, 0.265, 0.022, 0.03, 0.208, 0.046)
  disc(knob, fire, 0.18, 0.02, 0, 0, 0.193, 0.008)
  const gears = []
  function gear(x, y, r, teeth, m) {
    const g = group(work, x, y, 0.13)
    ring(g, m, r, 0.81 * r, 0.105, 0.03, 0.012)
    ridges(g, m, teeth, r, 0.075, 0.102, 0.09, 0.032)
    for (let j = 0; j < 3; j++) block(g, m, 0.084, 1.82 * r, 0.083, 0.026, 0, 0, 0.027).rotation.z = (PI * j) / 3
    disc(g, chrome, 0.134, 0.16, 0, 0, 0.033)
    bolt(g, 0, 0, 0.115, 0.85)
    gears.push(g)
  }
  gear(-0.54, 0.25, 0.73, 42, gold)
  gear(0.75, 0.39, 0.53, 30, chrome)
  gear(0.14, -0.86, 0.532, 30, gold)
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4
    disc(work, dark, 0.127, 0.38, sin(a) * 1.82, cos(a) * 1.82, 0.149)
    bolt(work, 1.82 * sin(a), 1.82 * cos(a), 0.348, 0.92)
  }
  // Concentric cut-through dial. The escapement is visible through its centre.
  ring(face, chrome, 2.134, 1.304, 0.344, 0.187, 0.052)
  ring(face, blue, 2.018, 1.261, 0.183, 0.341, 0.034)
  ring(face, dark, 2.047, 1.974, 0.118, 0.41)
  hoop(face, gold, 1.27, 0.023, 0.43)
  hoop(face, chrome, 2.11, 0.024, 0.34)
  hoop(face, gum, 1.884, 0.012, 0.431)
  ridges(face, chrome, 120, 1.933, 0.009, 0.054, 0.012, 0.434)
  ridges(face, gold, 12, 1.924, 0.035, 0.106, 0.023, 0.44)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    label(face, String(i || 12), '#fff4d9', 1.705 * sin(a), 1.705 * cos(a), 0.438, 0.436, 0.357)
  }
  for (let i = 0; i < 60; i++) {
    const a = (tau * i) / 60
    block(
      face,
      i % 5 ? chrome : gold,
      i % 5 ? 0.019 : 0.044,
      i % 5 ? 0.066 : 0.112,
      0.017,
      0,
      1.395 * sin(a),
      1.395 * cos(a),
      0.44,
    ).rotation.z = -a
  }
  const timing = group(dial)
  ring(timing, dark, 2.124, 2.055, 0.122, 0.468, 0.015)
  ridges(timing, chrome, 120, 2.091, 0.037, 0.04, 0.015, 0.533)
  for (let i = 0; i < 4; i++) {
    let a = (i * PI) / 2
    block(timing, fire, 0.049, 0.162, 0.04, 0.014, 2.042 * sin(a), 2.042 * cos(a), 0.54).rotation.z = -a
  }
  // Two leaves sweep over the workings, exposing a deep blue enamel dial.
  const enamel = group(dial)
  disc(enamel, blue, 1.21, 0.076, 0, 0, 0.451, 0.034)
  hoop(enamel, chrome, 1.182, 0.014, 0.484)
  for (let i = 0; i < 9; i++) hoop(enamel, dark, 1.015 + i * 0.016, 0.006, 0.491)
  symbol(enamel, gold, 0.19, 0.037, 0.575, 0.56, 0.51)
  label(enamel, 'Daymark', '#ffe6ac', 0.575, 0.29, 0.5, 0.84, 0.235)
  label(enamel, 'AUTOMATIC', '#e9dcc2', 0, -0.816, 0.5, 0.958, 0.145)
  block(enamel, gum, 0.936, 0.326, 0.029, 0.043, 0, -0.49, 0.505)
  const days = ['FRI   16', 'SAT  17'].map((s, i) => label(enamel, s, i ? '#d0fd92' : '#fffbea', 0, -0.49, 0.524, 0.87, 0.25))
  const hour = group(hands, 0, 0, 0.588),
    minute = group(hands, 0, 0, 0.675),
    sec = group(hands, 0, 0, 0.765)
  movement.name = 'clock'
  hour.name = 'hour'
  minute.name = 'minute'
  sec.name = 'second'
  days[0].name = 'Friday'
  days[1].name = 'Saturday'
  for (const [p, len] of [
    [hour, 1.08],
    [minute, 1.52],
  ]) {
    block(p, chrome, 0.123, len + 0.17, 0.041, 0.053, 0, (len - 0.17) / 2, 0)
    block(p, green, 0.066, len - 0.29, 0.018, 0.025, 0, len * 0.5 + 0.057, 0.026)
  }
  block(sec, fire, 0.032, 2.08, 0.032, 0.015, 0, 0.755, 0)
  hoop(sec, fire, 0.061, 0.019, 0, 0, -0.206)
  disc(hands, dark, 0.145, 0.241, 0, 0, 0.695, 0.03)
  disc(hands, chrome, 0.105, 0.036, 0, 0, 0.82, 0.012)
  disc(hands, fire, 0.056, 0.018, 0, 0, 0.84, 0.006)
  return {
    stage,
    update(t) {
      const build = ease(t, 1.56, 3.67),
        shut = ease(t, 4.27, 5),
        open = 1 - shut
      back.rotation.y = 0.52 * ease(t, 1.7, 2.95) * (1 - ease(t, 4.32, 5.02))
      back.position.z = -3.6 - 1.55 * open
      const shock = t < 5 ? 0 : Math.exp(-(t - 5) * 6) * sin((t - 5) * 25)
      const spread = (0.46 + 0.54 * build) * open
      for (const [i, g] of stacks.entries()) {
        g.position.z = (i - 2) * 1.59 * spread + shock * (i - 2) * 0.034
        g.rotation.z = spread * (i - 2) * 0.37 * sin(t * 0.95) + open * (i * 0.38)
      }
      const seal = ease(t, 4.55, 4.985)
      enamel.scale.setScalar(Math.max(0.0001, seal))
      gears.forEach((g, i) => (g.rotation.z = (i ? -1.4 : 1) * (t * 0.92 + 0.7 * ease(t, 4.3, 5))))
      timing.rotation.z = tau * ease(t, 2, 5) + (PI / 2) * ease(t, 5.3, 7.11)
      // Advance from 23:48 to 00:00. Align the final second with the date.
      const midnight = 426 / 60
      const minuteOffset = -12 * (1 - ease(t, 5.06, midnight))
      hour.rotation.z = (-tau * minuteOffset) / 720
      minute.rotation.z = (-tau * minuteOffset) / 60
      let tick = 0
      for (let i = 0; i < 17; i++) tick += ease(t, midnight + ((i - 5) * 5) / 12 - 0.09, midnight + ((i - 5) * 5) / 12)
      sec.rotation.z = (-tau * (tick - 6)) / 60
      days[0].visible = t < midnight
      days[1].visible = !days[0].visible
      const light = ease(t, 4.6, 5.8)
      glint.position.set(3 - 5 * ease(t, 5, 10), -3.6, 2.12)
      glint.intensity = light * 14
      spot.position.set(-2 + 4 * ease(t, 2.8, 9), 1, -2)
      spot.intensity = 30 + light * 47
      key.position.x = -7 + 6 * ease(t, 0, 8)
      movement.rotation.y = 0.25 * shock
      movement.rotation.z = 0.17 * open - 0.105 + 0.105 * ease(t, 5.1, 6.22)
      if (t < 1.71) aim([-0.34, 0.24, -0.56], -0.54 + 0.4 * ease(t, 0, 1.71), 0.16, 4.8, 34, -0.36, 1.13)
      else if (t < 4.99) {
        const k = ease(t, 1.71, 3.34),
          cut = ease(t, 4.02, 5)
        aim([0, 0, 0.18], lerp(0.68, 1.236, k) - 0.37 * cut, 0.42 - 0.26 * k, 16.7 + 4.4 * k - 6.7 * cut, 36, 1.26 - 0.19 * k, 0.34)
      } else if (t < 6.24) aim([0, 0, 0], 0.86 - 0.6 * ease(t, 5, 6.24), -0.44, 14.41 + shock * 0.64, 36, -0.19, 0.75)
      else if (t < 8.34) aim([0, 0.09, 0.515], -0.25 * (1 - ease(t, 6.24, 6.8)), -0.075, 8.76, 33, 0, 0.68)
      else
        aim(
          [0.118, 0, 0.27],
          -0.72 + 0.935 * ease(t, 8.34, 10.36),
          0.52 - 0.53 * ease(t, 8.34, 10.36),
          14.85 + 1.33 * ease(t, 8.34, 10.36),
          35,
          0.08 - 0.08 * ease(t, 8.34, 10.36),
          0.57,
        )
    },
  }
}
