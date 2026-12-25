// Destinations: the flat, hand-drawn thing a goal's cargo is headed for, drawn around
// the goal's spot. Decoration only. Nothing here touches the goal rectangle, the
// platforms or the physics; the sim never reads `place`.
//
// Every drawing works in the spot's own frame: the origin is the centre of the goal
// rectangle, hw and hh are its half sizes, `ground` is how far below that centre the
// destination stands (a real platform top or the floor), and `top` is where the stage
// ends above. Only plain Canvas2D calls are used so scripts/destinations.mts can render
// the same code without a browser.

import type { Place } from '../types'
export type { Place }

export const PLACES: readonly Place[] = ['thali', 'stall', 'hand', 'doorway', 'bell', 'window', 'tempo',
  'switch', 'stumps', 'hoop', 'cat', 'bed']
export type Side = 'left' | 'right' | 'top' | 'bottom'
export interface Spot {
  hw: number; hh: number
  // Surface the destination stands on, measured down from the spot's centre.
  ground: number
  // The stage's top edge, measured from the spot's centre (always negative or zero).
  top: number
  side: Side
  // The cargo's height, so a doorway is tall enough to pass it.
  cargo: number
  // Whether the level named the ground, rather than it defaulting to the spot's bottom.
  grounded: boolean
  // Moves the drawing right (or left, if negative) to clear a platform. Px.
  shift: number
}
export interface Bounds { l: number; t: number; r: number; b: number }

// Where the green spot is relative to the drawing.
export const placeWords: Record<Place, { at: string, noun: string }> = {
  thali: { at: 'above', noun: 'the thali' },
  stall: { at: 'at', noun: 'the stall' },
  hand: { at: 'by', noun: 'the waiting hand' },
  doorway: { at: 'by', noun: 'the door' },
  bell: { at: 'on', noun: 'the bell' },
  window: { at: 'at', noun: 'the window' },
  tempo: { at: 'on', noun: 'the tempo' },
  switch: { at: 'on', noun: 'the switch' },
  stumps: { at: 'by', noun: 'the stumps' },
  hoop: { at: 'inside', noun: 'the marigold hoop' },
  cat: { at: 'above', noun: 'the cat' },
  bed: { at: 'above', noun: 'the bed' }
}

const ink = '#402319', cream = '#fff3cf', gold = '#ffbd25', marigold = '#f88612'
const red = '#de3d1f', leaf = '#3f8a4f', wood = '#b5713b', darkWood = '#7c4428'
const steel = '#d5dee0', steelDark = '#97a9ae', skin = '#c98a5e', brass = '#e6a92b'

type C = CanvasRenderingContext2D
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const n = (v: number) => Number(v.toFixed(2))
function shape(c: C, d: string, fill: string, stroke = ink, width = 3) {
  const p = new Path2D(d)
  if (fill) { c.fillStyle = fill; c.fill(p) }
  if (stroke && width) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p) }
}
function oval(c: C, x: number, y: number, rx: number, ry: number, fill: string, stroke = ink, width = 3) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  if (fill) { c.fillStyle = fill; c.fill() }
  if (stroke && width) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke() }
}
const box = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)} H${n(x + w)} V${n(y + h)} H${n(x)}Z`

// Marigolds strung along a curve from (x0,y0) to (x1,y1) sagging by `sag`.
function garland(c: C, x0: number, y0: number, x1: number, y1: number, sag: number, size = 5) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag * 2
  shape(c, `M${n(x0)} ${n(y0)} Q${n(mx)} ${n(my)} ${n(x1)} ${n(y1)}`, '', '#7a4a1e', 1.5)
  const count = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / (size * 2.3)))
  for (let i = 0; i <= count; i++) {
    const t = i / count, u = 1 - t
    const x = u * u * x0 + 2 * u * t * mx + t * t * x1, y = u * u * y0 + 2 * u * t * my + t * t * y1
    oval(c, x, y, size, size, i % 2 ? gold : marigold, ink, 1.6)
  }
}

// --- the drawings ---------------------------------------------------------

// A steel thali on the ledge, with three ladoos already waiting on it.
// On the narrow roof lip, use a small plate so its centre stays in the spot.
const thaliRadius = (s: Spot) => s.shift ? 30 : clamp(s.hw * .75, 46, 78)
function thali(c: C, s: Spot) {
  const g = s.ground, rx = thaliRadius(s)
  oval(c, 0, g - 7, rx, 7, steelDark, ink, 3)
  oval(c, 0, g - 9, rx - 4, 5, steel, '', 0)
  oval(c, 0, g - 9, rx * .66, 3.2, '#bfcacd', '', 0)
  shape(c, `M${n(-rx * .5)} ${n(g - 12)} Q${n(-rx * .2)} ${n(g - 15)} ${n(rx * .1)} ${n(g - 13)}`, '', '#ffffff', 2)
  const x = Math.min(rx * .55, rx - 18)
  for (const [dx, dy] of [[-8, 0], [8, 0], [0, -12]]) {
    oval(c, x + dx, g - 16 + dy, 7.5, 7.5, '#f6a623', ink, 2)
    oval(c, x + dx - 2, g - 18 + dy, 2, 2, '#ffd56b', '', 0)
  }
}
function thaliBounds(s: Spot): Bounds {
  const rx = thaliRadius(s)
  return { l: -rx - 3, t: s.ground - 38, r: rx + 3, b: s.ground }
}

// A street stall's striped awning and painted sign, open over the spot.
export function stallSize(s: Spot) {
  const w = clamp(2 * s.hw + 36, 150, 230)
  const y = Math.max(s.top + 30, Math.min(-s.hh - 26, s.ground - 150))
  return { w, y }
}
function stall(c: C, s: Spot) {
  const { w, y } = stallSize(s), l = -w / 2
  // Two thin back posts, painted pale so they read as the stall behind the spot.
  for (const x of [l + 6, -l - 6]) shape(c, box(x - 3, y, 6, s.ground - y), '#e7c48f', ink, 2)
  shape(c, box(l, y - 6, w, 8), darkWood)
  const stripes = Math.round(w / 22), sw = w / stripes
  for (let i = 0; i < stripes; i++) {
    const x = l + i * sw
    shape(c, `M${n(x)} ${n(y + 2)} H${n(x + sw)} V${n(y + 20)} Q${n(x + sw / 2)} ${n(y + 30)} ${n(x)} ${n(y + 20)}Z`, i % 2 ? cream : red, ink, 2)
  }
  garland(c, l + 10, y + 24, -l - 10, y + 24, 7, 4)
  // A painted sign with a glass of chai on it.
  shape(c, box(-34, y - 34, 68, 26), '#2f8a5b')
  shape(c, `M-9 ${n(y - 29)} H9 L6 ${n(y - 13)} H-6Z`, '#f2c27b', ink, 2)
  shape(c, `M-8 ${n(y - 25)} H8`, '', '#a35a2a', 3)
  oval(c, -22, y - 21, 3, 3, gold, '', 0)
  oval(c, 22, y - 21, 3, 3, gold, '', 0)
}
function stallBounds(s: Spot): Bounds {
  const { w, y } = stallSize(s)
  return { l: -w / 2 - 2, t: y - 36, r: w / 2 + 2, b: s.ground }
}

// A forearm in a kurta sleeve, palm open towards the spot. Drawn reaching left from
// the right edge, then turned to whichever side the level asks for.
const ARM = 130
function handFrame(c: C, s: Spot) {
  if (s.side === 'left') { c.translate(-s.hw - 2, 0); c.scale(-1, 1) }
  else if (s.side === 'bottom') { c.translate(0, s.hh + 2); c.rotate(Math.PI / 2) }
  else if (s.side === 'top') { c.translate(0, -s.hh - 2); c.rotate(-Math.PI / 2); c.scale(1, -1) }
  else c.translate(s.hw + 2, 0)
}
function hand(c: C, s: Spot) {
  c.save(); handFrame(c, s)
  shape(c, box(44, -15, ARM - 44, 30), '#3f8fb5')
  shape(c, box(44, -15, 9, 30), '#2c6b8a', ink, 2)
  shape(c, 'M44 -11 Q30 -13 18 -10 L4 -11 Q-3 -11 -2 -6 Q0 -3 7 -3 L3 0 Q-2 2 0 6 Q3 9 11 7 Q26 13 44 11 Z', skin)
  shape(c, 'M24 -11 Q20 -24 11 -24 Q6 -23 9 -18 L15 -10', skin, ink, 2.5)
  shape(c, 'M8 -3 Q16 -4 22 -2 M10 6 Q18 4 24 5', '', '#8a5638', 1.5)
  // A red mauli thread on the wrist.
  shape(c, 'M38 -11 L36 11', '', red, 3)
  c.restore()
}
function handBounds(s: Spot): Bounds {
  const pts = [[-4, -26], [ARM, -26], [ARM, 16], [-4, 16]].map(([x, y]) => {
    if (s.side === 'left') return [-s.hw - 2 - x, y]
    if (s.side === 'bottom') return [-y, s.hh + 2 + x]
    if (s.side === 'top') return [-y, -s.hh - 2 - x]
    return [s.hw + 2 + x, y]
  })
  return { l: Math.min(...pts.map(p => p[0])), t: Math.min(...pts.map(p => p[1])), r: Math.max(...pts.map(p => p[0])), b: Math.max(...pts.map(p => p[1])) }
}

// An open front door with a toran over it and the dark room beyond.
export function doorSize(s: Spot) {
  // Wide spots can fit the whole frame inside, even when shifted onto a roof.
  const width = s.hw > 80 ? 2 * (s.hw - Math.abs(s.shift) - 20) : 2 * s.hw + 26
  const w = clamp(width, 110, 160)
  const h = clamp(Math.max(s.ground + s.hh + 40, s.cargo + 60), 150, 220)
  return { w, h, t: s.ground - h }
}
function doorway(c: C, s: Spot) {
  const { w, h, t } = doorSize(s), l = -w / 2, g = s.ground, flip = s.side === 'left' ? -1 : 1
  shape(c, box(l, t, w, h), '#5b3b30', '', 0)
  // The door leaf swung open into the room.
  c.save(); c.scale(flip, 1)
  shape(c, `M${n(w / 2 - 4)} ${n(t + 4)} L${n(w / 2 - 30)} ${n(t + 18)} V${n(g - 10)} L${n(w / 2 - 4)} ${n(g)}Z`, '#a3603a', ink, 2)
  shape(c, `M${n(w / 2 - 24)} ${n(t + 30)} V${n(g - 24)}`, '', '#7c4428', 2)
  oval(c, w / 2 - 25, (t + g) / 2, 2.5, 2.5, gold, ink, 1.2)
  c.restore()
  // Frame.
  shape(c, box(l - 10, t - 14, 10, h + 14), wood)
  shape(c, box(-l, t - 14, 10, h + 14), wood)
  shape(c, box(l - 10, t - 20, w + 20, 12), darkWood)
  // Toran: mango leaves and marigolds along the top.
  for (let i = 0; i < Math.round(w / 16); i++) {
    const x = l + 6 + i * (w - 12) / Math.max(1, Math.round(w / 16) - 1)
    shape(c, `M${n(x - 4)} ${n(t - 8)} Q${n(x)} ${n(t + 10)} ${n(x + 4)} ${n(t - 8)}Z`, leaf, ink, 1.5)
  }
  garland(c, l - 4, t - 6, -l + 4, t - 6, 3, 4)
  // A doormat on the step.
  shape(c, box(-w / 2 + 12, g - 5, w - 24, 5), '#d8623a', ink, 2)
}
function doorBounds(s: Spot): Bounds {
  const { w, t } = doorSize(s)
  return { l: -w / 2 - 11, t: t - 22, r: w / 2 + 11, b: s.ground }
}

// A brass temple bell on a chain from an iron bracket.
export function bellSize(s: Spot) {
  // Leave space for the bracket's end cap and the loop on low ceilings.
  const y = Math.max(s.top + 12, -s.hh - 34)
  const r = Math.min(clamp(Math.min(s.hw, s.hh) * 1.05, 18, 30), (-y - 6) / 1.1)
  return { r, y }
}
function bell(c: C, s: Spot) {
  const { r, y } = bellSize(s), top = -r * 1.1
  shape(c, `M${n(-s.hw - 26)} ${n(y)} H${n(8)} Q${n(16)} ${n(y)} ${n(14)} ${n(y + 7)}`, '', ink, 5)
  shape(c, `M${n(-s.hw - 26)} ${n(y - 7)} V${n(y + 7)}`, '', ink, 6)
  for (let v = y + 4; v < top - 4; v += 8) oval(c, 0, v + 4, 2.6, 4, '', '#8a6a2a', 2)
  shape(c, `M${n(-r * .3)} ${n(top)} Q0 ${n(top - 9)} ${n(r * .3)} ${n(top)}Z`, brass, ink, 2.5)
  shape(c, `M${n(-r * .32)} ${n(top)} Q${n(-r * .7)} ${n(top + r * .5)} ${n(-r * .75)} ${n(r * .55)} L${n(-r)} ${n(r * .8)} H${n(r)} L${n(r * .75)} ${n(r * .55)} Q${n(r * .7)} ${n(top + r * .5)} ${n(r * .32)} ${n(top)}Z`, brass)
  shape(c, `M${n(-r * .4)} ${n(top + r * .5)} Q${n(-r * .5)} ${n(r * .2)} ${n(-r * .55)} ${n(r * .45)}`, '', '#ffd76a', 2.5)
  shape(c, `M${n(-r)} ${n(r * .8)} H${n(r)}`, '', ink, 4)
  oval(c, 0, r * .95, 4.5, 4.5, '#8a6a2a', ink, 2)
  shape(c, `M${n(-r * .5)} ${n(top + 3)} L${n(-r * .1)} ${n(top + 6)}`, '', red, 2.5)
}
function bellBounds(s: Spot): Bounds {
  const { r, y } = bellSize(s)
  return { l: -s.hw - 30, t: y - 10, r: Math.max(r + 3, 18), b: r * .95 + 8 }
}

// A window with its wooden shutters thrown open and someone waving from inside.
function windowSize(s: Spot) {
  return { w: Math.max(2 * s.hw + 24, 90), h: Math.max(2 * s.hh + 24, 80) }
}
function windowArt(c: C, s: Spot) {
  const { w, h } = windowSize(s), l = -w / 2, t = -h / 2
  shape(c, `M${n(l)} ${n(t + 18)} Q0 ${n(t - 18)} ${n(-l)} ${n(t + 18)} V${n(-t)} H${n(l)}Z`, '#2f5866')
  // A cup starts just to the right of the street window. Open only its left shutter.
  for (const side of s.side === 'left' ? [-1] : [-1, 1]) {
    const x = side * w / 2
    shape(c, `M${n(x)} ${n(t + 14)} L${n(x + side * w * .32)} ${n(t + 4)} V${n(-t + 8)} L${n(x)} ${n(-t)}Z`, '#3d9a8c', ink, 2.5)
    shape(c, `M${n(x + side * w * .08)} ${n(t + 20)} L${n(x + side * w * .25)} ${n(t + 14)} M${n(x + side * w * .08)} ${n(t + h * .5)} L${n(x + side * w * .25)} ${n(t + h * .5)}`, '', '#246e64', 2)
  }
  shape(c, `M${n(l)} ${n(t + 18)} Q0 ${n(t - 18)} ${n(-l)} ${n(t + 18)} V${n(-t)} H${n(l)}Z`, '', wood, 7)
  shape(c, `M${n(l)} ${n(t + 18)} Q0 ${n(t - 18)} ${n(-l)} ${n(t + 18)} V${n(-t)} H${n(l)}Z`, '', ink, 2)
  shape(c, box(l - 8, -t - 2, w + 16, 8), darkWood)
  // A small waving hand in the corner, so someone is clearly waiting.
  const x = -l - 16, y = -t - 14
  shape(c, `M${n(x - 5)} ${n(y + 10)} V${n(y - 4)} M${n(x)} ${n(y + 10)} V${n(y - 8)} M${n(x + 5)} ${n(y + 10)} V${n(y - 5)}`, '', skin, 5)
  shape(c, box(x - 7, y + 4, 14, 12), skin, ink, 1.5)
}
function windowBounds(s: Spot): Bounds {
  const { w, h } = windowSize(s)
  return { l: -w / 2 - w * .32 - 4, t: -h / 2 - 22, r: w / 2 + (s.side === 'left' ? 10 : w * .32 + 4), b: h / 2 + 10 }
}

// The back of a goods tempo: a low bed facing the spot and the cab on the far side.
export function tempoSize(s: Spot) { return { bed: clamp(2 * s.hw + 10, 130, 190) } }
function tempo(c: C, s: Spot) {
  const { bed } = tempoSize(s), g = s.ground, flip = s.side === 'left' ? -1 : 1
  c.save(); c.scale(flip, 1)
  const l = -bed / 2, r = bed / 2
  // The far rail of the bed, behind the cargo.
  shape(c, box(l, g - 36, bed, 6), '#ffc531', ink, 2)
  for (let x = l + 6; x < r; x += 22) shape(c, box(x, g - 32, 4, 24), '#ffc531', ink, 1.5)
  shape(c, box(l - 4, g - 9, bed + 4, 9), '#3a3a3a')
  // Headboard and cab.
  shape(c, box(r, g - 62, 10, 62), '#2f8a5b')
  shape(c, `M${n(r + 10)} ${n(g)} V${n(g - 70)} Q${n(r + 12)} ${n(g - 92)} ${n(r + 34)} ${n(g - 92)} H${n(r + 46)} Q${n(r + 66)} ${n(g - 88)} ${n(r + 70)} ${n(g - 56)} L${n(r + 72)} ${n(g)}Z`, '#ffc531')
  shape(c, `M${n(r + 22)} ${n(g - 76)} Q${n(r + 24)} ${n(g - 86)} ${n(r + 36)} ${n(g - 86)} H${n(r + 46)} Q${n(r + 60)} ${n(g - 82)} ${n(r + 62)} ${n(g - 62)} H${n(r + 22)}Z`, '#bfe4ea', ink, 2)
  shape(c, box(r + 10, g - 22, 62, 22), '#2f8a5b', ink, 2)
  oval(c, r + 64, g - 34, 4, 4, '#fff2a8', ink, 1.5)
  c.restore()
}
function tempoBounds(s: Spot): Bounds {
  const { bed } = tempoSize(s)
  const near = -bed / 2 - 6, far = bed / 2 + 76
  return s.side === 'left' ? { l: -far, t: s.ground - 96, r: -near, b: s.ground } : { l: near, t: s.ground - 96, r: far, b: s.ground }
}

// A wall switchboard, with the conduit running up from it.
// The board keeps a 6 px margin round the spot, but never reaches below a named ground.
const boardBottom = (s: Spot) => s.grounded ? Math.min(s.hh + 6, s.ground - 3) : s.hh + 6
function switchboard(c: C, s: Spot) {
  const w = 2 * s.hw + 12, h = 2 * s.hh + 12, l = -w / 2, t = -h / 2, bot = boardBottom(s)
  shape(c, box(-5, Math.max(s.top, t - 50), 10, t - Math.max(s.top, t - 50)), '#c9c2b0', ink, 2)
  shape(c, `M${n(l + 6)} ${n(t)} H${n(-l - 6)} Q${n(-l)} ${n(t)} ${n(-l)} ${n(t + 6)} V${n(bot - 6)} Q${n(-l)} ${n(bot)} ${n(-l - 6)} ${n(bot)} H${n(l + 6)} Q${n(l)} ${n(bot)} ${n(l)} ${n(bot - 6)} V${n(t + 6)} Q${n(l)} ${n(t)} ${n(l + 6)} ${n(t)}Z`, '#f4ead2')
  const count = w > 70 ? 3 : 2, sw = Math.min(14, (w - 16) / count - 4), sh = Math.min(22, h * .45)
  for (let i = 0; i < count; i++) {
    const x = l + 8 + (i + .5) * (w - 16) / count
    shape(c, box(x - sw / 2, -sh / 2, sw, sh), '#e7dcc0', ink, 2)
    shape(c, box(x - sw / 2 + 2, -sh / 2 + 2, sw - 4, sh / 2 - 2), i === 0 ? '#ffffff' : '#cfc3a5', '', 0)
  }
  oval(c, -l - 8, t + 8, 3, 3, red, ink, 1.2)
}
function switchBounds(s: Spot): Bounds {
  const w = 2 * s.hw + 12, h = 2 * s.hh + 12
  return { l: -w / 2 - 2, t: Math.max(s.top, -h / 2 - 52), r: w / 2 + 2, b: boardBottom(s) + 2 }
}

// Three cricket stumps with bails at the far end of the spot.
function stumps(c: C, s: Spot) {
  const g = s.ground, x = (s.side === 'left' ? -1 : 1) * (s.hw - 14)
  for (const dx of [-10, 0, 10]) shape(c, box(x + dx - 3, g - 54, 6, 54), '#e9b85c', ink, 2.5)
  shape(c, box(x - 14, g - 59, 13, 5), '#e9b85c', ink, 2)
  shape(c, box(x + 1, g - 59, 13, 5), '#e9b85c', ink, 2)
  // A chalk crease where the spot starts.
  const near = (s.side === 'left' ? 1 : -1) * s.hw
  shape(c, `M${n(near - 10)} ${n(g - 1)} H${n(near + 10)}`, '', '#ffffff', 3)
}
function stumpsBounds(s: Spot): Bounds {
  const x = (s.side === 'left' ? -1 : 1) * (s.hw - 14)
  const near = (s.side === 'left' ? 1 : -1) * s.hw
  return { l: Math.min(x - 18, near - 12), t: s.ground - 62, r: Math.max(x + 18, near + 12), b: s.ground }
}

// A marigold hoop hung on two strings, wide open around the spot.
export function hoopSize(s: Spot) { return { rx: s.hw + 12, ry: s.hh + 12, y: Math.max(s.top + 2, -s.hh - 70) } }
function hoop(c: C, s: Spot) {
  const { rx, ry, y } = hoopSize(s)
  for (const side of [-1, 1]) shape(c, `M${n(side * rx * .5)} ${n(y)} L${n(side * rx * .7)} ${n(-ry * .72)}`, '', '#7a4a1e', 1.5)
  oval(c, 0, 0, rx, ry, '', '#7a4a1e', 1.5)
  const count = Math.round(Math.PI * (rx + ry) / 11)
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2
    oval(c, rx * Math.cos(a), ry * Math.sin(a), 5.5, 5.5, i % 2 ? gold : marigold, ink, 1.6)
  }
  for (const a of [-Math.PI / 2, Math.PI / 2]) {
    const x = rx * Math.cos(a), yy = ry * Math.sin(a)
    shape(c, `M${n(x - 3)} ${n(yy)} Q${n(x)} ${n(yy + 16)} ${n(x + 3)} ${n(yy)}Z`, leaf, ink, 1.5)
  }
}
function hoopBounds(s: Spot): Bounds {
  const { rx, ry, y } = hoopSize(s)
  return { l: -rx - 8, t: Math.min(y - 2, -ry - 8), r: rx + 8, b: ry + 24 }
}

// A ginger cat sitting on the floor below, stretching a paw up at the spot.
function cat(c: C, s: Spot) {
  const g = s.ground, x = (s.side === 'right' ? 1 : -1) * Math.min(s.hw * .35, 40)
  c.save(); c.translate(x, g)
  shape(c, 'M28 -4 Q48 -4 46 -20 Q45 -28 38 -26', '', ink, 7)
  shape(c, 'M28 -4 Q48 -4 46 -20 Q45 -28 38 -26', '', '#e08a3c', 4)
  shape(c, 'M-22 0 Q-26 -30 -10 -42 Q4 -48 16 -40 Q30 -28 26 0Z', '#e08a3c')
  shape(c, 'M-14 -24 Q-6 -27 2 -24 M-16 -14 Q-6 -17 4 -14', '', '#b4571f', 2.5)
  // The paw reaching up.
  shape(c, 'M10 -36 Q16 -56 14 -70 Q18 -78 24 -72 Q24 -54 18 -34Z', '#e08a3c')
  // Head tipped back to look up.
  shape(c, 'M-12 -44 L-14 -64 L-4 -56 Q2 -58 8 -56 L16 -64 L14 -44 Q12 -34 1 -34 Q-10 -34 -12 -44Z', '#e08a3c')
  oval(c, -4, -50, 2.2, 3, ink, '', 0)
  oval(c, 7, -50, 2.2, 3, ink, '', 0)
  shape(c, 'M0 -42 L2 -40 L4 -42', '', ink, 1.5)
  shape(c, 'M-10 -42 H-20 M10 -42 H20', '', ink, 1)
  c.restore()
}
function catBounds(s: Spot): Bounds {
  const x = (s.side === 'right' ? 1 : -1) * Math.min(s.hw * .35, 40)
  return { l: x - 28, t: s.ground - 82, r: x + 52, b: s.ground }
}

// A bed with someone still asleep under the blanket, waiting for breakfast.
function bedSize(s: Spot) { return { w: clamp(2 * s.hw + 20, 160, 220) } }
function bed(c: C, s: Spot) {
  const { w } = bedSize(s), g = s.ground, flip = s.side === 'left' ? -1 : 1
  c.save(); c.scale(flip, 1)
  const l = -w / 2, r = w / 2
  shape(c, box(r - 8, g - 78, 12, 78), darkWood)
  shape(c, `M${n(r - 8)} ${n(g - 78)} Q${n(r - 2)} ${n(g - 90)} ${n(r + 4)} ${n(g - 78)}`, wood, ink, 2)
  shape(c, box(l, g - 32, w - 8, 22), '#f2e6c8')
  for (const x of [l + 4, r - 16]) shape(c, box(x, g - 10, 8, 10), darkWood, ink, 2)
  shape(c, `M${n(r - 46)} ${n(g - 32)} Q${n(r - 48)} ${n(g - 50)} ${n(r - 28)} ${n(g - 48)} Q${n(r - 8)} ${n(g - 48)} ${n(r - 10)} ${n(g - 32)}Z`, '#ffffff')
  oval(c, r - 34, g - 44, 11, 10, skin, ink, 2.5)
  shape(c, `M${n(r - 40)} ${n(g - 44)} Q${n(r - 37)} ${n(g - 41)} ${n(r - 34)} ${n(g - 44)}`, '', ink, 1.5)
  shape(c, `M${n(l + 6)} ${n(g - 30)} Q${n(l + 20)} ${n(g - 52)} ${n(r - 60)} ${n(g - 44)} Q${n(r - 44)} ${n(g - 40)} ${n(r - 40)} ${n(g - 34)} L${n(r - 40)} ${n(g - 18)} H${n(l + 2)}Z`, '#d84e5f')
  shape(c, `M${n(l + 20)} ${n(g - 36)} L${n(l + 40)} ${n(g - 24)} M${n(l + 50)} ${n(g - 40)} L${n(l + 72)} ${n(g - 24)}`, '', '#ffd0d6', 2)
  c.restore()
}
function bedBounds(s: Spot): Bounds {
  const { w } = bedSize(s)
  return { l: -w / 2 - 2, t: s.ground - 92, r: w / 2 + 6, b: s.ground }
}

const art: Record<Place, [(c: C, s: Spot) => void, (s: Spot) => Bounds]> = {
  thali: [thali, thaliBounds], stall: [stall, stallBounds], hand: [hand, handBounds],
  doorway: [doorway, doorBounds], bell: [bell, bellBounds], window: [windowArt, windowBounds],
  tempo: [tempo, tempoBounds], switch: [switchboard, switchBounds], stumps: [stumps, stumpsBounds],
  hoop: [hoop, hoopBounds], cat: [cat, catBounds], bed: [bed, bedBounds]
}
export function placeBounds(place: Place, s: Spot): Bounds {
  const b = art[place][1](s)
  return { ...b, l: b.l + s.shift, r: b.r + s.shift }
}
export function drawPlace(c: C, place: Place, s: Spot) {
  c.save(); c.lineCap = c.lineJoin = 'round'; c.translate(s.shift, 0)
  art[place][0](c, s)
  c.restore()
}

// The spot itself: a pale mint wash with a dashed teal edge, quiet enough to sit inside
// a destination and clear enough to show exactly where the cargo has to be.
export function drawSpot(c: C, w: number, h: number, open = false) {
  const edge = new Path2D(`M9 0 H${n(w - 9)} Q${n(w)} 0 ${n(w)} 9 V${n(h - 9)} Q${n(w)} ${n(h)} ${n(w - 9)} ${n(h)} H9 Q0 ${n(h)} 0 ${n(h - 9)} V9 Q0 0 9 0Z`)
  if (!open) { c.fillStyle = '#b8f5dc4d'; c.fill(edge) }
  c.strokeStyle = cream; c.lineWidth = open ? 4 : 5; c.stroke(edge)
  c.strokeStyle = '#087269'; c.lineWidth = 2.5; c.setLineDash([8, 7]); c.stroke(edge); c.setLineDash([])
}

// Turn a goal into a spot frame. `ground` defaults to the bottom of the rectangle.
export function spotFor(g: { x: number, y: number, w: number, h: number, ground?: number, side?: Side, shift?: number }, cargoHeight: number): Spot {
  return {
    hw: g.w / 2, hh: g.h / 2,
    ground: (g.ground ?? g.y + g.h / 2) - g.y,
    top: -g.y,
    side: g.side ?? 'right',
    cargo: cargoHeight,
    grounded: g.ground !== undefined,
    shift: g.shift ?? 0
  }
}
