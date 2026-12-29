import { describe, expect, test } from 'vitest'
import { levels, dailies } from '../../src/levels'
import { cost } from '../../src/parts'
import type { Build, Level } from '../../src/types'
import { NATURAL } from './natural'

// A cart: two or more wheels or tyres hinged by their centre to the same piece.
export function isCart(level: Level, b: Build) {
  const kinds = new Map([...level.fixtures, ...b.parts].map(p => [p.id, p.kind]))
  const hubs = new Map<string, number>()
  for (const j of b.joints) if (j.kind === 'hinge')
    for (const [w, wi, other] of [[j.a, j.ai, j.b], [j.b, j.bi, j.a]] as const)
      if (wi === 0 && ['wheel', 'tyre'].includes(kinds.get(w) ?? '')) hubs.set(other, (hubs.get(other) ?? 0) + 1)
  return [...hubs.values()].some(n => n >= 2)
}
// A balloon lift: two or more balloons in the build.
export const isLift = (b: Build) => b.parts.filter(p => p.kind === 'balloon').length >= 2
const n = (l: Level) => Number(l.id.match(/\d+$/)![0])
const groups: [string, Level[]][] = [
  ...(['Gali', 'Chhat', 'Rasoi'] as const).map(w => [w, levels.filter(l => l.world === w)] as [string, Level[]]),
  ['Daily', dailies],
]

describe.each(groups)('%s variety', (_, pool) => {
  test('at most two carts and two balloon lifts, never twice in a row', () => {
    const carts = pool.map(l => isCart(l, l.solutions.cheap))
    const lifts = pool.map(l => isLift(l.solutions.cheap))
    expect(carts.filter(Boolean).length, 'carts').toBeLessThanOrEqual(2)
    expect(lifts.filter(Boolean).length, 'balloon lifts').toBeLessThanOrEqual(2)
    for (let i = 1; i < pool.length; i++) {
      expect(carts[i] && carts[i - 1], `${pool[i].id} follows a cart with a cart`).toBe(false)
      expect(lifts[i] && lifts[i - 1], `${pool[i].id} follows a lift with a lift`).toBe(false)
    }
  })
})

describe.each([...levels, ...dailies])('$id surprise and timing', level => {
  const { cheap, obvious } = level.solutions
  const daily = level.id.startsWith('daily')
  // Round twelve: a tutorial has one machine, used as both its obvious and its cheap build.
  if ((daily || n(level) >= 3) && !level.tutorial) test('the obvious build costs at least 30% more and is a different idea', () => {
    expect(cost(obvious)).toBeGreaterThanOrEqual(Math.ceil(cost(cheap) * 1.3))
    const left = obvious.parts.map(p => p.kind)
    const subset = cheap.parts.every(p => { const i = left.indexOf(p.kind); if (i < 0) return false; left.splice(i, 1); return true })
    // Round fourteen: a board in NATURAL keeps its plain cheap idea even when every dearer win
    // needs the same parts (Chhat 5's balloon). The price gap above still holds.
    if (!NATURAL[level.id]) expect(subset, 'obvious is just cheap plus extra parts').toBe(false)
  })
  test('time limit and hold time read as whole or half seconds', () => {
    expect(level.limit % 30).toBe(0)
    if (level.goal?.kind === 'hold') {
      expect(level.goal.holdSteps! % 30).toBe(0)
      expect(level.goal.holdSteps!).toBeGreaterThanOrEqual(60)
    }
  })
})
