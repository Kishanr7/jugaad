import type { Build, Frame, Level, Run } from './types'

// Round nine: the first time a puzzle opens in a visit, the board first shows what goes wrong
// with no help at all. It is the level's own physics with an empty build, played once, then
// rewound to the editor. Any tap or key skips it. It is never a try and never touches the save.
export const INTRO = {
  // 150 steps of the 60 Hz simulation: 2.5 s of real time at most.
  steps: 150,
  // A short beat on the last frame so the outcome registers before the rewind.
  holdMs: 400,
  stepMs: 1000 / 60,
  // After a stalled frame, catch up at most this many steps at once.
  catchUp: 4,
  caption: 'Without help…',
  skip: 'Tap to skip',
  skipKeys: 'Click or press a key to skip'
} as const
// Round twelve: a few clips need longer to show what goes wrong. Shuru 2's ladoo only reaches the
// gap after about three seconds, so its clip runs four (240 steps) to show it falling in.
export const INTRO_LONGER: Readonly<Record<string, number>> = { shuru2: 240 }
export const introSteps = (l: Pick<Level, 'id'>) => INTRO_LONGER[l.id] ?? INTRO.steps

export interface IntroGate {
  // Watch-only links and "Try to beat it" never replay the problem.
  replay?: string
  reduced: boolean
  // False in the e2e build unless the page asks for it, so older browser tests see the goal card at once.
  allowed: boolean
  seen: ReadonlySet<string>
  key: string
}
// Only puzzles with a goal have a "what goes wrong": sandbox never shows it.
export function wantsIntro(l: Pick<Level, 'goal'>, g: IntroGate) {
  return g.allowed && !!l.goal && !g.replay && !g.reduced && !g.seen.has(g.key)
}
export const introBuild = (): Build => ({ parts: [], joints: [] })
// A clip where nothing happens teaches nothing, so puzzles whose cargo barely moves skip it.
export const STILL_PX = 40
const moved = new Map<string, boolean>()
export function introMoves(l: Level, make: (l: Level, b: Build, wind: boolean) => Run) {
  const known = moved.get(l.id)
  if (known !== undefined) return known
  const target = l.goal?.target
  const run = make(l, introBuild(), false)
  try {
    let f = run.frame()
    const start = target ? f.poses[target] : undefined
    let far = 0
    while (f.status === 'running' && f.step < introSteps(l)) {
      f = run.step()
      const p = target ? f.poses[target] : undefined
      if (start && p) far = Math.max(far, Math.hypot(p.x - start.x, p.y - start.y))
    }
    const result = far >= STILL_PX
    moved.set(l.id, result)
    return result
  } finally { run.free() }
}

export class Intro {
  frame: Frame
  done = false
  private clock = 0
  private held = 0
  constructor(readonly run: Run, readonly steps: number = INTRO.steps) { this.frame = run.frame() }
  get over() { return this.frame.status !== 'running' || this.frame.step >= this.steps }
  /** Moves the clip on by real time. True when a new frame needs drawing. */
  advance(ms: number) {
    if (this.done) return false
    if (this.over) {
      this.held += Math.max(0, ms)
      if (this.held >= INTRO.holdMs) this.done = true
      return false
    }
    this.clock = Math.min(this.clock + Math.max(0, ms), INTRO.stepMs * INTRO.catchUp)
    const before = this.frame.step
    while (this.clock >= INTRO.stepMs - 1e-4 && !this.over) {
      this.clock -= INTRO.stepMs
      this.frame = this.run.step()
    }
    return this.frame.step !== before
  }
  free() { this.run.free() }
}

/** The clip always runs the puzzle's fixtures alone, whatever the player has saved, with no wind. */
export function startIntro(l: Level, make: (l: Level, b: Build, wind: boolean) => Run) {
  return new Intro(make(l, introBuild(), false), introSteps(l))
}

export function introCaption(host: HTMLElement) {
  host.querySelector('#intro')?.remove()
  const box = document.createElement('div')
  box.id = 'intro'
  box.className = 'intro-caption'
  box.setAttribute('role', 'status')
  const say = document.createElement('b'), skip = document.createElement('span')
  say.textContent = INTRO.caption
  skip.textContent = matchMedia('(hover:hover) and (pointer:fine)').matches ? INTRO.skipKeys : INTRO.skip
  box.append(say, skip)
  host.append(box)
  return box
}
