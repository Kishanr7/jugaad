import type { Mark } from '../art/reactions'
import { SIN } from '../parts'
import type { Frame, Level, Part, Point, Pose } from '../types'

// Round thirteen: the fan's push, drawn where the simulation actually pushes. These numbers
// mirror blow() in src/sim/index.ts, which this module never imports or changes. A unit test
// runs the simulation itself to prove the zone and the falloff match, and reads the sim source
// for the same literals, so the two cannot drift apart.
export const FAN = Object.freeze({
  /** Push ends here, in stage px along the fan's facing. */
  reach: 520,
  /** Half the zone's width at the fan's face. */
  halfWidth: 46,
  /** The zone widens by this much per px of reach, on each side. */
  spread: .35,
})

const NOTCH = Math.PI / 12
/** The simulation reads a fan's facing snapped to the nearest 15° notch (see facing() in the sim). */
export function facing(angle: number): Point {
  let step = 0
  while (angle > NOTCH / 2) { step++; angle -= NOTCH }
  while (angle < -NOTCH / 2) { step--; angle += NOTCH }
  if (step < 0) step += 24
  return { x: SIN[(step + 6) % 24], y: SIN[step] }
}

/** Where a fan pushes from, which way, and the across-the-jet direction the zone widens along. */
export interface FanZone { x: number; y: number; dx: number; dy: number; nx: number; ny: number }
export function fanZone(pose: Pose, flip = false): FanZone {
  const f = facing(pose.angle), sign = flip ? -1 : 1
  return { x: pose.x, y: pose.y, dx: sign * f.x, dy: sign * f.y, nx: -f.y, ny: f.x }
}
export const halfWidth = (reach: number) => FAN.halfWidth + FAN.spread * reach
/** The push's share of its full strength at this reach: 1 at the fan, 0 at and past the cutoff. */
export const falloff = (reach: number) => reach <= 0 || reach >= FAN.reach ? 0 : 1 - reach / FAN.reach
/** How hard the fan pushes a piece whose centre is at `p`, 0 to 1. Zero outside the zone. */
export function pushAt(z: FanZone, p: Point) {
  const ox = p.x - z.x, oy = p.y - z.y
  const reach = ox * z.dx + oy * z.dy, side = ox * z.nx + oy * z.ny
  if (reach <= 0 || reach >= FAN.reach || side < -halfWidth(reach) || side > halfWidth(reach)) return 0
  return falloff(reach)
}
/** A point in the zone, by reach along the jet and by share (-1 to 1) of the half width across it. */
export function inZone(z: FanZone, reach: number, across: number): Point {
  const side = across * halfWidth(reach)
  return { x: z.x + z.dx * reach + z.nx * side, y: z.y + z.dy * reach + z.ny * side }
}

export const STREAKS = Object.freeze({
  /** Lanes across the jet, as shares of its half width. */
  lanes: [-.78, -.4, 0, .4, .78],
  lowLanes: [-.6, 0, .6],
  /** Streaks start just off the blades. */
  start: 26,
  /** Sim steps for one streak to travel the whole reach. Pausing or scrubbing stops it. */
  cycle: 130,
  /** Alpha at full push, and the faint floor that keeps streaks visible right up to the cutoff. */
  strong: .7,
  floor: .2,
  /** While building, the streaks stand still at this share of their strength. */
  building: .34,
})

export interface WindOptions {
  /** The simulation step to draw at; 0 while building. */
  step: number
  /** A run is on the board (false while building). */
  running: boolean
  reduced: boolean
  low: boolean
}

const air = '#e9fffb', airEdge = '#087269'

/** The flat streaks and the cutoff dots for one fan, in stage coordinates. */
export function streaks(z: FanZone, o: WindOptions): Mark[] {
  const marks: Mark[] = []
  const { start, cycle, strong, floor, building } = STREAKS
  const lanes = o.low ? STREAKS.lowLanes : STREAKS.lanes
  const still = !o.running || o.reduced
  const scale = o.running ? 1 : building
  lanes.forEach((across, lane) => {
    for (let k = 0; k < 2; k++) {
      // Each lane carries two streaks half a cycle apart, offset from the next lane's.
      const phase = (lane * .382 + k * .5) % 1
      const f = still ? (phase * .8 + .1) : (o.step / cycle + phase) % 1
      const head = start + f * (FAN.reach - start)
      const len = 22 + 40 * falloff(head)
      const tail = Math.max(start, head - len)
      if (head - tail < 6) continue
      // Fade in off the blades; fade out with the falloff, but keep a floor so the end shows.
      const alpha = scale * Math.min(1, (head - start) / 40) * (floor + strong * falloff(head))
      if (alpha <= .01) continue
      const a = inZone(z, tail, across), b = inZone(z, head, across)
      marks.push({ d: 'line', pts: [a.x, a.y, b.x, b.y], stroke: airEdge, width: 4.5, alpha: alpha * .55 })
      marks.push({ d: 'line', pts: [a.x, a.y, b.x, b.y], stroke: air, width: 2.2, alpha })
    }
  })
  // The cutoff: a quiet row of dots across the zone's far edge, where the push stops.
  const dots = o.low ? 7 : 13
  for (let i = 0; i < dots; i++) {
    const p = inZone(z, FAN.reach, -1 + 2 * i / (dots - 1))
    marks.push({ d: 'oval', x: p.x, y: p.y, rx: 2.4, ry: 2.4, fill: air, stroke: airEdge, width: 1.2, alpha: scale * .42 })
  }
  return marks
}

/** Is a fan blowing now? While building, a fan that turns on later counts too, at its faint strength. */
export function blowing(level: Level, step: number, running: boolean) {
  if (level.power) return true
  if (level.powerAfter === undefined) return false
  return running ? step >= level.powerAfter : true
}

/** Every active fan's streaks, for the parts on the board now. */
export function windMarks(level: Level, parts: readonly Part[], frame: Frame | undefined, reduced: boolean, low: boolean): Mark[] {
  const running = !!frame, step = frame?.step ?? 0
  if (!blowing(level, step, running)) return []
  const out: Mark[] = []
  for (const p of parts) {
    if (p.kind !== 'fan') continue
    const pose = frame ? frame.poses[p.id] : { x: p.x, y: p.y, angle: p.rot * NOTCH }
    if (!pose) continue
    out.push(...streaks(fanZone(pose, p.flip), { step, running, reduced, low }))
  }
  return out
}
