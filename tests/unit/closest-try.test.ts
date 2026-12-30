import { beforeAll, describe, expect, test } from 'vitest'
import { levels } from '../../src/levels'
import { nearMiss, type MissWhy } from '../../src/nearMiss'
import { Review } from '../../src/review'
import { createRun, initPhysics } from '../../src/sim'
import { closestLine, type Tries } from '../../src/verdict'

// After a miss, the card compares the try with the closest earlier one on the same puzzle.
type Usable = 'short' | 'short-near' | 'time'
// Typed so that a new miss reason has to be sorted here before the types check passes.
const LEFT_OUT: Record<Exclude<MissWhy, Usable>, true> = {
  tipped: true, hold: true, reached: true, high: true, low: true, 'past-near': true,
  past: true, over: true, under: true, below: true, hardly: true, away: true
}
const leftOut = Object.keys(LEFT_OUT) as MissWhy[]
// One visit: each call is a miss that got this far, in percent of its starting gap.
function visit() {
  const tries: Record<string, Tries> = {}
  return (percent: number, why: MissWhy = 'short', key = 'gali6', start = 400) =>
    closestLine(tries, key, why, { start, best: start * (1 - percent / 100) })
}
const closer = (n: number) => `<strong>Closest yet: ${n}%</strong>`

describe('the miss card compares a try with the closest one so far', () => {
  test('the first usable miss has nothing to compare with', () => {
    for (const why of ['short', 'short-near', 'time'] as const) expect(visit()(62, why)).toBe('')
  })
  test('a better try stands out and becomes the one to beat', () => {
    const miss = visit()
    miss(62)
    expect(miss(84)).toBe(closer(84))
    expect(miss(90, 'time')).toBe(closer(90))
    expect(miss(97, 'short-near')).toBe(closer(97))
    expect(miss(90)).toBe('This try 90% · closest 97%')
  })
  test('a worse try shows both, and the closest one stays', () => {
    const miss = visit()
    miss(84)
    expect(miss(62)).toBe('This try 62% · closest 84%')
    expect(miss(70)).toBe('This try 70% · closest 84%')
  })
  test('an equal try says so, going by the figure the card shows', () => {
    const miss = visit()
    miss(84)
    expect(miss(84)).toBe('Same as your closest: 84%')
    expect(miss(84.3)).toBe('Same as your closest: 84%')
    expect(miss(83.7)).toBe('Same as your closest: 84%')
  })
  test('a miss never reads as 100%', () => {
    const miss = visit()
    miss(62)
    expect(miss(99.9, 'short-near')).toBe(closer(99))
    expect(miss(99.99, 'short-near')).toBe('Same as your closest: 99%')
    expect(miss(62)).toBe('This try 62% · closest 99%')
  })
  test('another puzzle starts afresh, and going back finds the first one as it was', () => {
    const miss = visit()
    miss(84, 'short', 'gali6')
    expect(miss(62, 'short', 'rasoi3')).toBe('')
    expect(miss(70, 'short', 'rasoi3')).toBe(closer(70))
    expect(miss(50, 'short', 'gali6')).toBe('This try 50% · closest 84%')
  })
  test('a cargo that starts within 8 px of the goal has no percentage, and is not counted', () => {
    const miss = visit()
    expect(miss(50, 'short', 'gali6', 7)).toBe('')
    expect(miss(60, 'short', 'gali6', 7)).toBe('')
    expect(miss(62)).toBe('')
    expect(closestLine({}, 'gali6', 'short', undefined)).toBe('')
  })
})

describe('misses with no honest percentage', () => {
  test.each(leftOut)('%s gets no line and is never quoted or counted', why => {
    const miss = visit()
    expect(miss(10, why)).toBe('')
    expect(miss(62)).toBe('')
    expect(miss(11, why)).toBe('')
    expect(miss(50)).toBe('This try 50% · closest 62%')
    expect(miss(70)).toBe(closer(70))
  })
  test.each(leftOut)('after %s got closer, the card stays quiet until a try beats it', why => {
    const miss = visit()
    miss(62)
    miss(90, why)
    // "Closest yet: 70%" would be untrue here, and so would "closest 70%".
    expect(miss(70)).toBe('')
    expect(miss(50)).toBe('')
    expect(miss(95, 'short-near')).toBe(closer(95))
  })
  test('a try that only matches a left-out one is not called the closest, and 0% is never quoted', () => {
    const miss = visit()
    miss(62)
    miss(70, 'low')
    expect(miss(70)).toBe('')
    expect(miss(71)).toBe(closer(71))
    const stuck = visit()
    stuck(0)
    expect(stuck(0)).toBe('')
  })
  test('once the cargo has touched the goal, no shorter try is called the closest', () => {
    const miss = visit()
    miss(62)
    miss(100, 'reached')
    expect(miss(99.9, 'short-near')).toBe('')
  })
})

describe('on real runs', () => {
  beforeAll(initPhysics)
  test('the card gives a try the same figure in both of its lines', () => {
    let read = 0
    for (const id of ['gali6', 'gali8', 'rasoi3', 'rasoi4']) {
      const l = levels.find(l => l.id === id)!, { parts, joints } = l.solutions.cheap
      // The cheap fix with one joint or one part missing.
      for (const build of [...joints.map(j => ({ parts, joints: joints.filter(q => q !== j) })),
        ...parts.map(p => ({ parts: parts.filter(q => q !== p), joints: joints.filter(j => j.a !== p.id && j.b !== p.id) }))]) {
        const run = createRun(l, build), tape = new Review(run)
        let f = run.frame()
        while (f.status === 'running') f = tape.next()
        const miss = nearMiss(l, tape.all()), near = tape.progress(l.goal!)
        run.free()
        const said = miss && !(miss.why in LEFT_OUT) && /(\d+)% of the way there/.exec(miss.line)?.[1]
        if (!said) continue
        read++
        expect(closestLine({ [id]: { short: 0, other: 0 } }, id, miss.why, near), id).toBe(closer(+said))
      }
    }
    expect(read).toBeGreaterThan(5)
  })
})
