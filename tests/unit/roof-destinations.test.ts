import { expect, test } from 'vitest'
import { destinationLayout } from '../../src/fx/goalBadge'
import { levels } from '../../src/levels'
import { PARTS } from '../../src/parts'

test.each(['chhat2', 'chhat6'])('%s marks the green spot at the near edge of the roof', id => {
  const level = levels.find(l => l.id === id)!, g = level.goal!
  const roof = level.platforms.find(p => p.y - p.h / 2 === g.ground)!
  const { art } = destinationLayout(id, g, PARTS.tiffin.h)
  const left = roof.x - roof.w / 2, right = g.x + g.w / 2
  expect(art!.b).toBe(g.ground)
  expect(art!.l).toBeGreaterThanOrEqual(left)
  expect(art!.l - left).toBeLessThanOrEqual(4)
  expect(art!.r - art!.l).toBeGreaterThan(PARTS.tiffin.w)
  expect((art!.l + art!.r) / 2).toBeLessThan(right)
  if (id === 'chhat2') {
    expect(art!.r).toBeLessThan(right)
    expect(art!.t).toBeGreaterThan(g.y - g.h / 2)
  }
  expect(level.task).toContain('green spot')
})
