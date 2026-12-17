import { beforeAll, expect, test } from 'vitest'
import { inventions, trickWorked, trayLoad } from '../../src/inventions'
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

function play(id: string, earliest = 180, latest = 240) {
  const { build } = inventions.find(item => item.id === id)!
  const run = createRun(sandbox, build)
  try {
    const frames = [run.frame(), ...Array.from({ length: Math.max(420, latest + 120) }, () => run.step())]
    const payoff = frames.findIndex(f => trickWorked(id, f))
    expect(payoff).toBeGreaterThan(earliest)
    expect(payoff).toBeLessThanOrEqual(latest)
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

test('Kancha Express waits for the loaded tray to rock down onto the train', () => {
  const id = 'kancha-express'
  const frames = play(id, 405, 425)
  expect(frames[120].poses.hatch.x).toBeGreaterThan(650)
  expect(frames[180].poses.roof.angle).toBeLessThan(-0.8)
  expect(frames[240].poses.motor.x).toBeGreaterThan(1080)
  expect(frames[330].poses.basket.angle).toBeGreaterThan(0.4)
  expect(trickWorked(id, frames[330])).toBe(false)
  expect(trayLoad(frames[330].poses)).toMatchObject({aboard:false,sweets:4})
  const landed = frames[540]
  expect(trayLoad(landed.poses).marbles).toBeGreaterThanOrEqual(3)
  expect(landed.poses.basket.y).toBeGreaterThan(350)
  expect(trickWorked(id, landed)).toBe(true)
  // The same train and tray positions alone cannot earn the catch.
  const { l3, ...missingSweet } = landed.poses
  expect(trickWorked(id, { ...landed, poses: missingSweet })).toBe(false)
  const noMarbles = Object.fromEntries(Object.entries(landed.poses).filter(([key]) => !/^m\d/.test(key)))
  expect(trickWorked(id, { ...landed, poses: noMarbles })).toBe(false)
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
