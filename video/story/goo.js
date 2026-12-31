// Shapes that melt into each other. Every body is a rounded box given as a distance, and nearby ones are joined smoothly.
// With `melt` at nothing a body is exactly the app's own card, so one can take over from the other unseen.
const MAX = 20;
export function goo(canvas) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
  gl.getExtension('OES_standard_derivatives');
  const build = (type, text) => { const it = gl.createShader(type); gl.shaderSource(it, text); gl.compileShader(it); if (!gl.getShaderParameter(it, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(it)); return it; };
  const program = gl.createProgram();
  gl.attachShader(program, build(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }'));
  gl.attachShader(program, build(gl.FRAGMENT_SHADER, `#extension GL_OES_standard_derivatives : enable
    precision highp float;
    uniform mat3 back; uniform vec2 lean; uniform float unit;
    uniform vec4 box[${MAX}]; uniform vec4 more[${MAX}]; uniform vec3 paint[${MAX}]; uniform float melt; uniform float shade; uniform float tall;
    float one(vec2 p, vec4 b, vec4 m) { p -= b.xy; float c = cos(m.y), s = sin(m.y); p = vec2(c * p.x + s * p.y, c * p.y - s * p.x); vec2 q = abs(p) - b.zw + m.x; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - m.x; }
    vec4 all(vec2 p) {
      vec4 got = vec4(0., 0., 0., 1e5);
      for (int i = 0; i < ${MAX}; i++) { if (more[i].z < .5) continue; float d = one(p, box[i], more[i]); float h = clamp(.5 + .5 * (got.w - d) / max(melt, .01), 0., 1.); got = vec4(mix(got.rgb, paint[i], h), mix(got.w, d, h) - melt * h * (1. - h)); }
      return got;
    }
    void main() {
      // From the picture back to the sheet the bodies lie on, so that they are seen from wherever the camera is.
      vec3 seen = back * vec3(gl_FragCoord.x, tall - gl_FragCoord.y, 1.); vec2 p = seen.xy / seen.z;
      vec4 it = all(p); float soft = max(length(vec2(dFdx(it.w), dFdy(it.w))), .0001);
      float body = clamp(.5 - it.w / soft, 0., 1.);
      vec3 paint = it.rgb; float cover = body;
      // Its edge: the same outline, a little further down each time.
      for (int i = 1; i <= 6; i++) { vec4 low = all(p + lean * float(i) / 6.); float more = clamp(.5 - low.w / soft, 0., 1.) * (1. - cover); paint = mix(low.rgb * .74, paint, cover / max(cover + more, .001)); cover += more; }
      float under = all(p + lean - vec2(0., 11.) * unit).w / unit; float dark = shade * .3 * pow(1. - smoothstep(-13., 26., under), 2.);
      gl_FragColor = vec4(paint * cover, cover + dark * (1. - cover));
        }`));
  gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const at = name => gl.getUniformLocation(program, name);
  const spots = { box: at('box'), more: at('more'), paint: at('paint'), melt: at('melt'), shade: at('shade'), tall: at('tall'), back: at('back'), lean: at('lean'), unit: at('unit') };
  /** bodies: { x, y, w, h, r, turn, paint: [r, g, b] }, in the sheet's own measure, x and y in the middle.
   *  `back` turns a place on the picture into one on the sheet; `lean` is how far the foot of a body is from its top, seen from here. */
  return (bodies, melt, { back, lean, unit = 1, shade = 1 }) => {
    canvas.style.display = bodies.length ? '' : 'none';
    if (!bodies.length) return;
    const box = new Float32Array(MAX * 4), more = new Float32Array(MAX * 4), paint = new Float32Array(MAX * 3);
    bodies.slice(0, MAX).forEach((b, i) => { box.set([b.x, b.y, b.w / 2, b.h / 2], i * 4); more.set([Math.min(b.r, b.w / 2, b.h / 2), b.turn || 0, 1, 0], i * 4); paint.set(b.paint.map(v => v / 255), i * 3); });
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform4fv(spots.box, box); gl.uniform4fv(spots.more, more); gl.uniform3fv(spots.paint, paint);
    gl.uniformMatrix3fv(spots.back, false, back); gl.uniform2fv(spots.lean, lean); gl.uniform1f(spots.unit, unit); gl.uniform1f(spots.melt, melt); gl.uniform1f(spots.shade, shade); gl.uniform1f(spots.tall, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  };
}
