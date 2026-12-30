// Draws one frame of the film. It is given the frame number and the pictures for it, and keeps nothing from the frame before.
// The way it is lit and blurred comes from my own film of Tandem. What is new is the screen: it lights one card and quietens the rest.
import * as THREE from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {APP, camera, cardOf, DESKS, ghost, ground, lean, leftTake, lit, melt, room, shown, type Side, type Takes} from './direction'
import {laptop, studio} from './models'

export type Pictures = {left: ImageBitmap; before?: ImageBitmap; right?: ImageBitmap}

const picture = () => {
	const t = new THREE.Texture()
	t.colorSpace = THREE.SRGBColorSpace
	t.anisotropy = 16
	t.minFilter = THREE.LinearMipmapLinearFilter
	t.flipY = false
	return t
}
const triangle = new THREE.BufferGeometry()
triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
const vertexShader = 'varying vec2 at; void main(){ at=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }'

/** The app on a screen. The card keeps its own colours; everything else becomes one flat colour with a faint print of the app in it. */
const glass = () =>
	new THREE.ShaderMaterial({
		uniforms: {
			map: {value: null}, old: {value: null}, card: {value: new THREE.Vector4()}, was: {value: new THREE.Vector4()}, row: {value: new THREE.Vector4()},
			round: {value: 0}, turn: {value: 0}, rowK: {value: 0}, melt: {value: 1}, scale: {value: 1}, seen: {value: 0}, pulse: {value: 0},
			dark: {value: 0}, before: {value: new THREE.Vector3()}, now: {value: new THREE.Vector3()}, from: {value: new THREE.Vector2()}, fill: {value: 1}, ghost: {value: 0}, room: {value: 0},
		},
		vertexShader: 'varying vec2 at; void main(){ at=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
		fragmentShader: `uniform sampler2D map,old; uniform vec4 card,was,row; uniform vec3 before,now; uniform vec2 from; varying vec2 at;
			uniform float round,turn,rowK,melt,scale,seen,pulse,fill,ghost,room,dark;
			const vec2 app=vec2(${APP.w}.,${APP.h}.);
			// How far a point is outside a rounded box, in the app's own pixels.
			float outside(vec2 p,vec4 b,float r,float a){
				vec2 d=p-b.xy-b.zw*.5; d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;
				vec2 q=abs(d)-b.zw*.5+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
			}
			vec4 see(sampler2D s,vec2 p){ return texture2D(s,vec2(p.x/app.x,1.-p.y/app.y)); }
			vec3 one(sampler2D s,vec2 p,vec4 b,float r,float a,float e,float night,vec3 flat_){
				vec3 c=see(s,p).rgb;
				// A dark app is printed the other way round: its ground is the flat colour, and what is on it is a shade of that.
				float lum=dot(c,vec3(.2126,.7152,.0722)); lum=mix(lum,1.-mix(.6,1.25,room)*smoothstep(mix(.02,.004,room),mix(.5,.3,room),lum),night);
				vec3 v=flat_*mix(1.,.45+.55*lum,ghost)+c*room*.035;
				float d=outside(p,b,r,a);
				// The card lies a little above everything, so it throws a soft shadow.
				float far=max(outside(p-vec2(0.,5.),b,r+4.,a),0.);
				v*=1.-seen*(1.-room*.5)*(.34*exp(-far*far*.004)+.12*exp(-far*.05));
				v+=vec3(.55,.35,1.)*pulse*exp(-max(d,0.)*.055);
				v=mix(v,c*(1.+pulse*.25),smoothstep(e,-e,d)*seen);
				return mix(v,c,smoothstep(e,-e,outside(p,row,8.,0.))*rowK);
			}
			void main(){
				vec2 p=vec2(at.x,1.-at.y)*app;
				float e=max(fwidth(p.x),.001)*.7;
				float far=length(max(from,app-from))*1.03;
				vec3 flat_=mix(now,before,smoothstep(-e,e,length(p-from)-fill*far)*step(fill,.9999));
				vec3 v=one(map,p,card,round,turn,e,dark,flat_);
				if(melt<1.){ vec2 q=was.xy+was.zw*.5+(p-card.xy-card.zw*.5)*scale; v=mix(one(old,q,was,13.,0.,e*scale,0.,flat_),v,melt); }
				gl_FragColor=vec4(v,1.);
			}`,
	})

/** Black glass that both stand on. It shows them upside down, softer the further down, and then nothing. */
const floor = () => {
	const mirror = new Reflector(new THREE.PlaneGeometry(400, 400), {
		textureWidth: 1920,
		textureHeight: 1080,
		clipBias: 0.001,
		shader: {
			name: 'floor',
			uniforms: {color: {value: null}, tDiffuse: {value: null}, textureMatrix: {value: null}, level: {value: 0}},
			vertexShader: 'uniform mat4 textureMatrix; varying vec4 there; void main(){ there=textureMatrix*vec4(position,1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
			fragmentShader: `uniform sampler2D tDiffuse; uniform float level; varying vec4 there;
				void main(){
					vec2 uv=there.xy/there.w;
					vec3 c=vec3(0.);
					for(int i=0;i<24;i++){ float k=(float(i)+.5)/24.,a=float(i)*2.4; c+=min(texture2D(tDiffuse,uv+vec2(cos(a)*.5,sin(a))*sqrt(k)*.012).rgb,vec3(1.)); }
					gl_FragColor=vec4(c/24.*.3*level,0.);
				}`,
		},
	})
	mirror.rotation.x = -Math.PI / 2
	mirror.position.y = -1
	const m = mirror.material as THREE.ShaderMaterial
	m.transparent = true
	m.blending = THREE.CustomBlending
	m.blendSrc = THREE.OneFactor
	m.blendDst = THREE.OneFactor
	return mirror
}

export class Stage {
	private scene = new THREE.Scene()
	private lens = new THREE.PerspectiveCamera(30, 16 / 9, 0.3, 400)
	private renderer: THREE.WebGLRenderer
	private screens = {left: glass(), right: glass()}
	private desks = {left: laptop(this.screens.left), right: laptop(this.screens.right)}
	private floor = floor()
	private maps = {left: picture(), before: picture(), right: picture()}
	private raw: THREE.WebGLRenderTarget
	private sum: THREE.WebGLRenderTarget
	private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
	private adder: THREE.ShaderMaterial
	private finish: THREE.ShaderMaterial
	private quad = new THREE.Mesh(triangle)
	private sheetScene = new THREE.Scene()

	constructor(canvas: HTMLCanvasElement, private width: number, private height: number, private takes: Takes) {
		this.renderer = new THREE.WebGLRenderer({canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'})
		this.renderer.setSize(width, height, false)
		this.renderer.setClearColor(0, 0)
		this.renderer.autoClear = false
		this.scene.environment = studio(this.renderer)
		for (const side of ['left', 'right'] as Side[]) {
			const {group, lid} = this.desks[side]
			group.position.x = DESKS[side].x
			group.rotation.y = DESKS[side].yaw
			lid.rotation.x = lean
			this.scene.add(group)
		}
		this.scene.add(this.floor)
		this.lens.aspect = width / height
		this.quad.frustumCulled = false
		const full = {type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter}
		this.raw = new THREE.WebGLRenderTarget(width, height, full)
		this.sum = new THREE.WebGLRenderTarget(width, height, {...full, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter})
		this.adder = new THREE.ShaderMaterial({
			uniforms: {map: {value: this.raw.texture}, part: {value: 1}},
			vertexShader,
			fragmentShader: 'uniform sampler2D map; uniform float part; varying vec2 at; void main(){ gl_FragColor=vec4(min(texture2D(map,at).rgb,vec3(1.5)),1.)*part; }',
			blending: THREE.CustomBlending,
			blendSrc: THREE.OneFactor,
			blendDst: THREE.OneFactor,
			depthTest: false,
			depthWrite: false,
		})
		this.finish = new THREE.ShaderMaterial({
			uniforms: {map: {value: this.sum.texture}, dark: {value: 0}, aspect: {value: width / height}, seed: {value: 0}},
			vertexShader,
			// In the dark room the screens glow a little. A little noise keeps soft edges free of bands.
			fragmentShader: `uniform sampler2D map; uniform float dark,aspect,seed; varying vec2 at;
				float noise(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453); }
				vec3 soft(float level,float wide){
					vec3 s=vec3(0.);
					for(int i=0;i<8;i++){ float a=float(i)*.7854+.3; s+=max(textureLod(map,at+vec2(cos(a)/aspect,sin(a))*wide,level).rgb-.32,0.); }
					return s/8.;
				}
				void main(){
					vec3 v=texture2D(map,at).rgb;
					v+=(soft(3.,.012)*.1+soft(5.,.045)*.06)*dark;
					v=mix(v,1.-exp(-v*1.9),smoothstep(.98,1.6,max(v.r,max(v.g,v.b))));
					v=mix(v*12.92,1.055*pow(max(v,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,v));
					gl_FragColor=vec4(v+(noise(at*917.)+noise(at*531.+3.)-1.)/255.,1.);
				}`,
			depthTest: false,
			depthWrite: false,
		})
		this.sheetScene.add(this.quad)
	}
	private load(map: THREE.Texture, image?: ImageBitmap) {
		if (!image) return
		map.image = image
		map.needsUpdate = true
	}
	/** What is on each screen in this frame. */
	private light(f: number) {
		const t = this.takes
		for (const side of ['left', 'right'] as Side[]) {
			const u = this.screens[side].uniforms, l = lit(side, f, t), g = ground(side, f, t)
			u.map.value = this.maps[side]
			u.old.value = this.maps.before
			u.card.value.set(...l.card)
			u.round.value = l.round
			u.turn.value = l.turn
			u.rowK.value = l.rowK
			if (l.row) u.row.value.set(...l.row)
			u.seen.value = shown(side, f)
			u.pulse.value = l.pulse
			u.melt.value = side === 'left' ? melt(f) : 1
			if (leftTake(f) === 'day') {
				const was = cardOf(t.idea, t.idea.frames - 1)
				u.was.value.set(...was)
				u.scale.value = was[2] / cardOf(t.day, 0)[2]
			}
			u.before.value.set(...g.before)
			u.now.value.set(...g.now)
			u.from.value.set(...g.from)
			u.fill.value = g.k
			u.ghost.value = ghost(side, f)
			u.dark.value = side === 'right' || leftTake(f) === 'day' ? 1 : 0 // the canvas is white paper
			u.room.value = room(f)
		}
	}
	private pose(f: number) {
		const {eye, to, up} = camera(f, this.takes)
		this.lens.position.set(...eye)
		this.lens.up.set(...up)
		this.lens.lookAt(...to)
		this.lens.updateMatrixWorld()
	}
	private corner(x: number) {
		const v = new THREE.Vector3(x, 10, 0).project(this.lens)
		return [v.x * this.width, v.y * this.height]
	}
	draw(f: number, pictures: Pictures) {
		this.load(this.maps.left, pictures.left)
		this.load(this.maps.before, pictures.before)
		this.load(this.maps.right, pictures.right)
		this.light(f)
		const dark = room(f)
		this.scene.environmentIntensity = dark * 0.85
		this.scene.environmentRotation.y = 0.4 + f * 0.0035
		this.floor.visible = dark > 0
		;(this.floor.material as THREE.ShaderMaterial).uniforms.level.value = dark
		this.desks.right.group.visible = f > 700
		// Blur the way a shutter does: several moments of the same frame, added together. More of them the faster it goes.
		this.pose(f - 0.25)
		const a = [-20, 20].map((x) => this.corner(x))
		this.pose(f + 0.25)
		const far = Math.max(...[-20, 20].map((x, i) => { const b = this.corner(x); return Math.hypot(b[0] - a[i][0], b[1] - a[i][1]) / 2 }))
		const times = far < 0.01 ? 12 : Math.min(32, Math.max(16, Math.ceil(far / 2.5)))
		this.renderer.setRenderTarget(this.sum)
		this.renderer.clear()
		for (let i = 0; i < times; i++) {
			this.pose(f + ((i + 0.5) / times - 0.5) * 0.5)
			// Each moment also looks from a fraction of a pixel further on. Without that a thin lit edge turns into dashes.
			this.lens.setViewOffset(this.width, this.height, ((i * 0.7549) % 1) - 0.5, ((i * 0.5698) % 1) - 0.5, this.width, this.height)
			this.renderer.setRenderTarget(this.raw)
			this.renderer.clear()
			this.renderer.render(this.scene, this.lens)
			this.adder.uniforms.part.value = 1 / times
			this.quad.material = this.adder
			this.renderer.setRenderTarget(this.sum)
			this.renderer.render(this.sheetScene, this.flat)
		}
		this.lens.clearViewOffset()
		this.finish.uniforms.dark.value = dark
		this.finish.uniforms.seed.value = (f % 97) * 0.13
		this.quad.material = this.finish
		this.renderer.setRenderTarget(null)
		this.renderer.render(this.sheetScene, this.flat)
		this.renderer.getContext().finish()
	}
}
