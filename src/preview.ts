import { PARTS } from './parts'
import type { Build, Frame, Level, Point, Run } from './types'

// Round ten: while building, a faint dotted line shows where the cargo goes in the first second of
// the real, deterministic run of the current build. It is a look ahead, never an answer: at most
// PREVIEW.steps steps, it stops short of the goal and it never says whether the build wins.
export const PREVIEW = {
  // One second of the 60 Hz simulation.
  steps: 60,
  // Quiet time after an edit before the look ahead runs.
  debounceMs: 150,
  // A slice runs at most this many steps and stops once it has used sliceMs, so a slow phone
  // never stalls a frame on the look ahead. Making the run is a slice of its own.
  slice: 10,
  sliceMs: 4,
  // requestIdleCallback's deadline for a slice when the page is never idle.
  idleTimeoutMs: 100,
  // Coming this close to the goal (stage pixels past the cargo's edge) ends the look ahead as if
  // it had reached it, so a line that runs out of steps can't end on the goal's doorstep either.
  goalMargin: 24,
  // The line ends this many steps before any early end (the goal, a hold, a loss), so it can't
  // tell the player that a build wins or fails without spending a try.
  trim: 10,
  // The last dots fade out towards nothing, so no end of the line reads as crisp.
  fade: 10,
  // Typical cost the 60 steps may take on a laptop, measured in Node by tests/unit/round10-ui.test.ts.
  budgetMs: 8,
  // A path shorter than this says nothing, so it isn't drawn.
  minTravel: 6
} as const
// Per-level step caps for boards where 60 steps cost more than the budget. None needed so far.
export const PREVIEW_STEPS: Record<string, number> = {}
export const previewSteps = (l: Pick<Level, 'id'>) => Math.min(PREVIEW.steps, PREVIEW_STEPS[l.id] ?? PREVIEW.steps)

export interface Path { points: Point[]; steps: number; stop: 'goal' | 'cap' | 'end' }
type Make = (l: Level, b: Build, wind: boolean) => Run

/** Does any part of the cargo's box (turned to its angle) reach into the goal rectangle, grown by margin? */
export function touchesGoal(l: Level, pose: Point & { angle: number }, margin = 0) {
  const g = l.goal
  if (!g) return false
  const item = l.fixtures.find(f => f.id === g.target)
  if (!item) return false
  const { w, h } = PARTS[item.kind]
  const c = Math.abs(Math.cos(pose.angle)), s = Math.abs(Math.sin(pose.angle))
  const hx = c * w / 2 + s * h / 2, hy = s * w / 2 + c * h / 2
  return Math.abs(pose.x - g.x) <= g.w / 2 + hx + margin && Math.abs(pose.y - g.y) <= g.h / 2 + hy + margin
}

/**
 * Walks the run one step at a time. The caller decides how many steps per call,
 * so the browser can spread the work over a few frames and drop a stale look ahead.
 */
export class Lookahead {
  readonly points: Point[] = []
  stop?: Path['stop']
  private run?: Run
  private cap: number
  constructor(readonly level: Level, build: Build, make: Make, wind = false) {
    this.cap = previewSteps(level)
    const target = level.goal?.target
    if (!target) { this.stop = 'end'; return }
    this.run = make(level, build, wind)
    const first = this.run.frame().poses[target]
    if (first) this.points.push({ x: first.x, y: first.y })
    if (!first || touchesGoal(level, first, PREVIEW.goalMargin)) this.end('goal')
  }
  get done() { return !!this.stop }
  get steps() { return this.run?.frame().step ?? 0 }
  /** Advance up to n steps. True once the look ahead has finished (and freed its run). */
  advance(n: number) {
    const target = this.level.goal?.target
    for (let i = 0; i < n && !this.stop && this.run && target; i++) {
      const f: Frame = this.run.step()
      const pose = f.poses[target]
      // Stop on the first frame the cargo comes near the goal, before drawing into it,
      // and on any end of the run, so the line can't hint at a win or a loss.
      if (!pose || f.held > 0 || f.status !== 'running' || touchesGoal(this.level, pose, PREVIEW.goalMargin)) { this.end(f.status === 'running' && pose ? 'goal' : 'end'); break }
      this.points.push({ x: pose.x, y: pose.y })
      if (f.step >= this.cap) this.end('cap')
    }
    return !!this.stop
  }
  private end(why: Path['stop']) {
    this.stop ??= why
    this.free()
  }
  free() { this.run?.free(); this.run = undefined }
  path(): Path { return { points: this.points.slice(), steps: this.points.length - 1, stop: this.stop ?? 'cap' } }
}

/** The whole look ahead at once, for tests and the e2e hook. */
export function previewPath(l: Level, b: Build, make: Make, wind = false): Path {
  const ahead = new Lookahead(l, b, make, wind)
  try { while (!ahead.advance(PREVIEW.steps)); return ahead.path() } finally { ahead.free() }
}

/**
 * The steps of the path the board may draw. An early end (the goal, a hold, a loss, the end of
 * the run) loses its last PREVIEW.trim steps; a path that ran to the cap keeps all of them.
 * points[i] is step i, and an early end at step s has points for steps 0..s-1.
 */
export function shown(path: Path): Point[] {
  if (path.stop === 'cap') return path.points.slice()
  return path.points.slice(0, Math.max(0, path.points.length - PREVIEW.trim))
}
/** The step the look ahead stopped on. */
export const stopStep = (path: Path) => path.stop === 'cap' ? path.points.length - 1 : path.points.length

export interface Dot extends Point { alpha: number }
/** The dots the board draws for a path: spaced along the shown steps, the last ones fading out. */
export function marks(path: Path): Dot[] {
  const dots = dotted(shown(path))
  const n = dots.length
  // Fade only the tail. Fading ten dots on a six-dot drop hid the entire path on phones.
  const tail = Math.max(1, Math.min(PREVIEW.fade, Math.floor(n / 3)))
  return dots.map((d, i) => ({ x: d.x, y: d.y, alpha: Math.min(1, .1 + .9 * (n - 1 - i) / tail) }))
}

/** How far the cargo moves along the path, so a still cargo draws nothing. */
export function travel(points: Point[]) {
  let far = 0
  for (const p of points) far = Math.max(far, Math.hypot(p.x - points[0].x, p.y - points[0].y))
  return far
}

/** Dots every `gap` pixels along the path, as the board draws them. */
export function dotted(points: Point[], gap = 12): Point[] {
  if (points.length < 2 || travel(points) < PREVIEW.minTravel) return []
  const out: Point[] = [points[0]]
  let left = gap
  for (let i = 1; i < points.length; i++) {
    let a = points[i - 1]
    const b = points[i]
    let d = Math.hypot(b.x - a.x, b.y - a.y)
    while (d >= left) {
      const t = left / d
      a = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
      out.push(a)
      d -= left; left = gap
    }
    left -= d
  }
  return out
}
