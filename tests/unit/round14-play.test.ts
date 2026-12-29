import { beforeAll, describe, expect, test } from 'vitest'
import { clue, first } from '../../src/clues'
import { Editor } from '../../src/editor'
import { pieceTip } from '../../src/guide'
import { jointAdvice } from '../../src/jointAdvice'
import { dailies, levels } from '../../src/levels'
import { legal } from '../../src/links'
import { empty } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Kind, Level } from '../../src/types'
import { verb, verbFor } from '../../src/verbs'

// Round fourteen: what playing the new boards by hand turned up.
const byId = (id: string) => [...levels, ...dailies].find(l => l.id === id)!
beforeAll(initPhysics)

function wins(level: Level, b: Build) {
  const run = createRun(level, b)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < level.limit) f = run.step()
    return f.status === 'success'
  } finally { run.free() }
}
function drop(e: Editor, kind: Kind, x: number, y: number) {
  e.begin(kind)
  e.move({ x, y }, 18, false)
  e.drop()
}

describe('a seesaw dropped a few pixels off its brick', () => {
  test.each(['rasoi3', 'rasoi7'].flatMap(id => [-10, -6, 6, 10].map(dy => [id, dy] as const)))('%s, %i px off: the note says it can’t tip, and one tap makes it win', (id, dy) => {
    const l = byId(id), post = l.fixtures.find(f => f.id === 'post1')!, e = new Editor(l, empty(), () => {})
    drop(e, 'bamboo', post.x + 3, post.y + dy)
    // The drop looks right, but the pole's edge dot took a nail.
    expect(e.build.joints.map(j => j.kind)).toEqual(['nail'])
    if (id === 'rasoi7') {
      drop(e, 'bamboo', e.build.parts[0].x + 216, e.build.parts[0].y)
      const freed = e.build.joints.filter(j => j.a !== 'cargo' && j.b !== 'cargo')
      if (freed.length < e.build.joints.length) e.commit({ parts: e.build.parts, joints: freed })
    }
    const rest = l.solutions.cheap.parts.filter(p => p.kind !== 'bamboo')
    expect(wins(l, { parts: [...e.build.parts, ...rest], joints: e.build.joints })).toBe(false)
    const cue = jointAdvice(l, e.build)!
    expect(cue.message).toBe('The bamboo is nailed to the brick, so it can’t tip.')
    expect(cue.action).toBe('Hinge at centre +₹2')
    expect(e.commit(cue.change!)).toBe(true)
    expect(jointAdvice(l, e.build)).toBeUndefined()
    const fixed = { parts: [...e.build.parts, ...rest], joints: e.build.joints }
    expect(legal(l, fixed)).toBe(true)
    expect(wins(l, fixed)).toBe(true)
  })
  test.each([-12, -8, -4])('Rasoi 7: a second pole dropped %i px high meets only the ladoo, and one tap joins the poles', dy => {
    const l = byId('rasoi7'), e = new Editor(l, empty(), () => {})
    drop(e, 'bamboo', 635, 381)
    drop(e, 'bamboo', 857, 381 + dy)
    expect(e.build.joints).toHaveLength(2)
    const cue = jointAdvice(l, e.build)!
    expect(cue.message).toBe('The bamboo is nailed to the ladoo, not to the other bamboo.')
    expect(cue.action).toBe('Join the bamboos')
    expect(e.commit(cue.change!)).toBe(true)
    expect(jointAdvice(l, e.build)).toBeUndefined()
    const rest = l.solutions.cheap.parts.filter(p => p.kind !== 'bamboo')
    const fixed = { parts: [...e.build.parts, ...rest], joints: e.build.joints }
    expect(legal(l, fixed)).toBe(true)
    expect(wins(l, fixed)).toBe(true)
  })
  test('a pole nailed by its end, a hinged pole and other boards need no note', () => {
    const l = byId('rasoi3'), e = new Editor(l, empty(), () => {})
    drop(e, 'bamboo', 600 + 33 + 108, 375)
    expect(e.build.joints.map(j => j.kind)).toEqual(['nail'])
    expect(jointAdvice(l, e.build)).toBeUndefined()
    for (const id of ['rasoi3', 'rasoi7']) for (const b of Object.values(byId(id).solutions)) expect(jointAdvice(byId(id), b), id).toBeUndefined()
  })
})

test('a stove with no balloon to warm is sold as a weight', () => {
  const r3 = byId('rasoi3')
  expect(verbFor('stove', r3)).toBe('heavy')
  expect(pieceTip('stove', r3)).toMatch(/3\.4 kg/)
  for (const l of [...levels, ...dailies]) if (l.stock.stove && l.stock.balloon) {
    expect(verbFor('stove', l), l.id).toBe(verb.stove)
    expect(pieceTip('stove', l), l.id).toMatch(/balloons/)
  }
})

test('the first hints on Rasoi 3 and Daily 9 point at the idea without building it', () => {
  expect(first(byId('rasoi3'))).not.toMatch(/hinge|stove|far end/i)
  expect(clue(byId('daily9'))).not.toMatch(/three|nail|rubber band/i)
})
