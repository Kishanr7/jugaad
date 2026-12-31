import type { MissWhy } from './nearMiss'
import type { Score } from './progress'

// A miss says how close it came, so the next tweak has a direction.
// start is the cargo's first gap to the goal box, best the smallest gap it reached.
export function missLine(near: {start: number, best: number} | undefined, cargo: string) {
  if (!near || near.start < 8) return
  if (near.best === 0) return `The ${cargo} reached the goal but didn't stay.`
  const share = Math.round(100 * (1 - near.best / near.start))
  if (share >= 85) return `So close! The ${cargo} got ${share}% of the way.`
  if (share >= 15) return `The ${cargo} got ${share}% of the way. One more tweak?`
  return `The ${cargo} hardly moved toward the goal.`
}

// Only a cargo that stopped short has an honest percentage. One that overshot, tipped or touched the goal has none.
const SHORT = new Set<MissWhy>(['short', 'short-near', 'time'])
/** The closest tries on one puzzle this visit, in percent: those that stopped short, and all the others. */
export interface Tries { short?: number, other: number }

/** After a miss, says whether the last tweak got closer. Call it once per run: it also records the try. */
export function closestLine(tries: Record<string, Tries>, key: string, why: MissWhy, near: {start: number, best: number} | undefined) {
  if (!near || near.start < 8) return ''
  const t = tries[key] ??= { other: 0 }, share = Math.round(100 * (1 - near.best / near.start))
  if (!SHORT.has(why)) { t.other = Math.max(t.other, share); return '' }
  // A miss never reads as 100%.
  const now = Math.min(99, share), before = t.short, best = t.short = Math.max(before ?? 0, now)
  // Nothing to compare yet, or the closest try was one of the others, so no percentage here would be true.
  if (before === undefined || t.other >= best) return ''
  return now > before ? `<strong>Closest yet: ${now}%</strong>` : now < before ? `This try ${now}% · closest ${best}%` : `Same as your closest: ${best}%`
}

// What a win card says under the stars.
export function winLine(s: Score, three: number, silly: string, daily: boolean, tutorial = false) {
  // A first-steps puzzle has free hints, so its line never mentions them. Round thirteen gave it
  // star prices: a dearer win names the price of the third star.
  if (tutorial) return s.stars === 3 ? 'Solved with the cheapest parts!' : `Solved! ★★★ at ₹${three} or less: try a cheaper part.`
  const price = s.champion ? '<strong>Jugaad champion</strong> · cheaper than our best fix'
    : s.stars === 3 ? 'Best price matched'
    : s.rupees <= three ? 'Hint used, so two stars on this visit. Come back later and solve it alone for three.'
    : `★★★ at ₹${three} or less`
  const badge = s.badge ? ' · ✦ Pure Jugaad' : silly && !daily ? ` · Use the ${silly} for ✦ Pure Jugaad` : ''
  return price + badge
}
