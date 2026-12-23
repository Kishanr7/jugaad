import { beforeAll, expect, test } from 'vitest'
import { levels } from '../../src/levels'
import { createRun, initPhysics } from '../../src/sim'
import { INTRO, introBuild, introMoves } from '../../src/intro'
import { objective } from '../../src/guide'

beforeAll(initPhysics)
test('the "without help" clip never wins any puzzle', () => {
  for (const l of levels) {
    const run = createRun(l, introBuild(), false)
    try {
      let f = run.frame()
      while (f.status === 'running' && f.step < INTRO.steps) f = run.step()
      expect(f.status, l.id).not.toBe('success')
    } finally { run.free() }
  }
})
test('puzzles where nothing moves skip the clip, the rest play it', () => {
  const still = levels.filter(l => !introMoves(l, createRun)).map(l => l.id)
  // These boards stand still without help, so the clip would show a frozen picture.
  for (const id of ['chhat1', 'chhat3', 'chhat5', 'rasoi1']) expect(still).toContain(id)
  expect(still.length).toBeLessThan(levels.length / 2)
})
test('goal text only says "up" when the goal is above the cargo', () => {
  for (const l of levels) {
    const item = l.fixtures.find(f => f.id === l.goal?.target)
    if (!item || !l.goal) continue
    if (item.y < l.goal.y) expect(objective(l), l.id).not.toMatch(/ up to /)
  }
})
