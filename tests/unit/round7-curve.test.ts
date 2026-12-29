import { beforeAll, describe, expect, test } from 'vitest'
import { levels } from '../../src/levels'
import { tips as rasoiTips } from '../../src/hints/rasoi'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, JointKind, Level } from '../../src/types'

// Round seven: Rasoi becomes the rope-and-band world. Its opener is a gentle rubber band
// instead of a third balloon lift, and a later puzzle needs a rope and a band together.
const rasoi = levels.filter(l => l.world === 'Rasoi')
const byId = (id: string) => levels.find(l => l.id === id)!
const uses = (kind: JointKind) => rasoi.filter(l => l.solutions.cheap.joints.some(j => j.kind === kind)).map(l => l.id)
const kinds = (b: Build) => [...new Set(b.parts.map(p => p.kind))].sort().join(',')
beforeAll(initPhysics)

function wins(level: Level, build: Build) {
  const run = createRun(level, build)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < level.limit) f = run.step()
    return f.status === 'success'
  } finally { run.free() }
}

describe('Rasoi opens with a rubber band, not a balloon rerun', () => {
  test('the cheapest Rasoi 1 fix has no balloon and hangs the cargo on a band', () => {
    const { cheap } = byId('rasoi1').solutions
    expect(cheap.parts.some(p => p.kind === 'balloon')).toBe(false)
    expect(cheap.joints.map(j => j.kind)).toContain('band')
  })
  test('the same build with a rope instead of the band fails, so the stretch is the idea', () => {
    const l = byId('rasoi1'), { cheap } = l.solutions
    expect(wins(l, cheap)).toBe(true)
    expect(wins(l, { ...cheap, joints: cheap.joints.map(j => j.kind === 'band' ? { ...j, kind: 'rope' as const } : j) })).toBe(false)
  })
  test('the free hint names the rubber band so a new player can find it', () => {
    expect(rasoiTips[0]).toMatch(/rubber band/i)
  })
})

describe('rope and band carry the Rasoi curve', () => {
  // Round fourteen took the band out of Rasoi 3 and 7, where it yanked a contraption nobody
  // would think of first. The band still opens Rasoi and comes back with the rope in Rasoi 5.
  test('the band is in at least two cheapest Rasoi fixes and the rope in at least two', () => {
    expect(uses('band').length, uses('band').join(',')).toBeGreaterThanOrEqual(2)
    expect(uses('rope').length, uses('rope').join(',')).toBeGreaterThanOrEqual(2)
  })
  test('Rasoi 5 combines a rope and a band, and needs both', () => {
    const l = byId('rasoi5'), { cheap } = l.solutions
    const joints = cheap.joints.map(j => j.kind)
    expect(joints).toContain('rope')
    expect(joints).toContain('band')
    expect(wins(l, cheap)).toBe(true)
    for (const kind of ['rope', 'band'] as const)
      expect(wins(l, { ...cheap, joints: cheap.joints.filter(j => j.kind !== kind) }), `without the ${kind}`).toBe(false)
  })
  test('no cheapest Rasoi fix is a balloon lift any more', () => {
    for (const l of rasoi) expect(l.solutions.cheap.parts.filter(p => p.kind === 'balloon').length, l.id).toBeLessThan(2)
  })
  test('no two puzzles in a row in Rasoi use the same set of parts in their cheapest fixes', () => {
    for (let i = 1; i < rasoi.length; i++)
      expect(kinds(rasoi[i].solutions.cheap), `${rasoi[i - 1].id} and ${rasoi[i].id}`).not.toBe(kinds(rasoi[i - 1].solutions.cheap))
  })
})
