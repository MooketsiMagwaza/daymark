import {
  T,
  studio,
  group,
  solid,
  block,
  mesh,
  disc,
  hoop,
  ridges,
  bolt,
  texture,
  badge,
  label,
  type,
  mark,
  symbol,
  ink,
  gum,
  chrome,
  red,
  satin,
  PI,
  tau,
  sin,
  cos,
  ease,
  settle,
  lerp,
} from './stage.js'
const carbon = '#131617',
  paper = '#fffbef'
export function setup(width) {
  const stage = studio(width, { wall: 0xc6330e, glow: 0xff8431, edge: 0xffebc4 })
  const { root, aim, key, spot } = stage
  const ivory = solid(0xe1decf, 0.05, 0.4),
    sand = solid(0x9d998d, 0.05, 0.42)
  const grain = texture(512, 512, (c) => {
    let seed = 75
    const d = c.createImageData(512, 512)
    for (let i = 0; i < d.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647
      d.data.set([seed % 256, seed % 256, seed % 256, 255], i)
    }
    c.putImageData(d, 0, 0)
  })
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.repeat.set(2, 2)
  ivory.bumpMap = grain
  ivory.bumpScale = 0.0028
  const rim = new T.PointLight(0xffdea1, 0, 7)
  stage.scene.add(rim)
  const lamp = new T.PointLight(0xff491e, 0, 2.6)
  stage.scene.add(lamp)
  const box = group(root, 0, 0.92, 0)
  block(box, sand, 4.09, 3.8, 1.1, 0.48, 0, 0, -0.52, 0.26)
  block(box, gum, 4.11, 3.82, 0.12, 0.48, 0, 0, 0)
  block(box, ivory, 4.14, 3.86, 0.84, 0.48, 0, 0, 0.44, 0.18)
  // Upper rim and cable strain relief.
  const wire = new T.CatmullRomCurve3([
    new T.Vector3(-1.07, 1.76, -0.43),
    new T.Vector3(-1.06, 2.66, -0.43),
    new T.Vector3(-0.3, 3.79, -0.65),
    new T.Vector3(1.4, 4.75, -1.2),
    new T.Vector3(2.1, 7, -1.2),
  ])
  mesh(box, new T.TubeGeometry(wire, 72, 0.086, 16, false), gum)
  for (let j = 0; j < 8; j++) disc(box, ink, 0.175 - 0.006 * j, 0.063, -1.07, 1.92 + j * 0.08, -0.43).rotation.x = PI / 2
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) block(box, gum, 0.02, 0.054, 0.63, 0.009, s * 2.044, 0.94 - 0.107 * i, -0.45)
    for (let i = 0; i < 2; i++) bolt(box, 1.72 * s, 1.57 * (1 - 2 * i), 0.861, 0.68)
  }
  symbol(box, ink, 0.195, 0.027, -1.24, 1.52, 0.875)
  label(box, 'Daymark', carbon, -0.43, 1.52, 0.863, 1.38, 0.39)
  label(box, 'DP / 01', carbon, 1.11, 1.51, 0.863, 0.65, 0.21)
  block(box, ink, 3.41, 1.04, 0.12, 0.17, 0, 0.62, 0.89)
  block(box, gum, 3.26, 0.89, 0.044, 0.127, 0, 0.62, 0.956)
  const displays = ['03 / 03', 'READY', 'PRINT', 'DONE'].map((s, i) => {
    const g = badge(box, 3.15, 0.74, 0.983, 0, 0.62, (c, w, h) => {
      type(c, s, 45, h * 0.5, 168, i === 3 ? '#cbff84' : '#ffb145', 660)
      for (let a = 0; a < 3; a++) {
        c.fillStyle = i === 3 ? '#c2ff6d' : '#ff8541'
        c.fillRect(w - 195 + a * 50, 64, 30, 112)
      }
      c.globalCompositeOperation = 'destination-out'
      for (let j = 0; j < h; j += 5) c.fillRect(0, j, w, 1.2)
    })
    g.material = new T.MeshBasicMaterial({ map: g.material.map, transparent: true })
    return g
  })
  const shell = block(
    box,
    new T.MeshPhysicalMaterial({
      color: 0x0b0c09,
      metalness: 0.2,
      roughness: 0.12,
      transparent: true,
      opacity: 0.22,
      clearcoat: 1,
      depthWrite: false,
    }),
    3.26,
    0.88,
    0.075,
    0.113,
    0,
    0.62,
    1.01,
  )
  shell.castShadow = false
  shell.renderOrder = 3
  const knob = group(box, 1.1, -0.54, 0.906)
  disc(knob, gum, 0.489, 0.09, 0, 0, 0)
  disc(knob, satin, 0.428, 0.14, 0, 0, 0.07)
  const button = group(knob)
  disc(button, red, 0.375, 0.284, 0, 0, 0.237, 0.048)
  ridges(button, red, 52, 0.373, 0.029, 0.015, 0.13, 0.225)
  hoop(button, red, 0.303, 0.008, 0.38)
  label(button, 'GO', '#fff4d6', 0, 0, 0.384, 0.43, 0.25)
  const dial = group(box, -1.23, -0.55, 0.93)
  disc(dial, gum, 0.345, 0.174, 0, 0, 0)
  ridges(dial, ink, 44, 0.343, 0.023, 0.028, 0.138, 0.018)
  disc(dial, chrome, 0.28, 0.08, 0, 0, 0.094)
  disc(dial, ink, 0.247, 0.09, 0, 0, 0.11)
  block(dial, ivory, 0.029, 0.132, 0.012, 0.008, 0, 0.163, 0.16)
  for (let i = 0; i < 17; i++) {
    const a = (i - 8) * 0.263
    block(box, ink, 0.016, i % 4 ? 0.04 : 0.085, 0.012, 0, -1.23 + sin(a) * 0.431, -0.55 + cos(a) * 0.431, 0.862).rotation.z = -a
  }
  for (let i = 0; i < 6; i++) {
    block(box, sand, 0.77, 0.062, 0.03, 0.03, -0.115, -0.217 - i * 0.126, 0.853)
    block(box, gum, 0.729, 0.029, 0.01, 0.012, -0.115, -0.203 - i * 0.126, 0.866)
  }
  block(box, ink, 3.05, 0.34, 0.12, 0.12, 0, -1.382, 0.895)
  block(box, chrome, 2.79, 0.056, 0.09, 0.023, 0, -1.453, 0.957)
  block(box, gum, 2.7, 0.135, 0.11, 0.052, 0, -1.345, 0.966)
  const receipt = texture(1024, 1740, (c, w, h) => {
    c.fillStyle = paper
    c.fillRect(0, 0, w, h)
    mark(c, 128, 146, 84, carbon, paper)
    type(c, 'Daymark', 233, 146, 126, carbon, 710)
    c.fillStyle = carbon
    c.fillRect(70, 268, 884, 7)
    type(c, 'STUDIO 04', 70, 347, 53, carbon, 710, 'left', 0.06)
    type(c, 'FRI   /   16', 951, 347, 53, carbon, 710, 'right', 0.06)
    type(c, 'Launch', 55, 551, 261, carbon, 790, 'left', -0.08)
    for (let i = 0; i < 3; i++) {
      const y = 770 + i * 136
      c.beginPath()
      c.arc(116, y, 40, 0, tau)
      c.fill()
      c.lineCap = 'round'
      c.strokeStyle = paper
      c.lineWidth = 10
      c.beginPath()
      c.moveTo(98, y)
      c.lineTo(112, y + 12)
      c.lineTo(135, y - 14)
      c.stroke()
      type(c, ['Site live', 'Invites sent', 'Doors open'][i], 200, y, 79, carbon, 580)
    }
    for (let j = 70; j < 954; j += 32) c.fillRect(j, 1156, 18, 4)
    type(c, 'Complete', 65, 1282, 127, carbon, 740)
    type(c, '3/3', 948, 1282, 99, carbon, 700, 'right')
    for (let j = 0; j < 137; j++) {
      c.fillRect(72 + 6.4 * j, 1420, 1.7 + sin(j * 7) * 1.4 + (j % 3), 136)
    }
    type(c, 'D   M    /    0   4    /    0   1   6', 512, 1621, 41, carbon, 580, 'center', 0.15)
  })
  const sheet = new T.PlaneGeometry(2.46, 4.18, 24, 100)
  const slip = mesh(
    box,
    sheet,
    solid(0xfffdf9, 0, 0.78, { map: receipt, side: T.DoubleSide, bumpMap: grain, bumpScale: 0.0015 }),
    0,
    -1.34,
    1.02,
  )
  // Feed a continuous strip through the nip. Hide the unprinted area inside the body.
  box.name = 'printer'
  slip.name = 'paper'
  dial.name = 'dial'
  button.name = 'button'
  const pos = sheet.attributes.position
  function feed(length, t) {
    for (let j = 0; j <= 100; j++) {
      const s = length - 4.18 * (1 - j / 100)
      const dist = Math.max(0, s),
        bend = 0.48 + 0.14 * sin(t * 7 - dist * 1.1) * Math.exp(-Math.max(0, t - 7.2) * 1.85)
      const y = -dist + 0.22 * (1 - Math.exp(-dist * 5))
      const z = s < 0 ? Math.max(-0.23, s * 2) : 0.34 * (1 - Math.exp(-s * 5)) + 0.12 * dist + bend * Math.pow(dist / 4.2, 3)
      for (let i = 0; i <= 24; i++) pos.setXYZ(j * 25 + i, (i / 24 - 0.5) * 2.46, y, z + Math.pow((i - 12) / 12, 2) * 0.04 * dist)
    }
    sheet.computeVertexNormals()
    pos.needsUpdate = true
  }
  return {
    stage,
    update(t) {
      const impact = settle(t, 4.855, 0.425) - settle(t, 5.32, 0.72)
      button.position.z = -impact * 0.195

      dial.rotation.z = -2.5 * ease(t, 1, 3.7) + 1.6 * ease(t, 5.1, 7.1)
      const state = t < 1.68 ? 0 : t < 5 ? 1 : t < 7.1 ? 2 : 3
      displays.forEach((d, i) => (d.visible = state === i))
      const len = 0.23 + 1.06 * ease(t, 5, 5.79) + 1.32 * ease(t, 5.79, 6.27) + 1.57 * ease(t, 6.27, 7.09)
      feed(len, t)
      // Keep the press and paper travel readable without chasing the slip.
      const turn = ease(t, 0.23, 1.31),
        hero = ease(t, 9.27, 10.14)
      box.position.y = t < 5.56 ? 0.52 : 1.6
      box.rotation.z = t < 1.71 ? 0.095 * (1 - turn) : 0
      lamp.position.set(1.11, 0, 1.99)
      lamp.intensity = t < 5.56 ? 0.44 * ease(t, 3.37, 3.83) + 1.75 * ease(t, 4.83, 5) * (1 - ease(t, 5.12, 5.51)) : 0
      const gleam = ease(t, 1.82, 2.98) + ease(t, 3.34, 4.43) + ease(t, 9.5, 10.68)
      rim.position.set(-3.6 + 7.2 * (gleam % 1), box.position.y + 1.53, 1.75)
      rim.intensity = 5.7 * sin(gleam * PI) ** 2
      spot.position.set(-0.8, 1, -2)
      spot.intensity = 49 + 25 * ease(t, 5, 5.63)
      key.position.set(-4, 5, 8)
      if (t < 1.71) aim([0, 0.42, 0], -0.55 + 0.35 * turn, 0.25 - 0.17 * turn, 15.8 - 0.55 * turn, 34, 0, 0.65)
      else if (t < 3.32) aim([-1.23, -0.165, 1.09], -0.42 + 0.32 * ease(t, 1.83, 2.68), 0.14, 3.94, 32, 0, 1.23)
      else if (t < 5.56) aim([1.09, -0.01, 1.19], 0.56 - 0.31 * ease(t, 3.32, 4.17), 0.11, 4.28, 32, 0, 1.12)
      else if (t < 7.5) aim([0, -0.45, 0.84], -0.195, 0.065, 19.7, 34, 0, 0.52)
      else if (t < 9.27) aim([0, -1.83, 1.65], 0.052, -0.12, 10.34, 34, 0, 0.46)
      else aim([0, -0.39, 0.65], 0.34 - 0.34 * hero, 0.14 - 0.14 * hero, 20.64, 34, 0, 0.52)
    },
  }
}
