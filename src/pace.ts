import type { Build, Frame, Level } from './types'

// Lost runs skip ahead once nothing on the board has moved for this many steps (0.75 s).
// The physics still runs every step to the end, so skipping never changes the result.
export const CALM_STEPS = 45

export function settled(a: Frame, b: Frame) {
  for (const id in b.poses) {
    const p = b.poses[id], q = a.poses[id]
    if (!q || Math.abs(p.x - q.x) > .05 || Math.abs(p.y - q.y) > .05 || Math.abs(p.angle - q.angle) > .002) return false
  }
  return true
}

// Only skip when nothing timed can still wake the board: no cooker, no fan power still to come,
// and no hold goal already counting.
export function canSkip(l: Level, b: Build, f: Frame) {
  if (!l.goal || f.step < 30) return false
  if (l.powerAfter && f.step <= l.powerAfter) return false
  if (l.goal.holdSteps && f.held > 0) return false
  return ![...l.fixtures, ...b.parts].some(p => p.kind === 'cooker')
}

// Feed frames in order; returns true on the step where skipping should start.
export function pacer(l: Level, b: Build) {
  let calm = 0, previous: Frame | undefined
  return (f: Frame) => {
    const prev = previous
    previous = f
    if (!prev || !canSkip(l, b, f)) { calm = 0; return false }
    calm = settled(prev, f) ? calm + 1 : 0
    return calm >= CALM_STEPS
  }
}
