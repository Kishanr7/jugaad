import { expect, test } from 'vitest'
import { bandGuide, demoPose, FirstUse, jointDemo } from '../../src/demo'
import { dots, Editor } from '../../src/editor'
import { empty, sandbox } from '../../src/progress'
import { marks } from '../../src/preview'
import type { Kind, Part } from '../../src/types'

test('a short cargo drop stays legible until the last few dots', () => {
  const points = Array.from({length:7}, (_, i) => ({x:100,y:100 + 12*i}))
  const dots = marks({points,stop:'cap',steps:6})
  expect(dots.slice(0,5).map(d=>d.alpha)).toEqual([1,1,1,1,1])
  expect(dots[5].alpha).toBeLessThan(1)
  expect(dots[5].alpha).toBeGreaterThan(dots[6].alpha)
  expect(dots[6].alpha).toBeLessThan(.2)
})

test('starting at either end keeps the band arrows clear of the label', () => {
  const a = {x:400,y:300}
  for (const b of [{x:800,y:300},{x:400,y:460},{x:470,y:170}]) {
    const { angle, clearance } = bandGuide(b,a)
    expect(bandGuide(a,b)).toEqual({angle,clearance})
    expect(Math.cos(angle)).toBeGreaterThanOrEqual(0)
    for (const arrow of demoPose('pull',{kind:'marble',rot:0},0).arrows) {
      expect(arrow.x*Math.sin(angle)+arrow.y*Math.cos(angle)+8).toBeLessThan(clearance)
    }
  }
})

test('the pull arrows stay beside the band and point inwards', () => {
  for (const t of [.2,.5,.8]) {
    const {arrows} = demoPose('pull', {kind:'marble',rot:0}, t)
    expect(arrows).toHaveLength(2)
    for (const a of arrows) {
      expect(Math.abs(a.y)).toBeGreaterThan(12)
      expect(a.dy).toBe(0)
      expect(a.x * a.dx).toBeLessThan(0)
    }
  }
})

function place(e: Editor, kind: Kind, x: number, snap = 0) {
  e.begin(kind)
  e.move({ x, y: 260 }, snap)
  expect(e.drop()).toBe(true)
  return e.part!
}

test('an engine placed alone still shows its first drive when a wheel snaps on', () => {
  const e = new Editor(sandbox, empty(), () => {}), seen = new FirstUse()
  const motor = place(e, 'engine', 600)
  expect(seen.forEdit(e, true, false)?.d.d).toBe('label')
  place(e, 'wheel', 600, 8)
  expect(seen.forEdit(e, true, false)).toMatchObject({ p: motor, d: { d: 'drive' } })
  expect(seen.want('wheel', sandbox)).toBeUndefined()
  e.undo()
  expect(seen.forEdit(e, false, false)).toBeUndefined()
  e.undo(true)
  expect(seen.forEdit(e, false, false)).toBeUndefined()
  expect(seen.want('engine', sandbox, { hingedToWheel: true })).toBeUndefined()
})

test('cycling a rope to a band teaches the pull once, loading a build does not', () => {
  const e = new Editor(sandbox, empty(), () => {}), seen = new FirstUse()
  const a = place(e, 'brick', 400), b = place(e, 'brick', 600)
  e.connect(dots(a)[0])
  e.connect(dots(b)[0])
  e.selected = ''
  expect(seen.forEdit(e, false, false)).toBeUndefined()
  e.cycle(0)
  expect(seen.forEdit(e, false, false)?.d.d).toBe('pull')
  const restored = new Editor(sandbox, empty(), () => {})
  restored.commit(structuredClone(e.build))
  expect(new FirstUse().forEdit(restored, false, false)).toBeUndefined()
  e.cycle(0, false, 'rope')
  e.cycle(0)
  expect(seen.forEdit(e, false, false)).toBeUndefined()
  for (const length of [0, 20, 32]) expect(jointDemo('band', length)?.d).toBe('label')
})

test('blade motion and direction use the fans reaching it at placement', () => {
  const fan: Part = { id: 'fan', kind: 'fan', rot: 0, x: 500, y: 260 }
  function blade(parts: Part[], power = true, wind = false) {
    const e = new Editor({ ...sandbox, power }, { parts, joints: [] }, () => {})
    const actual = place(e, 'blade', 600)
    const demo = new FirstUse().forEdit(e, true, wind)!
    expect(actual.flip).toBeUndefined()
    return demo.d.still ? 0 : Math.sign(demoPose('spin', demo.p!, .5).arc!.sweep)
  }
  expect(blade([])).toBe(0)
  expect(blade([fan], false)).toBe(0)
  expect(blade([fan])).toBe(1)
  expect(blade([{ ...fan, flip: true }])).toBe(0)
  expect(blade([{ ...fan, x: 700, flip: true }])).toBe(-1)
  expect(blade([{ ...fan, y: 100 }])).toBe(0)
  expect(blade([{ ...fan, x: 60 }])).toBe(0)
  expect(blade([{ ...fan, x: 600, y: 100, rot: 6 }])).toBe(1)
  expect(blade([], false, true)).toBe(1)
})
