// Where everything is at every frame. Pure numbers, so a frame always looks the same, and a test can ask where the eye has to be.
//
// One card carries the whole film. Someone who saw an earlier film of mine said: "I'm not sure what I'm supposed to be looking at."
// So: one thing is lit, the words stand right above it, they come before anything moves, and a scene begins where the last one ended.

export const FPS = 60
export const [W, H] = [1920, 1080]
export const LENGTH = 1530
/** The app's window, as it was filmed. Positions on it are in its own pixels. */
export const APP = {w: 1280, h: 800}
/** The part of the lid that is a screen, and the lid, in centimetres. */
export const SCREEN = {w: 30.4, h: 19}
export const LID = {w: 31.2, h: 20.2, r: 1.05, d: 0.4, y: 10.1, screen: 10.24}
const CM = SCREEN.w / APP.w
const LEAN = -0.1

export type Rect = [number, number, number, number]
export type Take = {frames: number; marks: Record<string, number>; card: (Rect | null)[]; pointer: ([number, number, number] | null)[]; row?: Rect; tick?: [number, number]}
export type Takes = {idea: Take; day: Take; page: Take}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** Starts and stops with no jolt: speed and its change are both zero at the ends. */
export const ease = (x: number) => ((x = clamp(x)), x * x * x * (x * (x * 6 - 15) + 10))
export const over = (f: number, from: number, to: number) => ease((f - from) / (to - from))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
const mixRect = (a: Rect, b: Rect, k: number) => a.map((v, i) => mix(v, b[i], k)) as Rect

/* ---------- When. The film runs at 120 beats a minute, a beat is 30 frames, and what matters happens on one. ---------- */

export const T = {gather: 90, note: 150, type: 240, become: 510, day: 600, lift: 690, drop: 870, told: 896, jun: 990, tick: 1080, scatter: 1200, name: 1290}

type Cut = [at: number, moment: number, speed: number]
/** Which moment of a take is on a screen. From each frame on it runs from the moment beside it, at the speed that follows. */
const cuts: Record<keyof Takes, Cut[]> = {
	idea: [[0, 0, 0], [T.type, 30, 1], [380, 170, 0], [412, 185, 1]],
	day: [[0, 0, 0], [648, 20, 1], [770, 142, 0.7], [T.drop, 212, 1]],
	page: [[0, 200, 0], [T.told, 212, 1], [962, 278, 0], [1030, 282, 1]],
}
export const momentOf = (take: keyof Takes, f: number, takes: Takes) => {
	const [at, from, speed] = cuts[take].findLast((c) => f >= c[0] - 0.5)!
	return clamp(from + (f - at) * speed, 0, takes[take].frames - 1)
}
/** What the left laptop shows. The right one always shows the teammate's page. */
export const leftTake = (f: number): 'idea' | 'day' => (f < T.day ? 'idea' : 'day')

/* ---------- The card ---------- */

// The first moments have no words on the note yet, so it is found by where it will be.
export const cardOf = (take: Take, moment: number): Rect => take.card[Math.round(moment)] ?? take.card.find(Boolean)!
/** The same, without the small jumps of a hand. */
const calmly = (take: Take, moment: number): [number, number] => {
	let x = 0, y = 0
	for (let i = -14; i <= 14; i++) {
		const [l, t, w, h] = cardOf(take, clamp(Math.round(moment) + i, 0, take.frames - 1))
		x += (l + w / 2) / 29
		y += (t + h / 2) / 29
	}
	return [x, y]
}
export const leftCard = (f: number, takes: Takes): Rect => {
	const take = leftTake(f)
	return cardOf(takes[take], momentOf(take, f, takes))
}
export const rightCard = (takes: Takes): Rect => takes.page.card.find(Boolean)!

/** How far a carried card leans in the app. */
const LEANS = (2 * Math.PI) / 180
/** How bright the card itself is. Only one card is bright at any moment: when the other laptop is told, the first one steps back. */
export const shown = (side: 'left' | 'right', f: number) => (side === 'left' ? over(f, T.note - 6, T.note + 4) * (1 - 0.75 * over(f, T.told - 6, T.told + 10)) : (0.25 + 0.75 * over(f, T.told - 2, T.told + 8)) * (f < T.scatter ? 1 : 0))

/** What is lit on a screen: the card, the one line of the menu that is needed, and how round they are. */
export function lit(side: 'left' | 'right', f: number, takes: Takes) {
	if (side === 'right') return {card: rightCard(takes), round: 14, turn: 0, row: null as Rect | null, rowK: 0, pulse: f < T.told ? 0 : 0.5 * Math.exp(-(f - T.told) / 14)}
	let card = leftCard(f, takes), turn = 0
	const day = momentOf('day', f, takes)
	// A carried card leans, so the box around it is a little larger than it is.
	if (f >= T.day && day > takes.day.marks.lift && day < takes.day.marks.drop && card[3] < 90) {
		turn = LEANS
		const c = Math.cos(turn), s = Math.abs(Math.sin(turn)), n = c * c - s * s, w = (card[2] * c - card[3] * s) / n, h = (card[3] * c - card[2] * s) / n
		card = [card[0] + (card[2] - w) / 2, card[1] + (card[3] - h) / 2, w, h]
	}
	const {marks, row} = takes.idea
	const moment = momentOf('idea', f, takes)
	const on = f < T.day ? over(moment, marks.menu + 3, marks.menu + 12) * (moment < marks.become ? 1 : 0) : 0
	return {card, round: f < T.become ? 3 : f < T.day ? 13 : 16, turn, row: row ?? null, rowK: on, pulse: 0}
}

/* ---------- Where things stand ---------- */

export type V3 = [number, number, number]
export const DESKS = {left: {x: -16.6, yaw: 0.2}, right: {x: 16.6, yaw: -0.2}}
export type Side = keyof typeof DESKS
const spin = ([x, y, z]: V3, side: Side): V3 => {
	const y1 = y * Math.cos(LEAN) - z * Math.sin(LEAN), z1 = y * Math.sin(LEAN) + z * Math.cos(LEAN)
	const {yaw} = DESKS[side]
	return [x * Math.cos(yaw) + z1 * Math.sin(yaw), y1, -x * Math.sin(yaw) + z1 * Math.cos(yaw)]
}
/** A point of the app's window, in the room. */
export const inRoom = (side: Side, x: number, y: number, off = 0): V3 => {
	const p = spin([(x / APP.w - 0.5) * SCREEN.w, LID.screen + (0.5 - y / APP.h) * SCREEN.h, 0.02 + off], side)
	return [p[0] + DESKS[side].x, p[1], p[2]]
}
export const lean = LEAN

const VIEW = 30
const reach = 1 / Math.tan((VIEW * Math.PI) / 360)
export type Pose = {eye: V3; to: V3; up: V3}
/** Straight in front of a point on a screen, with one of its pixels [zoom] pixels wide. The point is a little under the middle, to leave the words their room. */
const near = (side: Side, x: number, y: number, zoom: number, down = 90): Pose => {
	const far = (H / zoom / 2) * CM * reach
	return {eye: inRoom(side, x, y - down / zoom, far), to: inRoom(side, x, y - down / zoom), up: spin([0, 1, 0], side)}
}
const wide: Pose = {eye: [0, 14.6, 86], to: [0, 9.4, 0], up: [0, 1, 0]}
const v3 = (a: V3, b: V3, k: number) => a.map((v, i) => mix(v, b[i], k)) as V3
const between = (a: Pose, b: Pose, k: number): Pose => ({eye: v3(a.eye, b.eye, k), to: v3(a.to, b.to, k), up: v3(a.up, b.up, k)})
/** On the note, on the menu's line, on the card while it is carried, on both, and on the teammate's page. */
export const ZOOM = {note: 2.5, task: 2.5, page: 2.46}
export function camera(f: number, takes: Takes): Pose {
	if (f < T.day) {
		const [x, y, w, h] = cardOf(takes.idea, 0), after = cardOf(takes.idea, takes.idea.frames - 1)
		const menu = over(f, 440, 474) * (1 - over(f, T.become - 4, T.become + 26)), k = over(f, T.become - 4, T.become + 26)
		return near('left', mix(x + w / 2, after[0] + after[2] / 2, k) + 50 * menu, mix(y + h / 2, after[1] + after[3] / 2, k) + 78 * menu, ZOOM.note - 0.35 * menu)
	}
	// The task fills as much of the picture as it did on the canvas, so the cut cannot be felt.
	const same = (cardOf(takes.idea, takes.idea.frames - 1)[2] * ZOOM.task) / cardOf(takes.day, 0)[2]
	const [x, y] = calmly(takes.day, momentOf('day', f, takes))
	const close = near('left', x, y, same)
	const row = rightCard(takes)
	const page = near('right', row[0] + row[2] / 2, row[1] + row[3] / 2, ZOOM.page)
	return between(between(close, wide, over(f, 726, 806)), page, over(f, 912, 984))
}

/** Where a point of a window lands in the picture. */
export function project(f: number, takes: Takes, side: Side, x: number, y: number): [number, number] {
	const {eye, to, up} = camera(f, takes), p = inRoom(side, x, y)
	const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
	const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
	const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
	const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l] }
	const ahead = unit(sub(to, eye)), right = unit(cross(ahead, up)), above = cross(right, ahead), d = sub(p, eye), z = dot(d, ahead)
	return [W / 2 + (dot(d, right) / z) * reach * (H / 2), H / 2 - (dot(d, above) / z) * reach * (H / 2)]
}
export const inPicture = (f: number, takes: Takes, side: Side, [x, y, w, h]: Rect): Rect => {
	const [l, t] = project(f, takes, side, x, y), [r, b] = project(f, takes, side, x + w, y + h)
	return [l, t, r - l, b - t]
}

/* ---------- Colour ---------- */

type Colour = [number, number, number]
const light = (hex: string) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }) as Colour
export const colours = {BLACK: '#000000', VIOLET: '#a259ff', COBALT: '#0d99ff', MINT: '#0acf83', INK: '#1e1e1e', WHITE: '#ffffff', NOTE: '#fdeab0', TASK: '#b47aff'}
/** The ground is one colour, and the next one spreads over it from where something just happened. */
type Ground = {at: number; take: number; colour: keyof typeof colours; from: (takes: Takes) => [number, number]}
const middle = ([x, y, w, h]: Rect): [number, number] => [x + w / 2, y + h / 2]
const grounds: Record<Side, Ground[]> = {
	left: [
		{at: -1, take: 1, colour: 'BLACK', from: () => [0, 0]},
		{at: T.note - 14, take: 40, colour: 'VIOLET', from: (t) => middle(cardOf(t.idea, 0))},
		{at: T.become, take: 34, colour: 'COBALT', from: (t) => middle(cardOf(t.idea, t.idea.frames - 1))},
	],
	right: [
		{at: -1, take: 1, colour: 'COBALT', from: () => [0, 0]},
		{at: T.tick, take: 36, colour: 'MINT', from: (t) => t.page.tick!},
		{at: T.scatter - 4, take: 40, colour: 'BLACK', from: (t) => middle(rightCard(t))},
	],
}
export function ground(side: Side, f: number, takes: Takes) {
	const i = grounds[side].findLastIndex((g) => f >= g.at), now = grounds[side][i]
	return {before: light(colours[grounds[side][Math.max(0, i - 1)].colour]), now: light(colours[now.colour]), from: now.from(takes), k: ease((f - now.at) / now.take)}
}
/** How much of the rest of the app can be made out behind the card. */
export const ghost = (side: Side, f: number) =>
	side === 'right' ? 0.75 * (1 - over(f, T.tick, T.tick + 30)) : Math.max(0.6 * over(f, 180, 240) * (1 - over(f, 562, 590)), 0.75 * over(f, T.day + 6, T.day + 50))
/** The room is dark. Its lamps are only on while both laptops can be seen. */
export const room = (f: number) => over(f, 726, 800) * (1 - over(f, 930, 984))
/** The card on screen before the cut melts into the one after it. */
export const melt = (f: number) => (f < T.day ? 1 : over(f, T.day, T.day + 16))

/* ---------- Words ---------- */

/** [calm] is when something begins to move. From then on the words step back, so that only one thing asks to be looked at. */
export type Caption = {from: number; calm: number; to: number; text: string; dark?: boolean; side: Side | 'both'}
export const captions: Caption[] = [
	{from: 174, calm: T.type, to: 336, text: 'Start with an idea.', side: 'left'},
	{from: 344, calm: 412, to: 440, text: 'Make it a task.', side: 'left'},
	{from: 612, calm: 672, to: 708, text: 'Give it a day.', side: 'left'},
	{from: 800, calm: T.drop - 8, to: T.drop + 14, text: 'Everyone sees it.', side: 'both'},
	{from: 984, calm: 1034, to: T.tick - 2, text: 'Jun finishes it.', side: 'right'},
	{from: T.tick + 24, calm: 9999, to: T.scatter - 6, text: 'Done, for everyone.', dark: true, side: 'right'},
]
export const captionAt = (f: number) => captions.find((c) => f >= c.from && f <= c.to)
/** Where the words stand: in the middle, right above what they are about. */
export function captionPlace(c: Caption, f: number, takes: Takes): {x: number; bottom: number} {
	if (c.side === 'both') return {x: W / 2, bottom: Math.min(inPicture(f, takes, 'left', [0, 0, APP.w, APP.h])[1], inPicture(f, takes, 'right', [0, 0, APP.w, APP.h])[1]) - 44}
	const settled = c.side === 'left' && f < T.day ? inPicture(clamp(f, c.from, 440), takes, 'left', leftCard(clamp(f, c.from, 440), takes)) : inPicture(f, takes, c.side, c.side === 'left' ? leftCard(f, takes) : rightCard(takes))
	const x = c.side === 'right' ? W / 2 : settled[0] + settled[2] / 2
	return {x, bottom: settled[1] - 54}
}

/* ---------- The pointer ---------- */

export type Pointer = {x: number; y: number; size: number; over: number; pressed: number; k: number}
export function pointer(f: number, takes: Takes): Pointer | null {
	const side: Side = f >= 930 ? 'right' : 'left', name = side === 'right' ? 'page' : leftTake(f), take = takes[name], moment = momentOf(name, f, takes)
	const a = take.pointer[Math.floor(moment)], b = take.pointer[Math.min(take.frames - 1, Math.ceil(moment))]
	if (!a) return null
	const part = moment % 1, x = mix(a[0], b?.[0] ?? a[0], part), y = mix(a[1], b?.[1] ?? a[1], part)
	const at = project(f, takes, side, x, y), beside = project(f, takes, side, x + 10, y)
	const start = {idea: take.marks.reach, day: 20, page: take.marks.reach}[name]
	if (moment < start) return null
	// It comes in with its first steps and goes with its last.
	const last = take.pointer.findLastIndex((p, i) => p && i >= start), k = clamp((moment - start) / 12) * clamp((last - moment) / 12)
	const clicks = {idea: [take.marks.menu, take.marks.become], day: [], page: [take.marks.tick]}[name]
	const held = name === 'day' && moment >= take.marks.lift && moment < take.marks.drop ? 1 : 0
	const pressed = Math.max(held, ...clicks.map((c) => clamp(1 - Math.abs(moment - c) / 6)), 0)
	return {x: at[0], y: at[1], size: clamp((beside[0] - at[0]) / 10, 1.9, 2.6), over: a[2], pressed, k}
}
/** Between the two laptops a drop runs from the card that was moved to the card that is told. */
export const told = (f: number) => clamp((f - T.drop) / (T.told - T.drop))
