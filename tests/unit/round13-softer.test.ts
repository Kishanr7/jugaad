import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { clue, first, missHint } from '../../src/clues'
import { cargoPointer, destinationLayout } from '../../src/fx/goalBadge'
import { levels } from '../../src/levels'
import { PARTS } from '../../src/parts'
import { spotBoxes } from '../../src/slots'

const shuru = levels.filter(l => l.world === 'Shuru')

describe('a Shuru miss nudges before it tells', () => {
  test('the first two misses give the first hint; the next hint waits for the third', () => {
    for (const l of shuru) {
      for (const n of [0, 1, 2]) expect(missHint(l, n), `${l.id} ${n}`).toBe(first(l))
      for (const n of [3, 4, 9]) expect(missHint(l, n), `${l.id} ${n}`).toBe(clue(l))
      expect(first(l), l.id).not.toBe(clue(l))
    }
  })
  test('the miss card asks for it by the misses counted, and never calls the next hint itself', () => {
    const main = readFileSync('src/main.ts', 'utf8')
    expect(main).toContain('missHint(level,misses[key]||0)')
    expect(main).not.toMatch(/\bclue\(/)
  })
})

test('the cargo marker keeps off every empty spot, and only Shuru 5 needed it moved', () => {
  const moved: string[] = []
  for (const l of shuru) {
    const cargo = l.fixtures.find(f => f.id === l.goal!.target)!, { art } = destinationLayout(l.id, l.goal!, PARTS[cargo.kind].h)
    const spots = spotBoxes(l, cargo), p = cargoPointer(cargo, l.goal!, art, spots)
    for (const s of spots) expect(p.x + 24 < s.l || p.x - 24 > s.r || p.y + 27 < s.t || p.y - 27 > s.b, l.id).toBe(true)
    if (p.x !== cargoPointer(cargo, l.goal!, art).x || p.y !== cargoPointer(cargo, l.goal!, art).y) moved.push(l.id)
  }
  expect(moved).toEqual(['shuru5'])
})
