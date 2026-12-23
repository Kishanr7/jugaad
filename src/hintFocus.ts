import { anchor, PARTS } from './parts'
import { actsHere } from './demo'
import type { Kind, Level, Part, Point } from './types'

// Round ten: the free first hint also points at the board for a moment: the one tray part and the
// one spot that matter most for the cheapest fix. It never draws the build (that's the sketch,
// which caps the stars), so it costs nothing.
export const HINT_FOCUS = {
  ms: 2600,
  // Ring radius bounds on the board, in stage pixels. Wide enough to name an area, not a spot.
  minRadius: 70,
  maxRadius: 110,
  // How far the ring's centre sits from the exact spot, so the ring never pinpoints it.
  offset: [24, 36]
} as const

// `at` is the ring's centre; `spot` is the place in the cheapest build, always inside the ring.
export interface Focus { kind: Kind | 'joins'; at: Point; spot: Point; radius: number; part?: string }

// A small stable number from the puzzle's id, so the ring sits the same way every visit.
const seed = (id: string) => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
const inside = (p: Point) => p.x >= 30 && p.x <= 1170 && p.y >= 30 && p.y <= 540
/** The ring round a spot: its centre a set distance off the spot, its radius wide enough to hold it. */
export function areaAround(id: string, spot: Point, size: number) {
  const h = seed(id), [near, far] = HINT_FOCUS.offset
  const dist = near + h % (far - near + 1)
  const radius = Math.min(HINT_FOCUS.maxRadius, Math.max(HINT_FOCUS.minRadius, size + dist * .5))
  // Try four turns of the puzzle's own angle and keep the first centre that stays on the board.
  const start = (h >>> 8) % 360 * Math.PI / 180
  for (let i = 0; i < 4; i++) {
    const a = start + i * Math.PI / 2
    const at = { x: spot.x + Math.cos(a) * dist, y: spot.y + Math.sin(a) * dist }
    if (inside(at)) return { at, radius }
  }
  return { at: onBoard({ x: spot.x + Math.cos(start) * dist, y: spot.y + Math.sin(start) * dist }), radius }
}

// Where derivation from the cheap build picks the wrong piece for the first hint's idea.
// Each names a part id in that level's solutions.cheap.
export const FOCUS_OVERRIDES: Record<string, string> = {
  // "Give the goat a clear run": the goat, not the pole under the cupboard.
  gali4: 'g',
  // "A table fan can push more than a cup": the fan, not the cart's pole.
  gali5: 'f',
  // "Use the brick as a pivot": the plank hinged on the brick, not the one nailed to the kancha.
  gali6: 'p1',
  // "What if the breeze did the holding?": the plank stood upright beside the falling chai.
  gali7: 'p4',
  // "Put the fan on the little shelf": the fan's spot, not the balloon on the lid.
  chhat2: 'push',
  // "The crate needs a long lever": the pole hinged on the hub.
  chhat7: 'p1',
  // "Give the crate a wheel at each end": a wheel, not the balloon.
  chhat8: 'p2',
  // "Try a hinged ski up front": the belan ski, not the deck.
  rasoi4: 'p3',
  // "Something stretchy pulling from the other side": the upright pole that holds the band.
  rasoi5: 'p3',
  // "A fan can push a light sled": the fan.
  rasoi8: 'p5'
}

const onBoard = (p: Point) => ({ x: Math.min(1170, Math.max(30, p.x)), y: Math.min(540, Math.max(30, p.y)) })
// About the part's own half size: the ring grows with big parts.
const ring = (p: Part) => Math.max(PARTS[p.kind].w, PARTS[p.kind].h) * .62

/** The one tray part and board spot for the free hint, from the cheapest known build. */
export function hintFocus(l: Level): Focus | undefined {
  const g = l.goal
  if (!g) return
  const plan = l.solutions.cheap
  const stocked = plan.parts.filter(p => (l.stock[p.kind] ?? 0) > 0)
  const chosen = FOCUS_OVERRIDES[l.id]
  let best = stocked.find(p => p.id === chosen)
  if (!best && stocked.length) {
    // Joined to the cargo first, then a part that acts by itself, then the busiest joint hub, then the first placed.
    const score = (p: Part) => {
      const links = plan.joints.filter(j => j.a === p.id || j.b === p.id)
      return (links.some(j => j.a === g.target || j.b === g.target) ? 4 : 0)
        + (actsHere(p.kind, l) && p.kind !== 'wheel' && p.kind !== 'tyre' ? 2 : 0) + links.length * .5
    }
    best = stocked.reduce((a, b) => score(b) > score(a) ? b : a)
  }
  if (best) {
    const spot = onBoard(best)
    return { kind: best.kind, spot, ...areaAround(l.id, spot, ring(best)), part: best.id }
  }
  // A build of joints alone: point at the Joins card and the joint's end on the cargo, or its first end.
  const j = plan.joints.find(j => j.a === g.target || j.b === g.target) ?? plan.joints[0]
  if (!j) return
  const all = new Map([...l.fixtures, ...plan.parts].map(p => [p.id, p]))
  const [id, i] = j.a === g.target ? [j.a, j.ai] : [j.b, j.bi]
  const at = all.get(id) ? anchor(all.get(id)!, i) : { x: g.x, y: g.y }
  const spot = onBoard(at)
  return { kind: 'joins', spot, ...areaAround(l.id, spot, 0) }
}

/**
 * When the free hint may point. The hint dialog arms it, and it points once that dialog closes.
 * A dialog's close event arrives a task late, so a result card closed by Reset can report its close
 * after the hint has already opened in the same dialog: that close is ignored while it is open.
 */
export class HintArm {
  private id = ''
  arm(id: string) { this.id = id }
  disarm() { this.id = '' }
  get armed() { return this.id }
  /** The dialog's close event. Returns the puzzle to point at, once. */
  closed(stillOpen: boolean) {
    if (!this.id || stillOpen) return ''
    const id = this.id
    this.id = ''
    return id
  }
}
