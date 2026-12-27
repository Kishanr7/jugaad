import type { Mark } from '../art/reactions'
import { PARTS } from '../parts'
import { HOLD } from './hold'
import type { Kind, Pose } from '../types'

// Round thirteen: a carry goal fails the moment its cargo tips past 35° (MAX_TILT in the sim,
// read only here). A small gauge over the cargo shows how close it is, during runs only.
export const TILT = Object.freeze({
  /** The simulation's limit, in degrees either way. */
  limit: 35,
  /** The gauge turns amber here... */
  amber: 25,
  /** ...and red here, close to the limit. */
  red: 31,
  /** Radius of the gauge's arc, in stage px. */
  radius: 36,
})

export type TiltLevel = 'steady' | 'amber' | 'red'
export interface TiltState { deg: number; share: number; level: TiltLevel; over: boolean }

/** How far the cargo leans, in degrees (clockwise positive), and how worried to look. */
export function tiltState(angle: number): TiltState {
  const deg = angle * 180 / Math.PI, a = Math.abs(deg)
  return {
    deg,
    share: Math.min(1, a / TILT.limit),
    level: a >= TILT.red ? 'red' : a >= TILT.amber ? 'amber' : 'steady',
    over: a > TILT.limit,
  }
}

const ink = '#402319', cream = '#fff3cf', amber = '#ffb22e', red = '#e0442a', tea = '#984617'
export const TILT_COLOURS = Object.freeze({ steady: ink, amber, red })
const up = -Math.PI / 2, rad = Math.PI / 180
/** Liquids slosh at the low lip as they near the limit. */
const liquid = (kind: Kind) => kind === 'chai' || kind === 'tumbler'

/** The gauge just above the cargo, upright on screen whatever the cargo's angle. A hold ring pushes it further out. */
export function tiltMarks(kind: Kind, pose: Pose, step: number, reduced: boolean, ring = false): Mark[] {
  const { w, h } = PARTS[kind]
  const s = tiltState(pose.angle)
  const r = TILT.radius
  // The pivot sits clear of the cargo however it turns, so the arc never covers it: above the
  // cargo, or below it when the cargo is too near the top of the board for the arc to fit.
  const clear = Math.hypot(w, h) / 2 + (ring ? HOLD.gap + 9 : 6)
  const px = pose.x, py = pose.y - clear - r < 4 ? pose.y + clear + r : pose.y - clear
  const band = (from: number, to: number, stroke: string, width: number, alpha = 1): Mark =>
    ({ d: 'arc', x: px, y: py, r, from: up + from * rad, to: up + to * rad, stroke, width, alpha })
  const { limit, amber: a, red: rr } = TILT
  const marks: Mark[] = [
    band(-limit, limit, ink, 8, .55),
    band(-a, a, cream, 4),
    band(a, rr, amber, 4), band(-rr, -a, amber, 4),
    band(rr, limit, red, 4), band(-limit, -rr, red, 4),
  ]
  // A short stop at each end: the limit itself.
  for (const side of [-1, 1]) {
    const t = up + side * limit * rad
    marks.push({ d: 'line', pts: [px + Math.cos(t) * (r - 6), py + Math.sin(t) * (r - 6), px + Math.cos(t) * (r + 5), py + Math.sin(t) * (r + 5)], stroke: red, width: 2.5 })
  }
  const shown = Math.max(-limit - 8, Math.min(limit + 8, s.deg)) * rad + up
  const colour = TILT_COLOURS[s.level]
  marks.push({ d: 'line', pts: [px, py, px + Math.cos(shown) * (r - 2), py + Math.sin(shown) * (r - 2)], stroke: cream, width: 5.5 })
  marks.push({ d: 'line', pts: [px, py, px + Math.cos(shown) * (r - 2), py + Math.sin(shown) * (r - 2)], stroke: colour, width: 2.8 })
  marks.push({ d: 'oval', x: px, y: py, rx: 3.4, ry: 3.4, fill: colour, stroke: cream, width: 1.5 })
  if (liquid(kind) && s.level !== 'steady') {
    // Tea at the low lip: one drop when amber, two when red. Still under reduced motion.
    const side = s.deg >= 0 ? 1 : -1, c = Math.cos(pose.angle), sn = Math.sin(pose.angle)
    const lx = side * w * .34, ly = -h / 2
    const lipX = pose.x + lx * c - ly * sn, lipY = pose.y + lx * sn + ly * c
    const drops = s.level === 'red' ? 2 : 1
    for (let i = 0; i < drops; i++) {
      const f = reduced ? .5 : ((step + i * 9) % 18) / 18
      const out = 4 + 7 * f + i * 3, lift = 5 * Math.sin(Math.PI * f)
      marks.push({ d: 'oval', x: lipX + side * out * c, y: lipY + side * out * sn - lift, rx: 3.2 - i * .6, ry: 3.8 - i * .6, fill: tea, stroke: cream, width: 1.4, alpha: reduced ? .9 : 1 - .5 * f })
    }
  }
  return marks
}
