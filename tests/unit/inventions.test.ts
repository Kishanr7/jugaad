import { beforeAll, expect, test } from 'vitest'
import { inventions, trickWorked } from '../../src/inventions'
import { legal } from '../../src/links'
import { anchor, FLOOR, PARTS, SIN, WIDTH } from '../../src/parts'
import { sandbox } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'

beforeAll(initPhysics)

test.each(inventions)('$name fits the sandbox and snaps to real parts', ({ build }) => {
  expect(legal(sandbox, build)).toBe(true)
  const parts = new Map(build.parts.map(p => [p.id, p]))
  for (const p of parts.values()) {
    const { w, h } = PARTS[p.kind]
    const c = Math.abs(SIN[(p.rot + 6) % 24]), s = Math.abs(SIN[p.rot])
    expect(Math.min(p.x, WIDTH - p.x)).toBeGreaterThanOrEqual((c * w + s * h) / 2)
    expect(Math.min(p.y, FLOOR - p.y)).toBeGreaterThanOrEqual((s * w + c * h) / 2)
  }
  for (const j of build.joints) {
    const a = anchor(parts.get(j.a)!, j.ai), b = anchor(parts.get(j.b)!, j.bi)
    if (j.kind === 'nail' || j.kind === 'hinge') expect(a).toEqual(b)
  }
})

function play(id: string) {
  const { build } = inventions.find(item => item.id === id)!
  const run = createRun(sandbox, build)
  try {
    const frames = [run.frame(), ...Array.from({ length: 420 }, () => run.step())]
    const payoff = frames.findIndex(f => trickWorked(id, f))
    expect(payoff).toBeGreaterThan(180)
    expect(payoff).toBeLessThanOrEqual(240)
    expect(trickWorked(id, { ...frames[payoff], poses: {} })).toBe(false)
    return frames
  } finally {
    run.free()
  }
}

test('a tyre launches a ladoo and its weight brings the balloon down', () => {
  const frames = play('sky-catch')
  expect(frames[90].poses.ball.y).toBeGreaterThan(360)
  expect(frames[165].poses.ball.y).toBeLessThan(80)
  expect(frames[420].poses.basket.y).toBeGreaterThan(320)
  expect(trickWorked('sky-catch', frames[420])).toBe(true)
})

test('the train withdraws the floor before the lid opens and the cargo flies across', () => {
  const frames = play('kancha-express')
  expect(frames[120].poses.hatch.x).toBeGreaterThan(650)
  expect(frames[180].poses.roof.angle).toBeLessThan(-0.8)
  expect(frames[240].poses.motor.x).toBeGreaterThan(1080)
  expect(trickWorked('kancha-express', frames[240])).toBe(true)
})

test('the cooker whistle starts a flight that tips ten belans in order', () => {
  const frames = play('dabba-air')
  expect(frames[30].impacts.some(i => i.sound === 'whistle')).toBe(true)
  let previous = 30
  for (let i = 0; i < 10; i++) {
    const firstTilt = frames.findIndex(f => f.poses['pin' + i].angle < Math.PI / 2 - 0.05)
    expect(firstTilt).toBeGreaterThan(previous)
    previous = firstTilt
  }
  expect(frames[previous].poses.sweet.y).toBeLessThan(275)
  expect(trickWorked('dabba-air', frames[350])).toBe(true)
})
