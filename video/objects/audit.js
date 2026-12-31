// Project the subject through the actual lens, including parent motion.
// Report the smallest margin on either side, above and below, in delivery pixels.
import { Vector3 } from 'three'
const corners = (x, y, z) => [-x, x].flatMap((a) => [-y, y].flatMap((b) => z.map((c) => new Vector3(a, b, c))))
export function audit({ lens, scene }, update, id) {
  const tests = []
  function shot(name, start, end, object, points, safe = false, lock = false) {
    tests.push({ name, start, end, object, points, safe, lock, margin: [1080, 1920, 1920] })
  }
  if (id === 'press') {
    const printer = scene.getObjectByName('printer')
    const receipt = scene.getObjectByName('paper')
    const body = corners(2.07, 1.93, [-1.07, 1.3])
    const edge = []
    for (let j = 0; j <= 100; j++) for (const i of [0, 24]) edge.push(j * 25 + i)
    const strip = () => edge.map((i) => new Vector3().fromBufferAttribute(receipt.geometry.attributes.position, i))
    shot('Opening', 0, 103, printer, body)
    shot('Dial', 103, 200, scene.getObjectByName('dial'), corners(0.35, 0.35, [0, 0.17]), true)
    shot('Press and release', 200, 334, scene.getObjectByName('button'), corners(0.38, 0.38, [0.095, 0.385]), true)
    shot('Feed', 334, 450, printer, body, true, true)
    shot('Moving edges', 334, 450, receipt, strip, true)
    shot('Read the slip', 450, 557, receipt, strip, true, true)
    shot('End', 557, 720, printer, body, true)
    shot('Receipt', 557, 720, receipt, strip, true)
    shot('Last hold', 609, 720, printer, body, false, true)
  } else if (id === 'flip') {
    const housing = scene.getObjectByName('board')
    const body = corners(2.8, 3.91, [-1.25, 0.43])
    shot('Opening', 0, 98, housing, body, true)
    shot('Return to full board', 173, 720, housing, body, true)
    shot('Action and result', 202, 501, housing, body, true, true)
    shot('Last hold', 613, 720, housing, body, true, true)
  } else if (id === 'orbit') {
    const clock = scene.getObjectByName('clock')
    const date = scene.getObjectByName('Saturday')
    shot('Date change', 409, 501, date, corners(0.435, 0.125, [0]), true, true)
    const face = Array.from(
      { length: 120 },
      (_, i) => new Vector3(2.17 * Math.sin((i * Math.PI) / 60), 2.17 * Math.cos((i * Math.PI) / 60), 0.4),
    )
    shot('Last hold', 622, 720, clock, face, true, true)
    const hands = ['hour', 'minute', 'second'].map((name) => scene.getObjectByName(name))
    const prior = scene.getObjectByName('Friday')
    for (let f = 0; f < 720; f++) {
      update(f / 60)
      if (date.visible !== f >= 426 || date.visible === prior.visible) throw Error('Wrong date at frame ' + f)
      if (f === 426 && hands.some((hand) => Math.abs(hand.rotation.z) > 1e-6)) throw Error('The date changed off midnight')
    }
  } else throw Error('No framing plan for ' + id)
  for (let n = 0; n < 720; n++) {
    update(n / 60)
    scene.updateMatrixWorld()
    lens.updateMatrixWorld()
    for (const test of tests) {
      if (n < test.start || n >= test.end) continue
      const { points, object, lock } = test
      const matrix = lens.projectionMatrix.clone().multiply(lens.matrixWorldInverse).multiply(object.matrixWorld)
      // Test displacement in delivery pixels. A decaying mechanical spring
      // continues to change the transform long after it becomes invisible.
      if (lock && test.initial) {
        for (const point of typeof points === 'function' ? points() : points) {
          const offset = point.clone().applyMatrix4(matrix).sub(point.clone().applyMatrix4(test.initial))
          const distance = Math.hypot(540 * offset.x, 960 * offset.y)
          if (distance > 0.05) throw Error(test.name + ' moved ' + distance + ' pixels at frame ' + n)
        }
      }
      test.initial ??= matrix
      for (const p of typeof points === 'function' ? points() : points) {
        const v = p.clone().applyMatrix4(matrix)
        if (!Number.isFinite(v.z) || Math.abs(v.z) > 1) throw Error('Lens clipping at frame ' + n)
        const margins = [540 * (1 - Math.abs(v.x)), 960 * (1 - v.y), 960 * (1 + v.y)]
        test.margin = test.margin.map((a, i) => Math.min(a, margins[i]))
      }
    }
  }
  const report = tests.map(({ name, start, end, margin, lock, safe }) => ({
    name,
    start,
    frames: end - start,
    lock,
    margin: margin.map(Math.floor),
    ok: margin[0] >= 24 && margin[1] >= (safe ? 250 : 24) && margin[2] >= (safe ? 340 : 24),
  }))
  return report
}
