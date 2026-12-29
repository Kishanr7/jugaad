import { beforeAll, describe, expect, test } from 'vitest'
import { levels } from '../../src/levels'
import { boardAt } from '../../src/levels/replaced'
import { tips as chhatTips } from '../../src/hints/chhat'
import { tips as galiTips } from '../../src/hints/gali'
import { tips as rasoiTips } from '../../src/hints/rasoi'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Kind, Level } from '../../src/types'

// Round eight: Gali 7, Chhat 5 and Rasoi 7 each get a cheapest fix with its own idea.
const byId = (id: string) => levels.find(l => l.id === id)!
const kinds = (b: Build) => new Set<Kind>(b.parts.map(p => p.kind))
const set = (b: Build) => [...kinds(b)].sort().join(',')
beforeAll(initPhysics)

function wins(level: Level, build: Build) {
  const run = createRun(level, build)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < level.limit) f = run.step()
    return f.status === 'success'
  } finally { run.free() }
}

// Round fourteen made the cheap fix the natural one: a plank shelf on the wall peg. The obvious
// build is the same shelf as a charpai, so the two still share no part kind.
describe('Gali 7: the fans do the holding on a shelf under the window', () => {
  test('the cheapest and obvious builds share fewer than half their part kinds', () => {
    const { cheap, obvious } = byId('gali7').solutions
    const a = kinds(cheap), b = kinds(obvious)
    const shared = [...a].filter(k => b.has(k)).length
    expect(shared * 2, `${set(cheap)} vs ${set(obvious)}`).toBeLessThan(Math.min(a.size, b.size))
  })
  test('the fans do the holding: the same cheapest build fails with the power off', () => {
    const l = byId('gali7')
    expect(l.fixtures.filter(f => f.kind === 'fan' && f.fixed).length).toBeGreaterThan(0)
    expect(wins(l, l.solutions.cheap)).toBe(true)
    expect(wins({ ...l, power: false }, l.solutions.cheap)).toBe(false)
  })
  test('the free hint names the new charpai and leaves the build to the next hint', () => {
    expect(galiTips[6]).toMatch(/charpai/i)
    expect(galiTips[6]).not.toMatch(/plank|brick|30°|45°/i)
  })
})

describe('Chhat 5: a kite, not a third bamboo slope', () => {
  test('its cheapest part set differs from Chhat 4 and Chhat 6', () => {
    const five = set(byId('chhat5').solutions.cheap)
    expect(five).not.toBe(set(byId('chhat4').solutions.cheap))
    expect(five).not.toBe(set(byId('chhat6').solutions.cheap))
  })
  test('one balloon on a rope does it, and the string is what holds it in the box', () => {
    const l = byId('chhat5'), { cheap } = l.solutions
    expect(cheap.parts.filter(p => p.kind === 'balloon')).toHaveLength(1)
    expect(cheap.joints.map(j => j.kind)).toContain('rope')
    expect(wins(l, cheap)).toBe(true)
    expect(wins(l, { ...cheap, joints: cheap.joints.filter(j => j.kind !== 'rope') })).toBe(false)
  })
  test('the free hint talks about the string without saying where to tie it', () => {
    expect(chhatTips[4]).toMatch(/string/i)
    expect(chhatTips[4]).not.toMatch(/bamboo|brick|30°|rope/i)
  })
})

// Round fourteen replaced this board (archived as rasoi7-v6) with a plain seesaw that flicks the
// ladoo into a bucket on the window sill. The rope-and-band board is pinned on its archive.
describe('Rasoi 7: the hardest rope and band puzzle so far', () => {
  const old = boardAt('rasoi7', 6)!
  test('its cheapest build uses a rope or band', () => {
    const joints = old.solutions.cheap.joints.map(j => j.kind)
    expect(joints.some(k => k === 'rope' || k === 'band')).toBe(true)
  })
  test('a band launches the ladoo, a rope hangs the bucket, and each is needed', () => {
    const l = old, { cheap } = l.solutions
    const joints = cheap.joints.map(j => j.kind)
    expect(joints).toContain('band')
    expect(joints).toContain('rope')
    expect(cheap.parts.some(p => p.kind === 'bucket')).toBe(true)
    expect(wins(l, cheap)).toBe(true)
    for (const kind of ['rope', 'band'] as const)
      expect(wins(l, { ...cheap, joints: cheap.joints.filter(j => j.kind !== kind) }), `without the ${kind}`).toBe(false)
  })
  test('the free hint names the bucket but not the joins', () => {
    expect(rasoiTips[6]).toMatch(/bucket/i)
    expect(rasoiTips[6]).not.toMatch(/rope|band/i)
  })
})

describe('every world keeps moving', () => {
  test.each(['Gali', 'Chhat', 'Rasoi'])('no two puzzles in a row in %s use the same set of parts in their cheapest fixes', world => {
    const pool = levels.filter(l => l.world === world)
    for (let i = 1; i < pool.length; i++)
      expect(set(pool[i].solutions.cheap), `${pool[i - 1].id} and ${pool[i].id}`).not.toBe(set(pool[i - 1].solutions.cheap))
  })
})
