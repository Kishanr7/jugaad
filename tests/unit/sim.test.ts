import { afterEach, beforeAll, expect, test } from 'vitest'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Level, Part, Run } from '../../src/types'

const empty: Build = { parts: [], joints: [] }
const stage: Level = {
  id: 'demo', title: '', task: '', world: 'Gali', budget: 999, stock: {}, silly: 'goat',
  goal: null, limit: 600, power: false, fixtures: [], platforms: [],
  solutions: { obvious: empty, cheap: empty },
}
const active: Run[] = []
beforeAll(initPhysics)
afterEach(() => { for (const run of active.splice(0)) run.free() })

function play(parts: Part[], changes: Partial<Level> = {}, joints: Build['joints'] = []) {
  const run = createRun({ ...stage, ...changes }, { parts, joints })
  active.push(run)
  return (steps: number) => {
    for (let i = 0; i < steps; i++) run.step()
    return run.frame()
  }
}
function p(kind: Part['kind'], x: number, y: number, rot = 0): Part {
  return { id: kind, kind, x, y, rot }
}

test('a fresh run sorts bodies and joints independently of editor order', () => {
  const parts = [p('plank', 500, 230, 1), p('balloon', 630, 120), p('tiffin', 450, 370)]
  const joints: Build['joints'] = [
    { a: 'plank', b: 'balloon', ai: 2, bi: 4, kind: 'rope' },
    { a: 'plank', b: 'tiffin', ai: 1, bi: 3, kind: 'band' },
  ]
  const first = play(parts, {}, joints)(180)
  const second = play([...parts].reverse(), {}, [...joints].reverse())(180)
  expect(first).toEqual(second)
})

test('a fixed fan starts on the specified step and only blows into its cone', () => {
  const fan = { ...p('fan', 360, 500), fixed: true, flip: true }
  const step = play([p('marble', 250, 500), p('tyre', 500, 500)], { fixtures: [fan], powerAfter: 4 })
  expect(step(3).poses.marble.x).toBeCloseTo(250)
  const { poses } = step(5)
  expect(poses.marble.x).toBeLessThan(249)
  expect(poses.tyre.x).toBeCloseTo(500)
})

test('a cooker whistles once per puff, timed by physics ticks', () => {
  const step = play([p('cooker', 500, 518)])
  const whistles: number[] = []
  for (let i = 1; i <= 220; i++) {
    const frame = step(1)
    if (frame.impacts.some(hit => hit.sound === 'whistle')) whistles.push(i)
    if (i === 40) expect(frame.poses.cooker.y).toBeLessThan(490)
  }
  expect(whistles).toEqual([30, 210])
})

test('lift and air resistance counter gravity', () => {
  const { poses } = play([p('balloon', 300, 400), p('umbrella', 500, 130), p('brick', 800, 130)])(50)
  expect(poses.balloon.y).toBeLessThan(300)
  expect(poses.umbrella.y).toBeLessThan(poses.brick.y)
})

test('the goat stays upright and safely pushes a marble along the floor', () => {
  const { poses } = play([p('goat', 80, 220, 6), p('marble', 230, 530)])(180)
  expect(poses.goat.y).toBeCloseTo(510)
  expect(poses.goat.angle).toBe(0)
  expect(poses.marble.x).toBeGreaterThan(300)
})

test('a zone needs consecutive frames and the final allowed tick counts', () => {
  const goal = { kind: 'hold' as const, x: 500, y: 120, w: 100, h: 60, target: 'chai', holdSteps: 8 }
  const parts = [p('chai', 500, 120)]
  const success = play(parts, { goal, limit: 8 })
  expect(success(7).status).toBe('running')
  expect(success(1).status).toBe('success')
  const fail = play(parts, { goal: { ...goal, holdSteps: 40 }, limit: 30 })
  expect(fail(30)).toMatchObject({ held: 0, status: 'failure' })
})

test('carry rejects excess tilt even when already in the zone', () => {
  const goal = { kind: 'carry' as const, x: 500, y: 120, w: 100, h: 60, target: 'chai' }
  expect(play([p('chai', 500, 120, 3)], { goal })(1).status).toBe('failure')
  expect(play([p('chai', 500, 120, 22)], { goal })(1).status).toBe('success')
})

test('a bell reacts to edge contact, only once', () => {
  const goal = { kind: 'bell' as const, x: 520, y: 120, w: 12, h: 20, target: 'marble' }
  const step = play([p('marble', 500, 120)], { goal })
  expect(step(1)).toMatchObject({ status: 'success', impacts: [{ sound: 'bell' }] })
  expect(step(1).impacts).toEqual([])
})

test('150 bodies includes scenery and fixtures, releasing the world ends its run', () => {
  const parts = Array.from({ length: 149 }, (_, i) => ({ ...p('brick', 250, 250), id: String(i) }))
  expect(() => play(parts, { fixtures: [p('wheel', 250, 100)] })).toThrow('Too many parts')
  const run = createRun(stage, empty)
  run.free()
  expect(() => run.step()).toThrow('freed')
})
