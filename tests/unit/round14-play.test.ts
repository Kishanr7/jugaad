import { beforeAll, describe, expect, test } from 'vitest'
import { clue, first } from '../../src/clues'
import { Editor } from '../../src/editor'
import { pieceTip } from '../../src/guide'
import { anchor, cost } from '../../src/parts'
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
  test.each([-16, 16])('Rasoi 3: a pole hinged %i px off the brick’s centre is centred in one tap, for no extra money', dy => {
    const l = byId('rasoi3'), post = l.fixtures.find(f => f.id === 'post1')!, e = new Editor(l, empty(), () => {})
    drop(e, 'bamboo', post.x, post.y + dy)
    expect(e.build.joints.map(j => j.kind)).toEqual(['hinge'])
    expect(e.build.parts[0].y).not.toBe(post.y)
    const rest = l.solutions.cheap.parts.filter(p => p.kind !== 'bamboo')
    expect(wins(l, { parts: [...e.build.parts, ...rest], joints: e.build.joints })).toBe(false)
    const cue = jointAdvice(l, e.build)!, before = cost(e.build)
    expect(cue.message).toBe('The bamboo is hinged to the brick’s edge, not its centre.')
    expect(cue.action).toBe('Centre the hinge')
    expect(e.commit(cue.change!)).toBe(true)
    expect(cost(e.build)).toBe(before)
    expect(jointAdvice(l, e.build)).toBeUndefined()
    expect(wins(l, { parts: [...e.build.parts, ...rest], joints: e.build.joints })).toBe(true)
  })
  test('the tap moves what is fixed to the pole along with it', () => {
    const l = byId('rasoi7'), build: Build = {
      parts: [{ id: 'p0', kind: 'bamboo', x: 640, y: 389, rot: 0 }, { id: 'p1', kind: 'bamboo', x: 856, y: 389, rot: 0 }],
      joints: [{ a: 'p0', ai: 3, b: 'post1', bi: 0, kind: 'nail' }, { a: 'p0', ai: 2, b: 'p1', bi: 1, kind: 'nail' }]
    }
    const [p0, p1] = jointAdvice(l, build)!.change!.parts
    expect(p0.y).not.toBe(389)
    expect([p1.x - p0.x, p1.y - p0.y]).toEqual([216, 0])
  })
  test('two bamboos nailed to the brick and to each other: the note asks to untie one, and no tap pulls a joint apart', () => {
    const l = byId('rasoi7'), e = new Editor(l, empty(), () => {})
    drop(e, 'bamboo', 640, 389)
    drop(e, 'bamboo', 640, 373)
    expect(e.build.joints).toHaveLength(3)
    const cue = jointAdvice(l, e.build)!
    expect(cue.message).toMatch(/can’t tip\. Another joint holds it too\. Untie that one first\.$/)
    expect(cue.change).toBeUndefined()
  })
  test('with too little money for the hinge, the note says how much to save', () => {
    const l = byId('rasoi3'), e = new Editor(l, empty(), () => {})
    drop(e, 'bamboo', 603, 383)
    const cue = jointAdvice({ ...l, budget: cost(e.build) + 1 }, e.build)!
    expect(cue.message).toMatch(/Save ₹2 for a hinge\.$/)
    expect(cue.change).toBeUndefined()
  })
  test('a second pole nailed to the ladoo far from the first pole’s ends can only free the ladoo', () => {
    const l = byId('rasoi7'), cargo = l.fixtures.find(f => f.id === l.goal!.target)!
    const pole = { id: 'p1', kind: 'bamboo' as const, x: 0, y: 0, rot: 0 }, at = anchor(cargo, 0), end = anchor(pole, 2)
    const build: Build = {
      parts: [l.solutions.cheap.parts.find(p => p.kind === 'bamboo')!, { ...pole, id: 'far', x: at.x - end.x, y: at.y - end.y }],
      joints: [{ a: 'far', ai: 2, b: cargo.id, bi: 0, kind: 'nail' }]
    }
    expect(jointAdvice(l, build)!.action).toBe('Free ladoo −₹2')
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
