import type { Mark } from '../art/reactions'
import { PARTS } from '../parts'
import type { Goal, Kind, Pose } from '../types'

// Round thirteen: a hold goal's timer, drawn as a ring round the cargo that fills from the
// simulation's own count (frame.held of goal.holdSteps). The goal badge's bar reads the same
// share, so the two always agree. It only reads frames: the verdict never sees it.
export const HOLD = Object.freeze({
  /** Sim steps a broken hold's red ring takes to fade. */
  breakSteps: 26,
  /** Gap between the cargo's edge and the ring. */
  gap: 12,
})

/** Does this goal need the cargo kept in place for a while? */
export const holds = (g: Goal | null | undefined) => !!g && (g.holdSteps ?? 1) > 1
/** The share of the hold done, 0 to 1, as both the ring and the badge's bar show it. */
export function holdShare(held: number, holdSteps?: number) {
  const need = holdSteps ?? 1
  return Math.max(0, Math.min(1, held / need))
}

/** What the clock adds for a goal with a hold to count. Most goals, and one-step holds, have none. */
export const holdClock = (g: Goal | null | undefined, held: number) =>
  holds(g) ? ` · Hold ${(held / 60).toFixed(1)} / ${g!.holdSteps! / 60} s` : ''

export interface HoldView { share: number; broken?: { share: number; fade: number } }

/** Notices a hold that was going and stopped, so the ring can show it reset. */
export class HoldTracker {
  private last?: { step: number; held: number }
  private broke?: { step: number; share: number }
  reset() { this.last = this.broke = undefined }
  update(step: number, held: number, holdSteps?: number): HoldView {
    const prev = this.last
    if (prev && step > prev.step && step - prev.step <= 5) {
      if (held === 0 && prev.held > 0) this.broke = { step, share: holdShare(prev.held, holdSteps) }
    } else if (!prev || step !== prev.step) this.broke = undefined
    this.last = { step, held }
    if (held > 0) this.broke = undefined
    const fade = this.broke ? 1 - (step - this.broke.step) / HOLD.breakSteps : 0
    if (fade <= 0) this.broke = undefined
    return { share: holdShare(held, holdSteps), broken: this.broke && { share: this.broke.share, fade } }
  }
}

const ink = '#402319', cream = '#fff3cf', gold = '#ffbd25', teal = '#087269', red = '#e0442a'
const top = -Math.PI / 2

/** The ring round the cargo: an ink track, a marigold fill clockwise from the top, teal when done. */
export function holdMarks(kind: Kind, pose: Pose, view: HoldView): Mark[] {
  if (view.share <= 0 && !view.broken) return []
  const { w, h } = PARTS[kind]
  const r = Math.hypot(w, h) / 2 + HOLD.gap
  const marks: Mark[] = [
    { d: 'arc', x: pose.x, y: pose.y, r, from: 0, to: Math.PI * 2, stroke: ink, width: 7, alpha: .4 },
    { d: 'arc', x: pose.x, y: pose.y, r, from: 0, to: Math.PI * 2, stroke: cream, width: 3, alpha: .55 },
  ]
  if (view.share > 0) {
    marks.push({ d: 'arc', x: pose.x, y: pose.y, r, from: top, to: top + Math.PI * 2 * view.share, stroke: view.share >= 1 ? teal : gold, width: 4.5 })
  }
  if (view.broken) {
    const { share, fade } = view.broken
    // The lost part of the hold drops away in red, a little wider each step, then is gone.
    marks.push({ d: 'arc', x: pose.x, y: pose.y, r: r + 7 * (1 - fade), from: top, to: top + Math.PI * 2 * Math.max(.04, share), stroke: red, width: 4, alpha: fade })
  }
  return marks
}
