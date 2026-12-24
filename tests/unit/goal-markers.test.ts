import { expect, test } from 'vitest'
import { cargoPointer, destinationLayout, keepsSign, signKind } from '../../src/fx/goalBadge'
import { dailies, levels } from '../../src/levels'
import { HEIGHT, PARTS, WIDTH } from '../../src/parts'

test('the start arrow points at the cargo without covering the destination, including Daily 1’s bell', () => {
  for (const level of [...levels, ...dailies]) {
    const { id, goal } = level
    const g = goal!, cargo = level.fixtures.find(f => f.id === g.target)!
    const { art } = destinationLayout(id, g, PARTS[cargo.kind].h)
    const { x, y, rotation, radius } = cargoPointer(cargo, g, art)
    expect(x - Math.sin(rotation) * (radius + 24), id).toBeCloseTo(cargo.x)
    expect(y + Math.cos(rotation) * (radius + 24), id).toBeCloseTo(cargo.y)
    // Include the whole tab, its vertical animation and the mint spot's outline.
    const l = x - 24, r = x + 24, t = y - 27, b = y + 27
    expect(l >= 0 && r <= WIDTH && t >= 0 && b <= HEIGHT, id).toBe(true)
    expect(r < g.x - g.w / 2 - 3 || l > g.x + g.w / 2 + 3 ||
      b < g.y - g.h / 2 - 3 || t > g.y + g.h / 2 + 3, id + ' spot').toBe(true)
    expect(r < art!.l || l > art!.r || b < art!.t || t > art!.b, id + ' art').toBe(true)
  }
})

test('Gali 7 and Daily 8 show a clock above the gold bar for a held carry', () => {
  for (const id of ['gali7', 'daily8']) {
    const g = [...levels, ...dailies].find(l => l.id === id)!.goal!
    expect(g.kind).toBe('carry')
    expect(keepsSign(g)).toBe(true)
    expect(signKind(g)).toBe('hold')
  }
  const plain = dailies.find(l => l.id === 'daily10')!.goal!
  expect(signKind(plain)).toBe('carry')
  expect(keepsSign(plain)).toBe(false)
})
