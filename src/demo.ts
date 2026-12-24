import { anchor, PARTS, SIN } from './parts'
import type { Editor } from './editor'
import { verbFor } from './verbs'
import type { JointKind, Kind, Level, Part, Point } from './types'

// Round ten: the first time in a visit a player places a part that acts on its own, a faint copy
// shows the action for about a second where it landed, then fades. It is drawn, never simulated:
// it only reads the editor's placement, never changing the build, physics, tries or save.
export type Demo = 'float' | 'blow' | 'kick' | 'walk' | 'roll' | 'bounce' | 'drive' | 'spin' | 'heat' | 'slow' | 'pull' | 'label'
export const DEMO = {
  ms: 1000,
  // A ghost, never a part: faint enough to read as a hint of motion.
  alpha: .42,
  // How far the ghost travels, in stage pixels.
  reach: 70
} as const

const acts: Partial<Record<Kind, Demo>> = {
  balloon: 'float', fan: 'blow', cooker: 'kick', goat: 'walk',
  wheel: 'roll', tyre: 'roll', marble: 'roll', ladoo: 'roll',
  mattress: 'bounce', charpai: 'bounce', engine: 'drive', blade: 'spin',
  stove: 'heat', umbrella: 'slow'
}
type Where = Pick<Level, 'power' | 'powerAfter'> & Partial<Pick<Level, 'stock' | 'fixtures'>>
/** Does this part act in this puzzle at all? A fan with no power has nothing to show. */
export const actsHere = (kind: Kind, l: Pick<Level, 'power' | 'powerAfter'>) => !(kind === 'fan' && !l.power && l.powerAfter === undefined) && !!acts[kind]
/** What the board knows about the part when it lands. */
export interface Placed {
  // A hinge joins it to a wheel or tyre (for the engine, which turns only what it is hinged to).
  hingedToWheel?: boolean
  // The sandbox breeze is on.
  wind?: boolean
  // Signed airflow at a placed blade, before the blade's own flip.
  airflow?: number
}
/**
 * The first-use demo for a part. `still` demos draw a fixed mark and never move, because the part
 * does nothing by itself there: a wheel rolls only when pushed, a mattress bounces only what lands
 * on it, a blade turns only in moving air, an engine turns only a hinged wheel, and a fan in a
 * puzzle whose power comes on later stays still until then. `words` say when it acts.
 */
export interface DemoPlan { d: Demo, still: boolean, words: string }
export function demoFor(kind: Kind, l: Where, at: Placed = {}): DemoPlan | undefined {
  if (!actsHere(kind, l)) return
  const d = acts[kind]!
  const words = verbFor(kind, l)
  switch (d) {
    case 'roll': return { d, still: true, words: 'rolls when pushed' }
    case 'bounce': return { d, still: true, words }
    case 'blow': return { d, still: !l.power, words }
    case 'drive': return at.hingedToWheel ? { d, still: false, words } : { d: 'label', still: true, words: 'drives a hinged wheel' }
    case 'spin': {
      if (at.airflow !== undefined) return { d, still: Math.abs(at.airflow) < 1e-9, words }
      const fan = (l.stock?.fan ?? 0) > 0 || !!l.fixtures?.some(f => f.kind === 'fan')
      return { d, still: !(at.wind || fan && (l.power || l.powerAfter !== undefined)), words }
    }
    default: return { d, still: false, words }
  }
}
export function jointDemo(kind: JointKind, length = Infinity): DemoPlan | undefined {
  if (kind !== 'band') return
  // The spring's minimum rest length is 32 px. A shorter span starts compressed.
  if (length <= 32) return { d: 'label', still: true, words: 'pulls when stretched' }
  return { d: 'pull', still: false, words: 'pulls together' }
}

// A band has no direction. Draw the arrows above it regardless of which dot was tapped first.
export function bandGuide(a: Point, b: Point) {
  const [left,right] = a.x < b.x || (a.x === b.x && a.y <= b.y) ? [a,b] : [b,a]
  const angle = Math.atan2(right.y - left.y, right.x - left.x)
  // The label can sit on either side if a toast blocks the space below the arrows.
  return { angle, clearance: Math.hypot(70, 20) + 8 }
}

// Match blow() and breeze() at placement. A flipped fan reverses both reach and torque.
function bladeAirflow(blade: Part, items: Part[], power: boolean, wind: boolean) {
  let flow = wind ? 3 : 0
  if (power) for (const f of items) {
    if (f.kind !== 'fan') continue
    const dx = blade.x - f.x, dy = blade.y - f.y
    const c = SIN[(f.rot + 6) % 24], s = SIN[f.rot], sign = f.flip ? -1 : 1
    const reach = sign * (dx * c + dy * s)
    if (reach > 0 && reach < 520 && Math.abs(dy * c - dx * s) <= 46 + .35 * reach)
      flow += sign * 24 * (1 - reach / 520)
  }
  return flow
}

/** Once per part kind (and per stretchy joint) per visit. The set lives as long as the page. */
export class FirstUse {
  private seen = new Set<string>()
  want(kind: Kind, l: Where, at: Placed = {}) {
    const d = demoFor(kind, l, at)
    if (!d || this.seen.has(kind)) return
    // A loose engine's label leaves its one drive demo available for a later hinge.
    const key = kind === 'engine' && d.d === 'label' ? 'engine:label' : kind
    if (this.seen.has(key)) return
    this.seen.add(key)
    return d
  }
  wantJoint(kind: JointKind, length?: number) {
    const d = jointDemo(kind, length)
    if (!d || this.seen.has('joint:' + kind)) return
    this.seen.add('joint:' + kind)
    return d
  }
  has(key: string) { return this.seen.has(key) || this.seen.has(key + ':label') }

  forEdit(e: Editor, placed: boolean, wind: boolean) {
    const before = e.past.at(-1), p = e.part
    // Direct joint edits reuse the parts array. Loading a build replaces it and clears selection.
    if (!before || e.future.length || (!p && before.parts !== e.build.parts)) return
    const items = e.items
    if (!this.seen.has('engine') || !this.seen.has('joint:band')) {
      const old = new Set(before.joints)
      for (const j of e.build.joints) {
        if (old.has(j) || (j.kind !== 'hinge' && j.kind !== 'band')) continue
        // Flipping a part rewrites anchor indices on its existing joints.
        if (before.parts !== e.build.parts && before.joints.some(q => q.a === j.a && q.b === j.b && q.kind === j.kind)) continue
        const a = items.find(q => q.id === j.a)!, b = items.find(q => q.id === j.b)!
        if (j.kind === 'band') {
          const start = anchor(a, j.ai), end = anchor(b, j.bi)
          const d = this.wantJoint(j.kind, Math.hypot(end.x - start.x, end.y - start.y))
          if (d) return { d, start, end }
        } else {
          const [motor, rim] = a.kind === 'engine' ? [a, b] : [b, a]
          if (motor.kind !== 'engine' || (rim.kind !== 'wheel' && rim.kind !== 'tyre')) continue
          const d = this.want('engine', e.level, { hingedToWheel: true })
          if (d) {
            // This wheel's first action is the powered turn, not a second roll demo later.
            if (placed && p === rim) this.seen.add(rim.kind)
            // The rim sets the arc's centre and radius. The engine sets its direction.
            return { d, p: { ...rim, flip: motor.flip } }
          }
        }
      }
    }
    if (!placed || !p) return
    const airflow = p.kind === 'blade' ? bladeAirflow(p, items, e.level.power, wind) : undefined
    const d = this.want(p.kind, e.level, { airflow })
    if (d) return { d, p: airflow !== undefined && airflow < 0 ? { ...p, flip: !p.flip } : p }
  }
}

export interface Arrow { x: number, y: number, dx: number, dy: number, alpha: number }
export interface DemoPose {
  // Offset and turn of the faint copy from where the part sits, or none.
  ghost?: { dx: number, dy: number, angle: number, alpha: number }
  // Arrows from (x, y) along (dx, dy), relative to the part's centre.
  arrows: Arrow[]
  // Small puffs of air or heat, relative to the part's centre.
  puffs?: (Point & { r: number, alpha: number })[]
  // A turning arrow round the centre: start angle and sweep, radians, clockwise positive.
  arc?: { r: number, from: number, sweep: number, alpha: number }
}
const ease = (t: number) => t * t * (3 - 2 * t)
// In and out: full strength in the middle of the second, gone at both ends.
const fade = (t: number) => Math.min(1, t * 6, (1 - t) * 4)
const turn = (rot: number, x: number, y: number): Point => {
  const c = SIN[(rot + 6) % 24], s = SIN[rot]
  return { x: x * c - y * s, y: x * s + y * c }
}
/**
 * The demo's look at time t (0..1). `still` holds every mark in place (no moving copy); `steady`
 * also skips the fade in and out, for reduced motion. Roll, bounce and label never move.
 */
export function demoPose(d: Demo, p: Pick<Part, 'kind' | 'rot' | 'flip'>, t: number, still = false, steady = still): DemoPose {
  const k = still ? .6 : ease(Math.max(0, Math.min(1, t)))
  const a = steady ? 1 : fade(t)
  const { w, h } = PARTS[p.kind]
  const r = DEMO.reach
  const side = p.flip ? -1 : 1
  const g = (dx: number, dy: number, angle = 0) => still ? undefined : { dx, dy, angle, alpha: DEMO.alpha * a }
  switch (d) {
    case 'float': return { ghost: g(0, -r * k), arrows: [{ x: 0, y: -h / 2 - 6, dx: 0, dy: -44, alpha: a }] }
    case 'heat': {
      const puffs = [0, 1, 2].map(i => ({ x: (i - 1) * 22, y: -h / 2 - 10 - ((k + i / 3) % 1) * 70, r: 5, alpha: a * .7 }))
      return { puffs, arrows: [{ x: 0, y: -h / 2 - 8, dx: 0, dy: -60, alpha: a }] }
    }
    case 'slow': return { ghost: g(0, r * .4 * k), arrows: [{ x: 0, y: h / 2 + 6, dx: 0, dy: 26, alpha: a }] }
    case 'blow': {
      // The sim blows along the fan's facing, reversed by a flip.
      const dir = turn(p.rot, side, 0), from = turn(p.rot, side * (w / 2 + 6), 0)
      const puffs = [0, 1, 2].map(i => {
        const f = (k + i / 3) % 1
        return { x: from.x + dir.x * f * 120, y: from.y + dir.y * f * 120, r: 4 + f * 6, alpha: a * (1 - f * .6) }
      })
      return { puffs, arrows: [{ x: from.x, y: from.y, dx: dir.x * 70, dy: dir.y * 70, alpha: a }] }
    }
    case 'kick': {
      // Thrust goes towards the lid: up when upright, whatever the flip.
      const dir = turn(p.rot, 0, -1), from = turn(p.rot, 0, -h / 2 - 6)
      const hop = still ? 0 : Math.sin(Math.PI * k) * 40
      return { ghost: g(dir.x * hop, dir.y * hop), arrows: [{ x: from.x, y: from.y, dx: dir.x * 50, dy: dir.y * 50, alpha: a }] }
    }
    case 'walk': return { ghost: g(side * r * k, 0), arrows: [{ x: side * (w / 2 + 6), y: 0, dx: side * 50, dy: 0, alpha: a }] }
    // A round part rolls only when something pushes it or the ground slopes: a fixed curved arrow
    // over its top says which way it can turn, and nothing moves.
    case 'roll': return { arrows: [], arc: { r: Math.max(w, h) / 2 + 8, from: -Math.PI * .85, sweep: Math.PI * .6, alpha: a } }
    // A bed bounces what lands on it: a short fixed arrow down onto its face and one back up.
    case 'bounce': {
      const face = -h / 2 - 16
      const down = turn(p.rot, 0, 22)
      return { arrows: [
        { ...turn(p.rot, -12, face - 22), dx: down.x, dy: down.y, alpha: a },
        { ...turn(p.rot, 12, face), dx: -down.x, dy: -down.y, alpha: a }
      ] }
    }
    // The words alone: nothing on the board would be true without another part.
    case 'label': return { arrows: [] }
    case 'drive': case 'spin': {
      // The motor spins clockwise on screen (flip reverses). The blade turns the same way in a fan.
      const sweep = side * Math.PI * (still ? .9 : .5 + k * 1.2)
      return { arrows: [], arc: { r: Math.max(w, h) / 2 + 8, from: -Math.PI / 2 + (still ? 0 : side * k * 1.5), sweep, alpha: a } }
    }
    case 'pull': {
      // Keep the arrows parallel to the band, clear of the link and its centre pin.
      const gap = 44 - 26 * k
      return { arrows: [{ x: -gap - 26, y: -20, dx: 26, dy: 0, alpha: a }, { x: gap + 26, y: -20, dx: -26, dy: 0, alpha: a }] }
    }
  }
}
