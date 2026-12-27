import type { Frame, Goal, Level, Pose, Run } from './types'
import { TILT } from './fx/tilt'

// Round thirteen: let the player see the cargo arrive. Near the goal the board plays at half
// speed, and after a win it keeps drawing about a second more of the same run so the cargo is
// seen landing before the action replay and the stamp. Both only change what is drawn and when:
// the run takes the same steps, the verdict is the frame that ended it, and the tape, the tries,
// the stars, the save and every link only ever see recorded frames up to that one.
export const SETTLE = Object.freeze({
  /** Slow motion starts this close to the goal box, in stage px. */
  near: 60,
  /** Display speed near the goal. */
  rate: .5,
  /** Only while the cargo is moving at least this fast, in px per second: a held cargo plays at full speed. */
  moving: 40,
  /** At most this many sim steps of slow motion per run, so a long hover never drags. */
  budget: 90,
  /** Real ms to ramp between speeds, so the change reads as a lean, not a jolt. */
  ease: 100,
  /** Sim steps drawn after the win, at most. */
  steps: 60,
  /** The beat ends early once the cargo has been still this many steps... */
  rest: 12,
  /** ...below this speed, in px per second. */
  restSpeed: 18,
  /** The settled board holds this long, in real ms, before the replay or the stamp. */
  hold: 280,
})

/** How far a point is outside the goal box, in stage px (0 inside). */
export function goalGap(g: Goal, p: { x: number, y: number }) {
  return Math.hypot(Math.max(0, Math.abs(p.x - g.x) - g.w / 2), Math.max(0, Math.abs(p.y - g.y) - g.h / 2))
}
const speed = (a: Pose | undefined, b: Pose | undefined, steps: number) =>
  a && b && steps > 0 ? Math.hypot(b.x - a.x, b.y - a.y) / steps * 60 : 0

/**
 * Display speed for a run. It reads frames and answers a rate; it holds no run and steps nothing.
 * The loop divides its real-time quantum by the rate, so the same steps simply take longer to show.
 */
export class SlowMo {
  rate = 1
  /** Sim steps shown below full speed so far this run. */
  spent = 0
  private lastStep = -1
  reset() { this.rate = 1; this.spent = 0; this.lastStep = -1 }
  /** The speed the board wants for this frame: half near the goal while the cargo moves. */
  target(level: Level, f: Frame, before: Frame | undefined) {
    const g = level.goal
    if (!g || f.status !== 'running' || this.spent >= SETTLE.budget) return 1
    const p = f.poses[g.target], q = before?.poses[g.target]
    if (!p || goalGap(g, p) > SETTLE.near) return 1
    return speed(q, p, f.step - (before?.step ?? f.step)) >= SETTLE.moving ? SETTLE.rate : 1
  }
  /** Ease toward the target over real `ms`, count the slow steps, and answer the rate to use now. */
  update(level: Level, f: Frame, before: Frame | undefined, ms: number, allowed: boolean) {
    const want = allowed ? this.target(level, f, before) : 1
    if (!allowed) this.rate = 1
    else {
      // A straight ramp: from full to half speed in SETTLE.ease ms, so it lands before the cargo does.
      const most = (1 - SETTLE.rate) * Math.max(0, ms) / SETTLE.ease
      this.rate += Math.max(-most, Math.min(most, want - this.rate))
    }
    if (this.lastStep >= 0 && f.step > this.lastStep && this.rate < .99) this.spent += f.step - this.lastStep
    this.lastStep = f.step
    return this.rate
  }
}

/** A run that keeps its outcome: once it ends, frame() and step() keep answering that frame. */
export interface Outcome extends Run {
  /** After a win, one more step of the same world, for display only. Undefined once it may not go on. */
  settle(): Frame | undefined
  /** Steps taken after the outcome. */
  readonly extra: number
}
export function keepOutcome(inner: Run, most = SETTLE.steps): Outcome {
  let kept: Frame | undefined = inner.frame().status !== 'running' ? inner.frame() : undefined
  let extra = 0
  return {
    frame: () => kept ?? inner.frame(),
    step() {
      if (kept) return kept
      const f = inner.step()
      if (f.status !== 'running') kept = f
      return f
    },
    free: () => inner.free(),
    settle() {
      if (!kept || kept.status !== 'success' || extra >= most) return undefined
      extra++
      return inner.step()
    },
    get extra() { return extra },
  }
}

const inBox = (g: Goal, p: Pose) => Math.abs(p.x - g.x) <= g.w / 2 && Math.abs(p.y - g.y) <= g.h / 2
const tipped = (p: Pose) => Math.abs(p.angle) > TILT.limit * Math.PI / 180

/**
 * The settle beat after a win: draws further frames of the same run at full speed until the cargo
 * rests (or a second passes), then holds. A box goal's beat stops on its last frame in the box, so
 * a cargo that would bounce back out is not shown doing so after the board said it had arrived.
 */
export class SettleBeat {
  elapsed = 0
  done = false
  /** The frame to draw now: the win, then each settle frame. */
  shown: Frame
  readonly frames: Frame[] = []
  private clock = 0
  private still = 0
  private rolling = true
  private heldFor = 0
  constructor(private more: () => Frame | undefined, private goal: Goal, win: Frame) { this.shown = win }
  advance(ms: number) {
    if (this.done) return this.shown
    this.elapsed += Math.max(0, ms)
    if (this.rolling) {
      this.clock += Math.max(0, ms)
      while (this.rolling && this.clock >= 1000 / 60) {
        this.clock -= 1000 / 60
        const f = this.more()
        const p = f?.poses[this.goal.target]
        const box = this.goal.kind !== 'bell' && this.goal.kind !== 'switch'
        if (!f || !p || (box && !inBox(this.goal, p)) || (this.goal.kind === 'carry' && tipped(p))) { this.rolling = false; break }
        const q = this.shown.poses[this.goal.target]
        this.still = speed(q, p, f.step - this.shown.step) < SETTLE.restSpeed ? this.still + 1 : 0
        this.frames.push(f)
        this.shown = f
        if (this.still >= SETTLE.rest) this.rolling = false
      }
    } else {
      this.heldFor += Math.max(0, ms)
      if (this.heldFor >= SETTLE.hold) this.done = true
    }
    return this.shown
  }
}
