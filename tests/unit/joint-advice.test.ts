import { beforeAll, expect, test } from 'vitest'
import { Editor } from '../../src/editor'
import { jointAdvice } from '../../src/jointAdvice'
import { levels } from '../../src/levels'
import { boardAt } from '../../src/levels/replaced'
import { cost } from '../../src/parts'
import { empty } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Kind, Level } from '../../src/types'

const gali = levels.find(l => l.id === 'gali8')!
const rasoi = levels.find(l => l.id === 'rasoi3')!
beforeAll(initPhysics)

function run(level: Level, build: Build) {
  const sim = createRun(level, build)
  try {
    let f = sim.frame()
    while (f.status === 'running' && f.step < level.limit) f = sim.step()
    return f.status
  } finally { sim.free() }
}

function drop(e: Editor, kind: Kind, x: number, y: number) {
  e.begin(kind)
  e.move({ x, y }, 18 / 1.14)
  expect(e.drop()).toBe(true)
}

function cart(engineFirst = false) {
  const e = new Editor(gali, empty(), () => {})
  drop(e, 'plank', 665, 315)
  drop(e, 'plank', 285, 256)
  if (engineFirst) drop(e, 'engine', 152, 256)
  drop(e, 'wheel', 195, 256)
  drop(e, 'wheel', 375, 256)
  if (!engineFirst) drop(e, 'engine', 154, 256)
  return e
}

test.each([false, true])('Gali 8 moves the rim nail to the hub in either drop order (engine first %s)', first => {
  const e = cart(first)
  const stuck = e.build
  expect(cost(stuck)).toBe(220)
  expect(run(gali, stuck)).toBe('failure')
  const cue = jointAdvice(gali, stuck)!
  expect(cue.message).toContain('nailed to the rim')
  expect(e.commit(cue.change!)).toBe(true)
  expect(cost(e.build)).toBe(222)
  expect(e.build.parts).toEqual(stuck.parts)
  expect(e.build.joints).toEqual(expect.arrayContaining(stuck.joints.filter(j => j !== cue.joint)))
  expect(jointAdvice(gali, e.build)).toBeUndefined()
  expect(run(gali, e.build)).toBe('success')
  e.undo()
  expect(e.build).toEqual(stuck)
})

test('cycling the rim nail in place still needs a centred hinge, at no extra cost', () => {
  const e = cart()
  const locked = jointAdvice(gali, e.build)!
  e.cycle(e.build.joints.indexOf(locked.joint))
  expect(run(gali, e.build)).toBe('failure')
  const cue = jointAdvice(gali, e.build)!
  expect(cue.message).toContain('hinge is on the rim')
  expect(cost(cue.change!)).toBe(cost(e.build))
  expect(run(gali, cue.change!)).toBe('success')
})

test('never offers an unaffordable hinge or connects dots across a gap', () => {
  const { build } = cart()
  expect(jointAdvice({ ...gali, budget: cost(build) }, build)?.change).toBeUndefined()
  const engine = build.parts.find(p => p.kind === 'engine')!
  engine.rot = 6 // The centre is still nailed to the rim but neither end touches the hub.
  expect(jointAdvice(gali, build)!.change).toBeUndefined()
})

// Round fourteen: Rasoi 3's ladoo now rests beside a single seesaw pole, so only Rasoi 7 still
// drops a second pole right under the ladoo.
test.each(['rasoi7'])('%s catches the extra nail on a double snap and keeps the seesaw intact', id => {
  const level = levels.find(l => l.id === id)!
  const [pivot, pole] = level.solutions.cheap.parts
  const e = new Editor(level, empty(), () => {})
  drop(e, 'bamboo', pivot.x, pivot.y)
  // Round eleven: Auto hinges a beam's middle on the fixed post, so no tap is needed for the pivot.
  expect(e.build.joints.map(j => j.kind)).toEqual(['hinge'])
  drop(e, 'bamboo', pole.x, pole.y)
  expect(e.build.joints).toHaveLength(3)
  const stuck = e.build
  const cue = jointAdvice(level, stuck)!
  expect([cue.joint.a, cue.joint.b]).toContain(level.goal!.target)
  expect(e.commit(cue.change!)).toBe(true)
  expect(e.build.joints.map(j => j.kind)).toEqual(['hinge', 'nail'])
  expect(cost(e.build)).toBe(22)
  expect(jointAdvice(level, e.build)).toBeUndefined()
  e.undo()
  expect(e.build).toEqual(stuck)
  expect(jointAdvice(level, e.build)?.joint).toEqual(cue.joint)
})

test('the intentional tyre build keeps its nail and the loose belan build needs no warning', () => {
  // These are round thirteen's Rasoi 3 builds, kept on the archived board since round fourteen.
  const old = { ...boardAt('rasoi3', 6)!, id: 'rasoi3' }, { obvious, cheap } = old.solutions
  expect(jointAdvice(old, obvious)?.joint.kind).toBe('nail')
  expect(run(old, obvious)).toBe('success')
  expect(jointAdvice(old, cheap)).toBeUndefined()
  // Round fourteen's seesaw: a hinge on the brick and a dropped weight, nothing to warn about.
  for (const b of [rasoi.solutions.cheap, rasoi.solutions.obvious]) expect(jointAdvice(rasoi, b)).toBeUndefined()
  expect(jointAdvice(gali, gali.solutions.obvious)).toBeUndefined()
  expect(jointAdvice(gali, gali.solutions.cheap)).toBeUndefined()
  expect(jointAdvice(levels[0], obvious)).toBeUndefined()
})
