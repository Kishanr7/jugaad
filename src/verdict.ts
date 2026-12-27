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
