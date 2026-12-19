import { test, expect } from 'vitest'
import { Editor } from '../../src/editor'
import { sandbox, empty } from '../../src/progress'
const level = { ...sandbox, fixtures: [{ kind: 'brick' as const, id: 'peg', fixed: true, x: 210, y: 260, rot: 0 }] }
test('a wheel dropped on a plank end snaps with a hinge, a plank on a brick with a nail', () => {
  const e = new Editor(level, empty(), () => {})
  e.begin('plank'); e.move({ x: 337, y: 266 }, 15); e.drop()
  expect(e.build.joints.map(j => j.kind)).toEqual(['nail'])
  e.begin('tyre'); e.move({ x: 425, y: 262 }, 15); e.drop()
  expect(e.build.joints.map(j => j.kind)).toEqual(['nail', 'hinge'])
  const h = e.build.joints[1]
  expect([h.a, h.b]).toContain(e.build.parts.find(p => p.kind === 'tyre')!.id)
})
test('joining a wheel centre to a touching dot with Join makes a hinge', () => {
  const e = new Editor(level, empty(), () => {})
  e.begin('tyre'); e.move({ x: 600, y: 300 }, 0); e.drop()
  const t = e.build.parts[0]
  e.begin('plank'); e.move({ x: 690, y: 300 }, 0); e.drop()
  const pl = e.build.parts[1]
  expect(e.build.joints).toEqual([])
  const dot = (id: string, i: 0 | 1) => ({ ...(id === t.id ? { x: t.x, y: t.y } : { x: pl.x - 90, y: pl.y }), id, i })
  e.connect(dot(t.id, 0)); e.connect(dot(pl.id, 1))
  expect(e.build.joints.map(j => j.kind)).toEqual(['hinge'])
})
