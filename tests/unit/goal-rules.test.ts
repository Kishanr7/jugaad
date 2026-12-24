import { expect, test } from 'vitest'
import { objective } from '../../src/guide'
import { dailies, levels } from '../../src/levels'

test('only switches and bells accept an edge touch, even when the cargo is wider than its spot', () => {
  for (const l of [...levels, ...dailies]) {
    const g = l.goal!, rule = objective(l)
    if (g.kind === 'bell' || g.kind === 'switch') {
      expect(rule, l.id).toContain('once with any part')
    } else {
      expect(rule, l.id).toContain('middle')
      if ((g.holdSteps ?? 1) > 1) expect(rule, l.id).toContain('until the gold bar fills')
    }
  }
  expect(objective(levels.find(l => l.id === 'gali4')!)).toContain('middle of the almirah')
})

test('the card and inspection text give the tilt limit for every carry, including non-chai cargo', () => {
  for (const l of [...levels, ...dailies]) {
    expect(objective(l).includes('35°'), l.id).toBe(l.goal!.kind === 'carry')
  }
})

test('the two rooftop deliveries score at the green spot before the tiffin reaches the prop', () => {
  expect(objective(levels.find(l => l.id === 'chhat2')!)).toContain('green spot by the door')
  expect(objective(levels.find(l => l.id === 'chhat6')!)).toContain('green spot above the thali')
})
