import Ajv from 'ajv'
import { beforeAll, describe, expect, test } from 'vitest'
import { levels, dailies } from '../../src/levels'
import schema from '../../src/levels/level.schema.json'
import { legal } from '../../src/links'
import { anchor, cost, FLOOR, PARTS, SIN, WIDTH } from '../../src/parts'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Level } from '../../src/types'

const puzzles = [...levels, ...dailies]
const validate = new Ajv({ allErrors: true }).compile(schema)
beforeAll(initPhysics)

function result(level: Level, build: Build) {
  const run = createRun(level, build)
  try {
    let frame = run.frame()
    while (frame.status === 'running' && frame.step < level.limit) frame = run.step()
    return frame.status
  } finally {
    run.free()
  }
}

test('unique puzzle ids and full world and daily rosters', () => {
  expect(new Set(puzzles.map(l => l.id)).size).toBe(puzzles.length)
  for (const name of ['Gali', 'Chhat', 'Rasoi']) {
    expect(levels.filter(l => l.world === name).length).toBeGreaterThanOrEqual(10)
  }
  expect(dailies.length).toBeGreaterThanOrEqual(30)
})

describe.each(puzzles)('$id · $title', level => {
  test('schema, target, badge, prices and empty build', () => {
    const valid = validate(level)
    expect(valid, JSON.stringify(validate.errors)).toBe(true)
    expect(level.fixtures.some(f => f.id === level.goal!.target && !f.fixed)).toBe(true)
    expect(level.stock[level.silly]).toBeGreaterThan(0)
    const { cheap, obvious } = level.solutions
    expect(cost(cheap)).toBeLessThan(cost(obvious))
    expect(result(level, { parts: [], joints: [] })).toBe('failure')
  })

  test.each(['obvious', 'cheap'] as const)('%s is buildable and wins', name => {
    const build = level.solutions[name]
    expect(legal(level, build)).toBe(true)
    const pieces = [...level.fixtures, ...build.parts]
    const ids = new Map(pieces.map(p => [p.id, p]))
    expect(ids.size).toBe(pieces.length)
    for (const p of build.parts) {
      const { w, h } = PARTS[p.kind]
      const c = Math.abs(SIN[(p.rot + 6) % 24]), s = Math.abs(SIN[p.rot])
      expect(Math.min(p.x, WIDTH - p.x)).toBeGreaterThanOrEqual((c * w + s * h) / 2)
      expect(Math.min(p.y, FLOOR - p.y)).toBeGreaterThanOrEqual((s * w + c * h) / 2)
    }
    for (const j of build.joints) {
      const a = ids.get(j.a)!, b = ids.get(j.b)!
      expect(a.id).not.toBe(b.id)
      expect([a.kind, b.kind]).not.toContain('goat')
      if (j.kind === 'hinge' || j.kind === 'nail') {
        const left = anchor(a, j.ai), right = anchor(b, j.bi)
        expect(left.x).toBeCloseTo(right.x, 6)
        expect(left.y).toBeCloseTo(right.y, 6)
      }
    }
    expect(result(level, build)).toBe('success')
  })
})
