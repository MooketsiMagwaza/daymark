import * as T from 'three'
export { T }
export const { sin, cos, PI } = Math,
  tau = PI * 2
export const lerp = (a, b, k) => a + (b - a) * k
export const clamp = (k) => Math.max(0, Math.min(k, 1))
export const ease = (t, a, b) => {
  const k = clamp((t - a) / (b - a))
  return k * k * (3 - 2 * k)
}
export const settle = (t, start, length = 0.55) => {
  const k = (t - start) / length
  return k < 0 ? 0 : 1 - Math.exp(-k * 6) * Math.cos(k * 9)
}
export function put(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}
export const group = (p, ...xyz) => put(p, new T.Group(), ...xyz)
export const solid = (color, metalness = 0.04, roughness = 0.42, opts = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...opts })
export const mesh = (p, g, m, ...xyz) => {
  const it = put(p, new T.Mesh(g, m), ...xyz)
  it.castShadow = it.receiveShadow = true
  return it
}
export const ink = solid(0x141619, 0.18, 0.34),
  chrome = solid(0xd1d3d4, 0.96, 0.23),
  satin = solid(0xa4a5a6, 0.91, 0.34),
  gum = solid(0x0c0d10, 0, 0.7),
  red = solid(0xff410d, 0.13, 0.27),
  brass = solid(0xe5a242, 0.89, 0.28)
const cache = new Map()
export function rounded(w, h, r) {
  const s = new T.Shape(),
    a = w / 2 - r,
    b = h / 2 - r
  s.absarc(a, b, r, 0, PI / 2)
  s.absarc(-a, b, r, PI / 2, PI)
  s.absarc(-a, -b, r, PI, PI * 1.5)
  s.absarc(a, -b, r, PI * 1.5, tau)
  return s
}
export function extrude(shape, d, b) {
  const g = new T.ExtrudeGeometry(shape, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 10 })
  return g.translate(0, 0, b - d / 2)
}
export function block(p, m, w, h, d, r, x = 0, y = 0, z = 0, b = Math.min(0.075, d * 0.43, r * 0.85)) {
  const key = [w, h, d, r, b].join('/')
  if (!cache.has(key)) cache.set(key, r ? extrude(rounded(w - 2 * b, h - 2 * b, r - b), d, b) : new T.BoxGeometry(w, h, d))
  return mesh(p, cache.get(key), m, x, y, z)
}
export function disc(p, m, r, d, x, y, z, b = 0.015) {
  const key = 'c' + [r, d, b].join('/')
  if (!cache.has(key)) {
    const g = new T.LatheGeometry(
      [
        [0, -d / 2],
        [r - b, -d / 2],
        [r - b * 0.3, -d / 2 + b * 0.28],
        [r, -d / 2 + b],
        [r, d / 2 - b],
        [r - b * 0.3, d / 2 - b * 0.28],
        [r - b, d / 2],
        [0, d / 2],
      ].map(([a, c]) => new T.Vector2(a, c)),
      r < 0.15 ? 28 : 96,
    )
    cache.set(key, g.rotateX(PI / 2))
  }
  return mesh(p, cache.get(key), m, x, y, z)
}
export function hoop(p, m, r, t, z, x = 0, y = 0) {
  return mesh(p, new T.TorusGeometry(r, t, 12, 112), m, x, y, z)
}
export function ring(p, m, r, inner, d, z, b = 0.02) {
  const section = [
    [r - b, -d / 2],
    [r, -d / 2 + b],
    [r, d / 2 - b],
    [r - b, d / 2],
    [inner + b, d / 2],
    [inner, d / 2 - b],
    [inner, -d / 2 + b],
    [inner + b, -d / 2],
    [r - b, -d / 2],
  ]
  const g = new T.LatheGeometry(
    section.map(([a, c]) => new T.Vector2(a, c)),
    144,
  ).rotateX(PI / 2)
  return mesh(p, g, m, 0, 0, z)
}
export function ridges(p, m, count, r, w, h, d, z, off = 0) {
  const inst = put(p, new T.InstancedMesh(new T.BoxGeometry(w, h, d), m, count))
  const mat = new T.Matrix4()
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count + off
    inst.setMatrixAt(i, mat.makeRotationZ(a).setPosition(-sin(a) * r, cos(a) * r, z))
  }
  inst.castShadow = inst.receiveShadow = true
  return inst
}
export function bolt(p, x, y, z, size = 1) {
  const g = group(p, x, y, z)
  g.scale.setScalar(size)
  g.rotation.z = (x + y) * 3
  disc(g, gum, 0.111, 0.018, 0, 0, 0, 0.005)
  disc(g, satin, 0.094, 0.045, 0, 0, 0.012, 0.012)
  block(g, ink, 0.132, 0.023, 0.005, 0.008, 0, 0, 0.035)
  block(g, ink, 0.023, 0.132, 0.005, 0.008, 0, 0, 0.035)
  return g
}
export function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}
export function type(c, str, x, y, px, color, weight = 650, align = 'left', space = -0.04) {
  c.fillStyle = color
  c.font = weight + ' ' + px + 'px Studio'
  c.letterSpacing = space * px + 'px'
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(str, x, y)
}
export function mark(c, x, y, r, color, center) {
  c.save()
  c.translate(x, y)
  c.scale(r / 15, r / 15)
  c.translate(-20, -20)
  c.fillStyle = color
  c.fill(new Path2D('M20 5c0 9 6 15 15 15-9 0-15 6-15 15 0-9-6-15-15-15 9 0 15-6 15-15Z'))
  c.beginPath()
  c.arc(20, 20, 2.4, 0, tau)
  c.fillStyle = center
  c.fill()
  c.restore()
}
export function badge(p, w, h, z, x, y, paint, res = 1024) {
  const map = texture(res, Math.round((res * h) / w), paint)
  const face = mesh(
    p,
    new T.PlaneGeometry(w, h),
    solid(0xffffff, 0, 0.58, { map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
    x,
    y,
    z,
  )
  face.castShadow = false
  return face
}
export function label(p, str, color, x, y, z, w, h) {
  return badge(
    p,
    w,
    h,
    z,
    x,
    y,
    (c, W, H) => type(c, str, W / 2, H / 2, Math.min(H * 0.77, W / (str.length * 0.6)), color, 660, 'center', 0.01),
    512,
  )
}
export function symbol(p, m, r, d, x, y, z) {
  const s = new T.Shape()
  s.moveTo(0, r)
  s.bezierCurveTo(0, r * 0.4, r * 0.4, 0, r, 0)
  s.bezierCurveTo(r * 0.4, 0, 0, -r * 0.4, 0, -r)
  s.bezierCurveTo(0, -r * 0.4, -r * 0.4, 0, -r, 0)
  s.bezierCurveTo(-r * 0.4, 0, 0, r * 0.4, 0, r)
  const hole = new T.Path()
  hole.absarc(0, 0, r * 0.16, 0, tau, true)
  s.holes.push(hole)
  return mesh(p, extrude(s, d, Math.min(d * 0.24, r * 0.03)), m, x, y, z)
}
function room(renderer) {
  const world = new T.Scene()
  world.background = new T.Color(0x15131d)
  const box = (x, y, z, w, h, power, color = 0xffffff) => {
    const s = mesh(
      world,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }),
      x,
      y,
      z,
    )
    s.lookAt(0, 0, 0)
  }
  box(-7, 6, 6, 5, 11, 6, 0xffedd2)
  box(7, 0, 3, 1.6, 13, 7, 0xdceaff)
  box(8, 0, -4, 1, 13, 13)
  box(-5, 1, -7, 3, 11, 7, 0xffb07d)
  box(0, 7, 0, 12, 3, 8)
  box(2, -8, 3, 6, 4, 1.2)
  box(-2, 1, 9, 1.2, 10, 0.95)
  const bake = new T.PMREMGenerator(renderer)
  const result = bake.fromScene(world, 0.01, 0.1, 100).texture
  bake.dispose()
  return result
}
// Depth and colour come from the same lens. Edge-aware shading gives the
// switches, moving type and screws a contact shadow at their actual depth.
export function studio(width, theme) {
  const height = (width * 16) / 9
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  const gl = renderer.getContext(),
    ext = gl.getExtension('WEBGL_debug_renderer_info')
  console.log(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'WebGL2')
  renderer.setSize(width, height)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    lens = new T.PerspectiveCamera(33, 9 / 16, 0.35, 70)
  scene.environment = room(renderer)
  scene.environmentIntensity = 0.57
  const root = group(scene)
  const key = put(scene, new T.DirectionalLight(0xfff0dc, 2.45), -5, 6, 7)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.bias = -0.00012
  key.shadow.normalBias = 0.008
  key.shadow.radius = 7
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -6, near: 0.2, far: 24 })
  const edge = put(scene, new T.DirectionalLight(theme.edge, 3.2), 5, 3, -3)
  const fill = put(scene, new T.DirectionalLight(0xb3c5ff, 0.49), 5, -3, 5)
  const back = mesh(scene, new T.PlaneGeometry(500, 500), solid(theme.wall, 0.02, 0.8), 0, 0, -3.6)
  back.castShadow = false
  const spot = put(scene, new T.PointLight(theme.glow, 26, 20, 2), -2, 2, -1.9)
  const target = new T.WebGLRenderTarget(width, height, {
    type: T.HalfFloatType,
    samples: 4,
    depthTexture: new T.DepthTexture(width, height),
  })
  const fx = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const vars = {
    photo: { value: target.texture },
    depth: { value: target.depthTexture },
    focus: { value: 10 },
    iris: { value: 1 },
    gain: { value: 1 },
    res: { value: new T.Vector2(width, height) },
  }
  mesh(
    fx,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: vars,
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D photo,depth; uniform float focus,iris,gain; uniform vec2 res;
 float z(vec2 uv){return .35*70./(70.-texture2D(depth,uv).r*69.65);}
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
 float d=z(v),blur=min(11.,abs(1./d-1./focus)*iris*157.);
 float noise=hash(gl_FragCoord.xy);
 float occlusion=0.,w=1.;
 vec3 rgb=texture2D(photo,v).rgb;
 for(int i=0;i<16;i++){
 float k=(float(i)+.5)/16., a=2.39996*float(i)+noise*6.28;
 vec2 ray=vec2(cos(a),sin(a))*vec2(1./1080.,1./1920.);
 float zd=d-z(v+ray*(2.+30.*k*k));
 occlusion+=smoothstep(.012,.065,zd)*(1.-smoothstep(.12,.56,zd));
 if(blur>.6){ vec2 uv=v+ray*sqrt(k)*blur;
 float keep=smoothstep(-.18,0.,z(uv)-d);
 rgb+=texture2D(photo,uv).rgb*keep;w+=keep;}
 }
 rgb*=gain*(1.-.6*occlusion/16.)/w;
 rgb*=1.03-.46*dot(v-.5,v-.5);
 rgb=rgb*(1.+rgb*.16)/(1.+rgb*.74);
 rgb=pow(max(rgb,vec3(0.)),vec3(.45455));
 gl_FragColor=vec4(rgb+(noise-.5)*.017,1.);
 }`,
    }),
  )
  const aim = (at, yaw, pitch, dist, fov = 33, roll = 0, iris = 0.65) => {
    const p = new T.Vector3(...at)
    lens.position
      .set(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
      .multiplyScalar(dist)
      .add(p)
    lens.lookAt(p)
    lens.rotateZ(roll)
    lens.fov = fov
    lens.updateProjectionMatrix()
    vars.focus.value = dist
    vars.iris.value = iris
  }
  return {
    root,
    scene,
    lens,
    key,
    edge,
    spot,
    fill,
    vars,
    back,
    aim,
    renderer,
    render() {
      renderer.setRenderTarget(target)
      renderer.render(scene, lens)
      renderer.setRenderTarget(null)
      renderer.render(fx, flat)
    },
  }
}
