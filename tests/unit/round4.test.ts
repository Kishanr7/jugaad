import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test } from 'vitest'
import { dailies, levels } from '../../src/levels'
import { pacer } from '../../src/pace'
import { cost } from '../../src/parts'
import { bands, score } from '../../src/progress'
import { Review } from '../../src/review'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Level } from '../../src/types'
import { missLine, winLine } from '../../src/verdict'

const src = (f: string) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
const all = [...levels, ...dailies].filter(l => l.goal)
beforeAll(initPhysics)

// Run a build to its end, feeding every frame to the skip-ahead pacer like the game loop does.
function race(l: Level, b: Build) {
  const run = createRun(l, b), pace = pacer(l, b), tape = new Review(run)
  let f = run.frame(), skipAt = 0
  while (f.status === 'running' && f.step < l.limit) {
    f = tape.next()
    if (!skipAt && pace(f)) skipAt = f.step
  }
  return { status: f.status, skipAt, tape }
}

describe('stars are visible and fair', () => {
  test('three stars for the cheapest fix, two for the natural fix, on every puzzle', () => {
    for (const l of all) {
      const { three, two } = bands(l)
      expect(three, l.id).toBe(cost(l.solutions.cheap))
      expect(two, l.id).toBeGreaterThanOrEqual(cost(l.solutions.obvious))
      expect(score(l, l.solutions.cheap).stars, l.id).toBe(3)
      expect(score(l, l.solutions.obvious).stars, l.id).toBeGreaterThanOrEqual(2)
    }
  })
  test('a win after the specific hint or the sketch counts for two stars at most and is never champion', () => {
    for (const l of all) {
      const s = score(l, l.solutions.cheap, true)
      // Round twelve: a first-steps puzzle's hints are part of the lesson and cap nothing.
      expect(s.stars, l.id).toBe(l.tutorial ? 3 : 2)
      expect(s.champion, l.id).toBe(false)
    }
    expect(src('workshop.ts')).toContain('The next hint and the sketch cap this puzzle at ★★ on this visit.')
    // The cap is set by both the specific hint and the sketch, kept for the visit, and not cleared by a win.
    expect(src('main.ts')).toMatch(/case 'more-hint':case 'sketch':\n\s*if\(level\.goal&&!today\)sketched\.add\(key\)/)
    expect(src('main.ts')).not.toMatch(/sketched\.delete/)
  })
  test('the cost bar marks the star prices and the goal card names the three-star price', () => {
    const w = src('workshop.ts')
    expect(w).toMatch(/bands\(l\)/)
    expect(w).toMatch(/tick\.style\.setProperty\('--at'/)
    expect(w).toMatch(/★★★ at ₹\$\{three\} or less/)
    // Round thirteen: the target is held back (hidden) until the first run where starsAfterRun asks.
    expect(src('views.ts')).toMatch(/<em class="star-target"[^>]*>★★★ at ₹\$\{bands\(l\)\.three\} or less<\/em>/)
  })
  test('the win line never offers a target the player already reached', () => {
    const base = { rupees: 30, count: 2, badge: false, champion: false }
    expect(winLine({ ...base, stars: 3 }, 30, 'goat', false)).not.toContain('★★★ at')
    expect(winLine({ ...base, stars: 3, champion: true, rupees: 25 }, 30, 'goat', false)).toContain('Jugaad champion')
    expect(winLine({ ...base, stars: 2, rupees: 40 }, 30, 'goat', false)).toContain('★★★ at ₹30 or less')
    expect(winLine({ ...base, stars: 2 }, 30, 'goat', false)).toContain('Hint used')
    expect(winLine({ ...base, stars: 1, rupees: 90 }, 30, 'goat', false)).toContain('Use the goat for ✦ Pure Jugaad')
    expect(winLine({ ...base, stars: 1, rupees: 90, badge: true }, 30, 'goat', false)).toContain('· ✦ Pure Jugaad')
  })
})

describe('misses end sooner and say how close they came', () => {
  test('skipping ahead never starts before a win, on any reference build', () => {
    for (const l of all) for (const which of ['cheap', 'obvious'] as const) {
      const r = race(l, l.solutions[which])
      expect(r.status, `${l.id} ${which}`).toBe('success')
      expect(r.skipAt, `${l.id} ${which} skipped at step ${r.skipAt}`).toBe(0)
    }
  })
  test('an empty board skips ahead on most puzzles and the result is still a miss', () => {
    let skipped = 0, saved = 0
    for (const l of all) {
      const r = race(l, { parts: [], joints: [] })
      expect(r.status, l.id).not.toBe('success')
      if (r.skipAt) { skipped++; saved += l.limit - r.skipAt }
    }
    expect(skipped).toBeGreaterThanOrEqual(Math.ceil(all.length / 2))
    expect(saved / 60).toBeGreaterThan(30)
  })
  test('one balloon under the Chhat 1 brick skips ahead and says the brick hardly moved', () => {
    const l = levels.find(l => l.id === 'chhat1')!
    const p = l.solutions.cheap.parts.find(p => p.kind === 'balloon')!
    const j = l.solutions.cheap.joints.find(j => j.a === p.id || j.b === p.id)!
    const r = race(l, { parts: [p], joints: [j] })
    expect(r.status).toBe('failure')
    expect(r.skipAt).toBeGreaterThan(0)
    expect(r.skipAt).toBeLessThan(l.limit - 60)
    expect(missLine(r.tape.progress(l.goal!), 'brick')).toBe('The brick hardly moved toward the goal.')
  })
  test('miss lines by distance', () => {
    expect(missLine({ start: 400, best: 20 }, 'ladoo')).toBe('So close! The ladoo got 95% of the way.')
    expect(missLine({ start: 400, best: 200 }, 'ladoo')).toBe('The ladoo got 50% of the way. One more tweak?')
    expect(missLine({ start: 400, best: 390 }, 'ladoo')).toBe('The ladoo hardly moved toward the goal.')
    expect(missLine({ start: 3, best: 3 }, 'ladoo')).toBeUndefined()
    expect(missLine({ start: 400, best: 0 }, 'ladoo')).toBe("The ladoo reached the goal but didn't stay.")
  })
})

describe('the goal card stays clear of the goal', () => {
  test('the card tries the top, the bottom and both sides and keeps the first spot clear of the goal', () => {
    expect(src('main.ts')).toMatch(/for\(const spot of \['top','low','left','right'\]\)/)
    const css = src('guide.css')
    for (const spot of ['low', 'left', 'right']) expect(css).toContain(`#goal-card[data-spot=${spot}]`)
  })
})

describe('the win feels like a win', () => {
  test('stars pop in one at a time with a rising pluck, and a world can be completed', () => {
    const main = src('main.ts'), css = src('guide.css')
    expect(main).toMatch(/audio\.stars\(s\.stars\)/)
    expect(src('audio.ts')).toMatch(/stars\(count:number\)/)
    expect(css).toMatch(/\.stars\.pop b\.on\{[^}]*animation:star-pop/)
    expect(css).toMatch(/prefers-reduced-motion:reduce\)\{\.result \.stars\.pop b\.on\{animation:none\}/)
    expect(main).toMatch(/complete! All \$\{/)
    expect(main).toMatch(/navigator\.vibrate\?\.\(/)
  })
})

describe('small fixes', () => {
  test('after a run, focus lands on the next sensible action, and reopening results does not replay the stars', () => {
    const main = src('main.ts')
    expect(main).toContain(".actions button'))?.focus()")
    expect(main).toContain("[data-do=daily-share]")
    expect(main).toMatch(/if\(ok&&celebrate\)audio\.stars/)
  })
  test('the Pure Jugaad part is marked in the tray', () => {
    expect(src('views.ts')).toMatch(/Use it in a win for ✦ Pure Jugaad/)
  })
  test('hints talk in degrees, like the rotate badge', () => {
    for (const f of ['hints/gali.ts', 'hints/chhat.ts', 'hints/rasoi.ts', 'clues.ts']) expect(src(f), f).not.toMatch(/\b(click|clicks|notch|notches)\b/)
  })
  test('every neighbour line is used once', () => {
    const lines = [...src('neighbours.ts').matchAll(/^\s*'([^']+)',?$/gm)].map(m => m[1])
    expect(lines.length).toBeGreaterThan(20)
    expect(new Set(lines).size).toBe(lines.length)
  })
  test('the options panel says 1 part, not 1 parts', () => {
    expect(src('main.ts')).toMatch(/best\.count===1\?"part":"parts"/)
  })
})
