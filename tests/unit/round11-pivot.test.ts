import { expect, test } from 'vitest'
import { dots, Editor } from '../../src/editor'
import { autoKind, BEAMS, joinSteps } from '../../src/joins'
import { levels } from '../../src/levels'
import { empty } from '../../src/progress'
import type { Build, Kind, Level, Part } from '../../src/types'

// Round eleven: three testers laid a bamboo across a fixed brick for a seesaw and got a nail.
// Auto now hinges a beam's middle dot on a fixed piece, where the puzzle offers the hinge.
const level = (id: string) => levels.find(l => l.id === id)!
const fixture = (l: Level, id: string) => l.fixtures.find(f => f.id === id)!
const bar = (kind: Kind, x: number, y: number): Part => ({ id: 'b', kind, x, y, rot: 0 })

function join(l: Level, build: Build, a: [string, number], b: [string, number]) {
  const e = new Editor(l, build, () => {})
  const dot = ([id, i]: [string, number]) => dots(e.items.find(p => p.id === id)!)[i]
  e.connect(dot(a)); e.connect(dot(b))
  return e.build.joints.map(j => j.kind)
}

test('a beam centre on a fixed dot is a pivot; a wheel centre is still a hinge; the rest nail', () => {
  const all = ['nail', 'hinge'] as const
  for (const kind of BEAMS) {
    expect(autoKind({ kind, i: 0 }, { kind: 'brick', fixed: true, i: 0 }, all), kind).toBe('hinge')
    expect(autoKind({ kind: 'brick', fixed: true, i: 3 }, { kind, i: 0 }, all), kind).toBe('hinge')
    // A beam's end on a fixed piece, or its middle on a loose one, stays a nail.
    expect(autoKind({ kind, i: 1 }, { kind: 'brick', fixed: true, i: 0 }, all), kind).toBe('nail')
    expect(autoKind({ kind, i: 0 }, { kind: 'brick', i: 0 }, all), kind).toBe('nail')
  }
  expect(autoKind({ kind: 'brick', i: 0 }, { kind: 'bamboo', fixed: true, i: 0 }, all)).toBe('nail')
  expect(autoKind({ kind: 'crate', i: 0 }, { kind: 'brick', fixed: true, i: 0 }, all)).toBe('nail')
  expect(autoKind({ kind: 'wheel', i: 0 }, { kind: 'plank', i: 2 }, all)).toBe('hinge')
  // Only where the puzzle offers the hinge.
  expect(autoKind({ kind: 'bamboo', i: 0 }, { kind: 'brick', fixed: true, i: 0 }, ['nail'])).toBe('nail')
})

test('Chhat 3: tapping the bamboo middle and the fixed brick makes a hinge, its end on the cargo a nail', () => {
  const l = level('chhat3'), pin = fixture(l, 'pin')
  const build = { parts: [bar('bamboo', pin.x, pin.y)], joints: [] }
  expect(join(l, build, ['b', 0], ['pin', 0])).toEqual(['hinge'])
  expect(join(l, build, ['pin', 0], ['b', 0])).toEqual(['hinge'])
  expect(join(l, build, ['b', 2], ['cargo', 1])).toEqual(['nail'])
})

test('Rasoi 3: dropping a bamboo centred on the fixed post snaps a hinge', () => {
  const l = level('rasoi3'), post = fixture(l, 'post1'), e = new Editor(l, empty(), () => {})
  e.begin('bamboo'); e.move({ x: post.x, y: post.y }, 18 / 1.14)
  expect(e.drop()).toBe(true)
  expect(e.build.joints).toEqual([expect.objectContaining({ kind: 'hinge' })])
  expect([e.build.joints[0].a, e.build.joints[0].b]).toContain('post1')
})

test('the Joins dialog says it', () => {
  expect(joinSteps(['nail', 'hinge']).line).toMatch(/^Auto: touching dots get a nail\. A wheel's centre, or a beam's middle on a fixed piece, gets a hinge\./)
})
