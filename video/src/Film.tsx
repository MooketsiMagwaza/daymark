import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {AbsoluteFill, Audio, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion'
import {captionAt, captionPlace, cardOf, clamp, colours, ease, inPicture, leftCard, leftTake, mix, momentOf, over, pointer, rightCard, T, type Takes, told} from './direction'
import {type Pictures, Stage} from './stage'

const load = async (path: string) => {
	const r = await fetch(staticFile(path))
	if (!r.ok) throw new Error(path + ' is missing. Run npm run capture first.')
	return createImageBitmap(await r.blob(), {imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none'})
}
const shot = (take: keyof Takes, moment: number) => load(`film/${take}-window/${String(Math.round(moment)).padStart(4, '0')}.jpg`)

async function pictures(f: number, takes: Takes): Promise<Pictures> {
	const take = leftTake(f), melting = f >= T.day && f < T.day + 16
	const [left, before, right] = await Promise.all([shot(take, momentOf(take, f, takes)), melting ? shot('idea', takes.idea.frames - 1) : undefined, f > 700 ? shot('page', momentOf('page', f, takes)) : undefined])
	return {left, before, right}
}

/** One line at a time, right above what it is about. It steps back as soon as something moves. */
const Words: React.FC<{f: number; takes: Takes}> = ({f, takes}) => {
	const c = captionAt(f)
	if (!c) return null
	const {x, bottom} = captionPlace(c, f, takes), k = over(f, c.from, c.from + 16), gone = over(f, c.to - 10, c.to)
	return <div style={{position: 'absolute', left: x, top: bottom, transform: `translate(-50%, -100%) translateY(${(1 - k) * 22}px)`, whiteSpace: 'nowrap', fontSize: 96, fontWeight: 600, letterSpacing: '-0.035em', lineHeight: 1, color: c.dark ? colours.INK : colours.WHITE, opacity: k * (1 - gone) * (1 - 0.6 * over(f, c.calm, c.calm + 20)), filter: k < 1 || gone ? `blur(${(1 - k) * 8 + gone * 6}px)` : undefined}}>{c.text}</div>
}

/** The app's own pointer. A picture of a page has none in it, so it is drawn here. */
const Drop: React.FC<{f: number; takes: Takes}> = ({f, takes}) => {
	const p = pointer(f, takes)
	if (!p) return null
	const size = p.size * (1 - 0.14 * p.pressed)
	return (
		<svg width={28} height={28} viewBox="0 0 28 28" style={{position: 'absolute', left: p.x - 4, top: p.y - 4, transformOrigin: '4px 4px', transform: `scale(${size})`, opacity: p.k, overflow: 'visible', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.35))'}}>
			<circle cx={12} cy={12} r={10 + 12 * (1 - p.pressed)} fill="none" stroke="#fff" strokeWidth={1.4} opacity={p.pressed * 0.8} />
			<path d="M4 4 17.280 6.680A9 9 0 1 1 6.680 17.280Z" fill={p.over || p.pressed ? '#6a4fc4' : '#17161b'} stroke="#fff" strokeWidth={2} strokeLinejoin="round" />
		</svg>
	)
}

const noise = (n: number) => (((Math.sin(n * 127.1) * 43758.5453) % 1) + 1) % 1
const LETTERS = ['#fddc7a', '#ffb7c6', '#a5efbd', '#a8e4fb', '#d3b4fb', '#fddc7a', '#ffb7c6']
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const blend = (a: string, b: string, k: number) => { const [x, y] = [rgb(a), rgb(b)]; return `rgb(${x.map((v, i) => mix(v, y[i], k)).join()})` }
type Tile = {x: number; y: number; u: number; colour: string}
/** The name, set in small cards. They gather into the first note, and come out of the last task. */
const Name: React.FC<{f: number; takes: Takes; w: number; h: number}> = ({f, takes, w, h}) => {
	const ref = useRef<HTMLCanvasElement>(null)
	const step = 12.4
	const tiles = useMemo(() => {
		const c = document.createElement('canvas'), rows = 36
		c.width = 160
		c.height = rows
		const x = c.getContext('2d', {willReadFrequently: true})!
		x.font = '700 27px Figtree'
		x.letterSpacing = '0.4px'
		const word = 'Daymark', wide = Math.ceil(x.measureText(word).width), out: Tile[] = []
		x.fillText(word, 0, 24)
		const ends = [...word].map((_, i) => x.measureText(word.slice(0, i + 1)).width)
		const alpha = x.getImageData(0, 0, 160, rows).data
		for (let i = 0; i < wide; i++) for (let j = 0; j < rows; j++)
			if (alpha[(j * 160 + i) * 4 + 3] > 110) out.push({x: w / 2 + (i - wide / 2 + 0.5) * step, y: h * 0.46 + (j - 16) * step, u: i / wide, colour: LETTERS[Math.max(0, ends.findIndex((e) => i < e - 0.2))]})
		return out
	}, [w, h])
	const early = f < T.note + 8, late = f >= T.scatter, flying = f >= T.drop && f <= T.told + 6
	useLayoutEffect(() => {
		const x = ref.current?.getContext('2d')
		if (!x) return
		x.clearRect(0, 0, w, h)
		const card = (cx: number, cy: number, a: number, b: number, r: number, turn: number, colour: string) => {
			x.save()
			x.translate(cx, cy)
			x.rotate(turn)
			x.fillStyle = colour
			x.beginPath()
			x.roundRect(-a / 2, -b / 2, a, b, r)
			x.fill()
			x.restore()
		}
		if (flying) {
			// From the card that was moved to the card that is told.
			const a = inPicture(f, takes, 'left', leftCard(f, takes)), b = inPicture(f, takes, 'right', rightCard(takes)), k = ease(told(f))
			for (let i = 0; i < 14; i++) {
				const t = clamp(k - i * 0.022), px = mix(a[0] + a[2] / 2, b[0] + b[2] / 2, t), py = mix(a[1] + a[3] / 2, b[1] + b[3] / 2, t) - Math.sin(t * Math.PI) * 60
				x.globalAlpha = (1 - i / 14) * (t > 0 && f <= T.told + 2 ? 1 : 0) * (i ? 0.5 : 1)
				card(px, py, 20 - i, 20 - i, 10 - i / 2, 0, colours.TASK)
			}
			x.globalAlpha = 1
		}
		if (!early && !late) return
		const box = early ? inPicture(T.note, takes, 'left', cardOf(takes.idea, 0)) : inPicture(T.scatter, takes, 'right', rightCard(takes))
		const total = tiles.length, cols = Math.round(Math.sqrt((total * box[2]) / box[3])), cw = box[2] / cols
		x.globalAlpha = early ? 1 - over(f, T.note, T.note + 8) : 1
		tiles.forEach((t, n) => {
			// Every column is filled from top to bottom, so together they are exactly the card.
			const col = Math.floor((n * cols) / total), first = Math.ceil((col * total) / cols), ch = box[3] / (Math.ceil(((col + 1) * total) / cols) - first)
			const gx = box[0] + (col + 0.5) * cw, gy = box[1] + (n - first + 0.5) * ch, r = noise(n + 5)
			if (early) {
				const born = clamp((f - 4 - t.u * 24 - r * 5) / 10), k = ease((f - T.gather - (1 - t.u) * 10 - r * 8) / 40), lift = Math.sin(k * Math.PI)
				if (born <= 0) return
				const size = step * 0.84 * born * (1 + 0.4 * Math.sin(born * Math.PI))
				card(mix(t.x, gx, k), mix(t.y, gy, k) - lift * (30 + noise(n + 11) * 110), mix(size, cw + 0.8, k), mix(size, ch + 0.8, k), mix(3, 0, k), lift * (r - 0.5) * 3, blend(t.colour, colours.NOTE, over(k, 0.35, 1)))
			} else {
				const k = ease((f - T.scatter - 6 - t.u * 18 - r * 14) / 56), lift = Math.sin(k * Math.PI)
				const size = step * 0.84
				card(mix(gx, t.x, k) + lift * (r - 0.5) * 120, mix(gy, t.y, k) - lift * (40 + noise(n + 11) * 130), mix(cw + 0.8, size, k), mix(ch + 0.8, size, k), mix(0, 3, k), lift * (r - 0.5) * 3, blend(colours.TASK, t.colour, over(k, 0.2, 0.9)))
			}
		})
		x.globalAlpha = 1
	}, [f, tiles, takes, w, h])
	const k = over(f, T.name, T.name + 22), small = over(f, T.name + 34, T.name + 56)
	return (
		<>
			<canvas ref={ref} width={w} height={h} style={{position: 'absolute'}} />
			{late && <div style={{position: 'absolute', top: h * 0.63, width: w, textAlign: 'center', color: colours.WHITE, fontSize: 48, fontWeight: 500, letterSpacing: '-0.015em', opacity: k, transform: `translateY(${(1 - k) * 14}px)`}}>One home for a small team’s ideas, pages, and days.</div>}
			{late && <div style={{position: 'absolute', top: h * 0.63 + 88, width: w, textAlign: 'center', color: colours.WHITE, fontSize: 24, opacity: small * 0.6}}>Filmed from the app itself, with sample data.</div>}
		</>
	)
}

export const Film: React.FC<{sound?: boolean}> = ({sound}) => {
	const f = useCurrentFrame(), {width, height} = useVideoConfig()
	const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null)
	const [takes, set] = useState<Takes | null>(null)
	const [starting] = useState(() => delayRender('Setting up the studio'))
	useEffect(() => {
		const go = async () => {
			document.fonts.add(await new FontFace('Figtree', `url(${staticFile('fonts/figtree.woff2')})`, {weight: '300 900'}).load())
			const [idea, day, page] = await Promise.all(['idea', 'day', 'page'].map((n) => fetch(staticFile(`film/${n}.json`)).then((r) => r.json())))
			stage.current = new Stage(canvas.current!, width, height, {idea, day, page})
			set({idea, day, page})
			continueRender(starting)
		}
		go().catch(cancelRender)
	}, [])
	useLayoutEffect(() => {
		if (!takes || !stage.current) return
		const wait = delayRender('Frame ' + f)
		let stale = false
		pictures(f, takes)
			.then((p) => {
				if (!stale) stage.current!.draw(f, p)
				for (const i of [p.left, p.before, p.right]) i?.close()
				continueRender(wait)
			})
			.catch(cancelRender)
		return () => {
			stale = true
		}
	}, [f, takes])
	return (
		<AbsoluteFill style={{background: colours.BLACK, fontFamily: 'Figtree'}}>
			<canvas ref={canvas} width={width} height={height} />
			{takes && <Words f={f} takes={takes} />}
			{takes && <Drop f={f} takes={takes} />}
			{takes && <Name f={f} takes={takes} w={width} h={height} />}
			{sound && <Audio src={staticFile('film/sound.wav')} />}
		</AbsoluteFill>
	)
}
