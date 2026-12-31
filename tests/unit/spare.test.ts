import { beforeAll, describe, expect, test } from 'vitest'
import { dailies, levels } from '../../src/levels'
import { cost, JOINTS, PARTS } from '../../src/parts'
import { createRun, initPhysics } from '../../src/sim'
import { hasSpare, smaller, SPARE } from '../../src/spare'
import type { Build, Level } from '../../src/types'

// After a win the game reruns the machine without each part, then without each joint, and the card
// says when one of them wasn't needed. The physics must prove it, and every extra world is freed.
const puzzles = [...levels, ...dailies].filter(l => !l.tutorial)
const byId = (id: string) => puzzles.find(l => l.id === id)!
const at = async () => {}
beforeAll(initPhysics)

/** createRun, counting the worlds it makes and frees. */
function counted() {
  const n = { made: 0, freed: 0, most: 0 }
  const create = (l: Level, b: Build, wind: boolean) => {
    const run = createRun(l, b, wind)
    n.most = Math.max(n.most, ++n.made - n.freed)
    return { ...run, free() { n.freed++; run.free() } }
  }
  return { n, create }
}
// The same question asked plainly, one whole run after another.
function wins(l: Level, b: Build) {
  const run = createRun(l, b)
  while (run.frame().status === 'running') run.step()
  const won = run.frame().status === 'success'
  run.free()
  return won
}

describe('the machines one smaller', () => {
  test('each part goes with its own joints, then each joint goes alone, and the build is untouched', () => {
    const { obvious } = byId('gali4').solutions, before = structuredClone(obvious)
    const all = smaller(obvious)
    expect(all).toHaveLength(obvious.parts.length + obvious.joints.length)
    obvious.parts.forEach((p, i) => {
      expect(all[i].parts).toEqual(obvious.parts.filter(q => q.id !== p.id))
      expect(all[i].joints).toEqual(obvious.joints.filter(j => j.a !== p.id && j.b !== p.id))
    })
    obvious.joints.forEach((j, i) => {
      expect(all[obvious.parts.length + i]).toEqual({ parts: obvious.parts, joints: obvious.joints.filter(k => k !== j) })
    })
    for (const b of all) expect(cost(b)).toBeLessThan(cost(obvious))
    expect(obvious).toEqual(before)
  })
})

describe('the check after a win', () => {
  test.each(puzzles)('$id: says yes exactly when a smaller machine really wins, and frees every world', async l => {
    for (const b of [l.solutions.obvious, l.solutions.cheap]) {
      const { n, create } = counted()
      expect(await hasSpare(l, b, false, create, () => false, at)).toBe(smaller(b).some(x => wins(l, x)))
      expect(n.freed).toBe(n.made)
      expect(n.most).toBe(1)
    }
  }, 20000)

  test('finds the known ones: a part on Gali 1 and Daily 17, only a joint on Gali 4', async () => {
    for (const [id, gone] of [['gali1', 'crate'], ['daily17', 'fan'], ['gali4', 'hinge']] as const) {
      const l = byId(id), b = l.solutions.obvious
      expect(await hasSpare(l, b, false, createRun, () => false, at), id).toBe(true)
      const kinds = smaller(b).flatMap((x, i) => wins(l, x) ? [i < b.parts.length ? b.parts[i].kind : b.joints[i - b.parts.length].kind] : [])
      expect(new Set(kinds), id).toEqual(new Set([gone]))
    }
  })

  test('the cheapest fix of a puzzle has no spare, so the clue never doubts the ★★★ price', async () => {
    // Gali 1 and 2 are walkthroughs that ask for every joint, one of which the machine could lose.
    const spare: string[] = []
    for (const l of puzzles) if (await hasSpare(l, l.solutions.cheap, false, createRun, () => false, at)) spare.push(l.id)
    expect(spare).toEqual(['gali1', 'gali2'])
  }, 60000)

  test('stops at once when the player moves on, frees the run in hand and starts no other', async () => {
    const l = byId('gali4'), b = l.solutions.obvious
    expect(await hasSpare(l, b, false, createRun, () => false, at)).toBe(true)
    for (const leaveAt of [1, 2, 3, 5]) {
      const { n, create } = counted()
      let waits = 0
      expect(await hasSpare(l, b, false, create, () => waits >= leaveAt, async () => { waits++ })).toBe(false)
      expect(waits).toBe(leaveAt)
      expect(n.made).toBeLessThan(leaveAt + 1)
      expect(n.freed).toBe(n.made)
    }
  })

  test('says nothing when a run cannot be made or breaks half way, and still frees it', async () => {
    const l = byId('gali1'), b = l.solutions.obvious
    expect(await hasSpare(l, b, false, () => { throw new Error('no world') }, () => false, at)).toBe(false)
    const { n, create } = counted()
    const breaks = (l: Level, b: Build, wind: boolean) => ({ ...create(l, b, wind), step() { throw new Error('trap') } })
    expect(await hasSpare(l, b, false, breaks, () => false, at)).toBe(false)
    expect(n).toEqual({ made: 1, freed: 1, most: 1 })
  })

  test('waits its turn before every machine, so none of it lands on the winning frame', async () => {
    const l = byId('rasoi3'), b = l.solutions.cheap
    const { n, create } = counted(), madeAtWait: number[] = []
    await hasSpare(l, b, false, create, () => false, async () => { madeAtWait.push(n.made) })
    expect(madeAtWait[0]).toBe(0)
    for (let i = 0; i < smaller(b).length; i++) expect(madeAtWait).toContain(i)
  })
})

test('the clue is one short line that covers joints and names no part or joint', () => {
  expect(SPARE.length).toBeLessThanOrEqual(40)
  expect(SPARE).toMatch(/part or joint/)
  for (const name of [...Object.values(PARTS).map(p => p.name), ...Object.keys(PARTS), ...Object.keys(JOINTS)])
    expect(SPARE.toLowerCase(), name).not.toContain(name.toLowerCase())
})
