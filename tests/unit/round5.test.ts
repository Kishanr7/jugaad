import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test } from 'vitest'
import { levels } from '../../src/levels'
import { pieceTip } from '../../src/guide'
import { tips as galiTips } from '../../src/hints/gali'
import { tips as rasoiTips } from '../../src/hints/rasoi'
import { cost } from '../../src/parts'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Level } from '../../src/types'

const src = (f: string) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
const byId = (id: string) => levels.find(l => l.id === id)!
beforeAll(initPhysics)
function result(l: Level, b: Build) {
  const run = createRun(l, b)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < l.limit) f = run.step()
    return f.status
  } finally { run.free() }
}

describe('a smoother curve', () => {
  test('Gali 7 brings in at most two new parts, and Gali 8 is a finale of five parts or fewer', () => {
    const gali = levels.filter(l => l.world === 'Gali')
    const seen = new Set(gali.slice(0, 6).flatMap(l => Object.keys(l.stock)))
    expect(Object.keys(byId('gali7').stock).filter(k => !seen.has(k)).length).toBeLessThanOrEqual(2)
    expect(byId('gali8').solutions.cheap.parts.length).toBeLessThanOrEqual(5)
  })
  test('a plain rope pendulum from the brick no longer beats Gali 7', () => {
    const l = byId('gali7'), post = l.fixtures.find(f => f.fixed)!
    const swing: Build = {
      parts: [{ id: 'p1', kind: 'bamboo', x: 924, y: 85, rot: 0 }, { id: 'p2', kind: 'bamboo', x: 708, y: 85, rot: 0 }],
      joints: [{ kind: 'nail', a: 'p1', ai: 2, b: post.id, bi: 1 }, { kind: 'nail', a: 'p1', ai: 1, b: 'p2', bi: 2 }, { kind: 'rope', a: 'p2', ai: 1, b: 'cargo', bi: 0 }]
    }
    if (cost(swing) <= cost(l.solutions.cheap)) expect(result(l, swing)).not.toBe('success')
  })
  test('Rasoi has its own trick: a rope in one cheapest fix and a band in another', () => {
    const rasoi = levels.filter(l => l.world === 'Rasoi')
    const uses = (k: string) => rasoi.filter(l => l.solutions.cheap.joints.some(j => j.kind === k)).map(l => l.id)
    expect(uses('rope').length, 'rope').toBeGreaterThanOrEqual(1)
    expect(uses('band').length, 'band').toBeGreaterThanOrEqual(1)
  })
  test('every non-tutorial cheapest fix is tight, with no known gaps left', () => {
    expect(readFileSync(new URL('./tight.test.ts', import.meta.url), 'utf8')).toMatch(/const KNOWN: Record<string, string\[\]> = \{\s*\}/)
  })
  test('the free first hints of the redesigned puzzles point the way without giving away the cheapest fix', () => {
    // Blind testers built the exact cheapest fix from earlier first hints. The specific hint carries it now.
    expect(galiTips[6]).not.toMatch(/plank|15°|tilt/i)
    expect(rasoiTips[1]).not.toMatch(/rope/i)
    expect(rasoiTips[2]).not.toMatch(/band/i)
  })
  test('goats placed by the puzzle explain themselves instead of offering a flip', () => {
    const l = byId('gali7')
    if (!l.stock.goat && l.fixtures.some(f => f.kind === 'goat')) expect(pieceTip('goat', l)).not.toMatch(/flip/i)
  })
})

describe('the goal card stays off the cargo too', () => {
  test('placement checks the cargo after the goal box', () => {
    const main = src('main.ts')
    expect(main).toMatch(/const cargo=level\.fixtures\.find\(p=>p\.id===g\.target\)/)
    expect(main).toMatch(/if\(!load\|\|clear\(r,load\)\)return/)
  })
})
