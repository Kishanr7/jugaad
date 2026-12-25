import { PARTS, SIN } from '../parts'
import { actsHere } from '../demo'
import type { Kind, Level, Part, Point } from '../types'

// Round twelve: while a part is held over the board, a flat arrow says which way it acts with its
// current turn and flip: a goat walks, a fan blows, a cooker kicks, an engine drives its wheel and a
// balloon floats up. The directions are the sim's own, as the first-use demo draws them
// (src/demo.ts demoPose). It only draws on the editing overlay: no blur, no glow, nothing moves.

export const AIM = {
  // Arrow length and head, in stage pixels.
  length: 58,
  head: 13,
  ink: '#392315',
  fill: '#fff0c8'
} as const
const ACTS: Partial<Record<Kind, string>> = { goat: 'walks', fan: 'blows', cooker: 'kicks', engine: 'drives', balloon: 'floats up' }
export interface Aim { from: Point; dir: Point; word: string }
const turn = (rot: number, x: number, y: number): Point => {
  const c = SIN[(rot + 6) % 24], s = SIN[rot]
  return { x: x * c - y * s, y: x * s + y * c }
}
/**
 * Where a held part's action arrow starts (relative to its centre) and its unit direction, in
 * stage space, or undefined for a part that does not push, blow, drive, walk, float or kick here.
 */
export function aimFor(p: Pick<Part, 'kind' | 'rot' | 'flip'>, l: Pick<Level, 'power' | 'powerAfter'>): Aim | undefined {
  const word = ACTS[p.kind]
  if (!word || !actsHere(p.kind, l)) return
  const { w, h } = PARTS[p.kind], side = p.flip ? -1 : 1
  switch (p.kind) {
    // Lift is straight up whatever the balloon's turn.
    case 'balloon': return { from: { x: 0, y: -h / 2 - 6 }, dir: { x: 0, y: -1 }, word }
    // The sim blows along the fan's facing, reversed by a flip.
    case 'fan': return { from: turn(p.rot, side * (w / 2 + 6), 0), dir: turn(p.rot, side, 0), word }
    // Thrust goes towards the lid, whatever the flip.
    case 'cooker': return { from: turn(p.rot, 0, -h / 2 - 6), dir: turn(p.rot, 0, -1), word }
    // A goat always stands upright and walks the way it faces.
    case 'goat': return { from: { x: side * (w / 2 + 6), y: 0 }, dir: { x: side, y: 0 }, word }
    // The motor turns a hinged wheel clockwise on screen (flip reverses): on the ground that drives
    // the wheel to the right.
    case 'engine': return { from: { x: side * (w / 2 + 6), y: h / 4 }, dir: { x: side, y: 0 }, word }
  }
}
/** Draw the arrow for a part at its pose. `pos` maps stage to canvas pixels, `z` is pixels per stage px. */
export function drawAim(c: CanvasRenderingContext2D, p: Part, l: Pick<Level, 'power' | 'powerAfter'>, pos: (p: Point) => Point, z: number) {
  const a = aimFor(p, l)
  if (!a) return false
  const k = Math.max(.7, Math.min(1.6, z))
  const start = pos({ x: p.x + a.from.x, y: p.y + a.from.y })
  const len = AIM.length * k, head = AIM.head * k
  const end = { x: start.x + a.dir.x * len, y: start.y + a.dir.y * len }
  const back = { x: end.x - a.dir.x * head, y: end.y - a.dir.y * head }
  const side = { x: -a.dir.y * head * .75, y: a.dir.x * head * .75 }
  c.save()
  c.lineCap = 'round'; c.lineJoin = 'round'
  for (const [width, colour] of [[8 * k, AIM.ink], [4 * k, AIM.fill]] as const) {
    c.beginPath(); c.moveTo(start.x, start.y); c.lineTo(back.x, back.y)
    c.strokeStyle = colour; c.lineWidth = width; c.stroke()
  }
  c.beginPath(); c.moveTo(end.x, end.y); c.lineTo(back.x + side.x, back.y + side.y); c.lineTo(back.x - side.x, back.y - side.y); c.closePath()
  c.fillStyle = AIM.fill; c.fill(); c.strokeStyle = AIM.ink; c.lineWidth = 2.5 * k; c.stroke()
  // The word sits past the arrowhead, kept on the canvas.
  c.font = `800 ${Math.round(13 * k)}px system-ui`
  const w = c.measureText(a.word).width + 12 * k, hgt = 20 * k
  const cx = Math.max(w / 2 + 2, Math.min(c.canvas.width / (c.getTransform().a || 1) - w / 2 - 2, end.x + a.dir.x * (w / 2 + 6 * k)))
  const cy = Math.max(hgt / 2 + 2, end.y + a.dir.y * (hgt / 2 + 6 * k))
  c.fillStyle = AIM.ink; c.beginPath(); c.roundRect(cx - w / 2, cy - hgt / 2, w, hgt, 6 * k); c.fill()
  c.fillStyle = AIM.fill; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(a.word, cx, cy + 1)
  c.restore()
  return true
}
