import Ajv from 'ajv'
import { beforeAll, describe, expect, test } from 'vitest'
import schema from '../../src/levels/level.schema.json'
import fixture from './fixtures/slot-level.json'
import { levels, dailies } from '../../src/levels'
import { Editor, SLOT_ONLY } from '../../src/editor'
import { decode, encode } from '../../src/links'
import { cost } from '../../src/parts'
import { bands, empty as nothing, sandbox, score, starsAt } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import { accepting, empty, fits, fitTo, jointSpots, labelAt, nearest, place, slotAt, slotJoints, slotLabel, slotted, tapKind } from '../../src/slots'
import { aimFor } from '../../src/fx/aim'
import { FREE_MISS, FREE_TITLE } from '../../src/freeRuns'
import { demoPose } from '../../src/demo'
import type { Build, Level } from '../../src/types'

// Round twelve: slot boards. The fixture is Gali 1's street with one plank spot that bridges the
// gap for the ladoo, nailed to the fixed brick post, and a brick spot that nails onto the plank.
const level = fixture as unknown as Level
beforeAll(initPhysics)
function result(l: Level, b: Build) {
  const run = createRun(l, b)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < l.limit) f = run.step()
    return f.status
  } finally { run.free() }
}
const built = (b: Build | string) => { expect(typeof b).not.toBe('string'); return b as Build }

describe('the level format', () => {
  test('the schema takes slots and the tutorial flag, and the fixture passes it', () => {
    const validate = new Ajv({ allErrors: true }).compile(schema)
    expect(validate(level), JSON.stringify(validate.errors)).toBe(true)
    expect(slotted(level)).toBe(true)
    expect(validate({ ...level, slots: [{ id: 'x', kinds: [], x: 1, y: 1, rot: 0 }] })).toBe(false)
    expect(validate({ ...level, slots: [{ id: 'x', kinds: ['plank'], x: 1, y: 1, rot: 0, joints: [{ kind: 'glue', dot: 0, to: 'post1', toDot: 0 }] }] })).toBe(false)
  })
  test('every slot board in the game is consistent and its solutions are slot builds', () => {
    for (const l of [...levels, ...dailies, level].filter(slotted)) {
      const ids = new Set(l.fixtures.map(f => f.id))
      for (const s of l.slots!) {
        expect(ids.has(s.id), `${l.id} ${s.id} reuses an id`).toBe(false)
        ids.add(s.id)
      }
      for (const s of l.slots!) for (const j of s.joints ?? []) expect(ids.has(j.to) && j.to !== s.id, `${l.id} ${s.id} joins ${j.to}`).toBe(true)
      for (const [name, b] of Object.entries(l.solutions)) expect(fits(l, b), `${l.id} ${name}`).toBe(true)
    }
  })
})

describe('filling slots', () => {
  test('a part goes in at the slot pose, with id = slot id, and its joint to the fixture is made', () => {
    const b = built(place(level, nothing(), 'deck', 'plank'))
    expect(b.parts).toEqual([{ id: 'deck', kind: 'plank', x: 597, y: 290, rot: 0 }])
    expect(b.joints).toEqual([{ a: 'deck', ai: 1, b: 'post1', bi: 2, kind: 'nail' }])
    expect(b).toEqual(level.solutions.cheap)
    expect(fits(level, b)).toBe(true)
  })
  test('emptying a slot takes its part and every joint that held it', () => {
    const b = built(place(level, nothing(), 'deck', 'plank'))
    expect(empty(level, b, 'deck')).toEqual(nothing())
  })
  test('a joint to another slot appears once both slots are filled, and goes with either', () => {
    const bump = built(place(level, nothing(), 'bump', 'brick'))
    expect(bump.joints).toEqual([])
    const both = built(place(level, bump, 'deck', 'plank'))
    expect(both.joints).toEqual([
      { a: 'deck', ai: 1, b: 'post1', bi: 2, kind: 'nail' },
      { a: 'bump', ai: 4, b: 'deck', bi: 3, kind: 'nail' }
    ])
    expect(fits(level, both)).toBe(true)
    expect(empty(level, both, 'deck')).toEqual(bump)
    expect(empty(level, both, 'bump').joints).toEqual([{ a: 'deck', ai: 1, b: 'post1', bi: 2, kind: 'nail' }])
  })
  test('a pair named from both slots gets one joint', () => {
    const l = structuredClone(level)
    l.slots![0].joints!.push({ kind: 'nail', dot: 3, to: 'bump', toDot: 4 })
    expect(slotJoints(l, new Set(['deck', 'bump']))).toHaveLength(2)
  })
  test('wrong parts, empty stock and the budget are refused', () => {
    expect(place(level, nothing(), 'deck', 'brick')).toBe('wrong part')
    expect(place(level, nothing(), 'nowhere', 'plank')).toBe('no slot')
    expect(place({ ...level, stock: { brick: 1 } }, nothing(), 'deck', 'plank')).toBe('Out of stock')
    expect(place({ ...level, budget: 13 }, nothing(), 'deck', 'plank')).toBe('Over budget!')
    // Swapping the same slot is not a second plank.
    const b = built(place(level, nothing(), 'deck', 'plank'))
    expect(place(level, b, 'deck', 'plank')).toEqual(b)
  })
  test('the spots a held part can go, and what a tap on an empty spot puts there', () => {
    expect(accepting(level, nothing(), 'plank').map(s => s.id)).toEqual(['deck'])
    expect(accepting(level, nothing(), 'brick').map(s => s.id)).toEqual(['bump'])
    const b = built(place(level, nothing(), 'deck', 'plank'))
    expect(accepting(level, b, 'plank')).toEqual([])
    expect(tapKind(level, nothing(), 'deck')).toBe('plank')
    expect(tapKind(level, b, 'deck')).toBeUndefined()
  })
  test('a drop snaps within reach of a spot, and a tap finds the spot under it', () => {
    const list = accepting(level, nothing(), 'plank')
    expect(nearest(list, { x: 640, y: 320 }, 'plank')?.id).toBe('deck')
    expect(nearest(list, { x: 900, y: 100 }, 'plank')).toBeUndefined()
    expect(slotAt(level, nothing(), { x: 520, y: 292 })?.id).toBe('deck')
    expect(slotAt(level, nothing(), { x: 597, y: 260 })?.id).toBe('bump')
    expect(slotAt(level, nothing(), { x: 100, y: 500 })).toBeUndefined()
  })
  test('the outline labels and join marks', () => {
    const [deck, bump] = level.slots!
    expect(slotLabel(deck, () => 'spans gaps', level.stock)).toBe('spans gaps')
    expect(slotLabel(bump, () => 'weight', level.stock)).toBe('blocks')
    // The plank's left end meets the post's right side.
    expect(jointSpots(level, deck)).toEqual([{ x: 507, y: 290, kind: 'nail' }])
  })
  test('a filled-slot build wins in the sim and an empty board does not', () => {
    expect(result(level, built(place(level, nothing(), 'deck', 'plank')))).toBe('success')
    expect(result(level, nothing())).not.toBe('success')
  })
  test('a stored or shared build keeps only what the slots can hold', () => {
    const off = { parts: [{ id: 'deck', kind: 'plank' as const, x: 600, y: 280, rot: 2 }, { id: 'p9', kind: 'brick' as const, x: 300, y: 300, rot: 0 }], joints: [] }
    expect(fits(level, off)).toBe(false)
    expect(fitTo(level, off)).toEqual(level.solutions.cheap)
    expect(fitTo(sandbox, off)).toBe(off)
  })
  test('a slot build travels in a share link and comes back the same', async () => {
    const b = built(place(level, nothing(), 'deck', 'plank'))
    const back = await decode(await encode(level, b), [level], sandbox)
    expect(back.level).toBe(level)
    expect(back.build).toEqual({ ...b, parts: b.parts.map(p => ({ ...p, flip: false })) })
    expect(fits(level, back.build)).toBe(true)
  })
})

describe('the editor on a slot board', () => {
  test('free placement, turning, flipping and manual joins are refused; filling and undo work', () => {
    const said: string[] = []
    const e = new Editor(level, nothing(), t => said.push(t))
    expect(e.slotted).toBe(true)
    expect(e.begin('plank')).toBe(false)
    expect(said).toEqual([SLOT_ONLY])
    expect(e.commit({ parts: [{ id: 'p1', kind: 'plank', x: 500, y: 200, rot: 0 }], joints: [] })).toBe(false)
    expect(e.build).toEqual(nothing())
    expect(e.commit(built(place(level, e.build, 'deck', 'plank')))).toBe(true)
    e.selected = 'deck'
    const before = e.build
    e.modify('rotate'); e.modify('flip')
    expect(e.build).toBe(before)
    expect(e.connect({ id: 'deck', i: 0, x: 597, y: 290 })).toBe(false)
    e.cycle(0, true)
    expect(e.build).toBe(before)
    e.undo()
    expect(e.build).toEqual(nothing())
    e.undo(true)
    expect(e.build).toEqual(level.solutions.cheap)
    // Delete takes the part and its joint, as a tap on the filled slot does.
    e.selected = 'deck'
    e.modify('delete')
    expect(e.build).toEqual(nothing())
  })
  test('a held part shows over the build without changing it', () => {
    const e = new Editor(level, nothing(), () => {})
    const next = built(place(level, e.build, 'deck', 'plank'))
    e.showPreview(next, 'deck')
    expect(e.draft).toEqual(next.parts[0])
    expect(e.items.map(p => p.id)).toContain('deck')
    expect(e.previewJoints).toEqual(next.joints)
    expect(e.previewCost()).toBe(cost(next))
    expect(e.build).toEqual(nothing())
    e.cancel()
    expect(e.draft).toBeUndefined()
  })
  test('other boards build freely as before', () => {
    const e = new Editor(sandbox, nothing(), () => {})
    expect(e.slotted).toBe(false)
    expect(e.begin('plank')).toBe(true)
  })
})

describe('free runs', () => {
  test('stars depend on the price alone: no try count reaches the score', () => {
    const b = level.solutions.cheap
    expect(score(level, b)).toEqual(score(level, b))
    expect(score.length).toBe(2)
    expect(starsAt.length).toBe(3)
    expect(score(level, b).stars).toBe(starsAt(cost(b), bands(level), false))
    // The same build scores the same however many runs came before: a save full of tries changes nothing.
    for (const l of [...levels, ...dailies]) expect(score(l, l.solutions.cheap), l.id).toEqual(score(l, structuredClone(l.solutions.cheap)))
  })
  test('the miss line says runs are free, and never counts them', () => {
    expect(FREE_MISS).toBe('Runs are free. Tweak it and press Chalo! again.')
    expect(FREE_MISS).not.toMatch(/\d|tries|left/)
    expect(FREE_TITLE).toMatch(/free/)
  })
})

describe('which way a held part acts', () => {
  const power = { power: true }
  const unit = (x: number, y: number) => { const n = Math.hypot(x, y); return { x: x / n, y: y / n } }
  test.each([
    ['goat', 0, false, 1, 0], ['goat', 0, true, -1, 0],
    ['balloon', 0, false, 0, -1], ['balloon', 6, true, 0, -1],
    ['fan', 0, false, 1, 0], ['fan', 0, true, -1, 0], ['fan', 6, false, 0, 1],
    ['cooker', 0, false, 0, -1], ['cooker', 12, false, 0, 1], ['cooker', 6, true, 1, 0],
    ['engine', 0, false, 1, 0], ['engine', 3, true, -1, 0]
  ] as const)('%s at rot %i, flip %s', (kind, rot, flip, x, y) => {
    const a = aimFor({ kind, rot, flip }, power)!
    expect(a.dir.x).toBeCloseTo(x)
    expect(a.dir.y).toBeCloseTo(y)
  })
  test('the arrows agree with the first-use demo at every turn and flip', () => {
    const demo = { fan: 'blow', cooker: 'kick', goat: 'walk', balloon: 'float' } as const
    for (const [kind, d] of Object.entries(demo) as [keyof typeof demo, typeof demo[keyof typeof demo]][]) {
      for (let rot = 0; rot < 24; rot++) for (const flip of [false, true]) {
        const p = { kind, rot: kind === 'goat' ? 0 : rot, flip }
        const arrow = demoPose(d, p, .5, true).arrows[0], a = aimFor(p, power)!
        const want = unit(arrow.dx, arrow.dy)
        expect(a.dir.x).toBeCloseTo(want.x)
        expect(a.dir.y).toBeCloseTo(want.y)
        expect(a.from.x).toBeCloseTo(arrow.x)
        expect(a.from.y).toBeCloseTo(arrow.y)
      }
    }
  })
  test('parts that do not act here show no arrow', () => {
    expect(aimFor({ kind: 'plank', rot: 0 }, power)).toBeUndefined()
    expect(aimFor({ kind: 'wheel', rot: 0 }, power)).toBeUndefined()
    expect(aimFor({ kind: 'fan', rot: 0 }, { power: false })).toBeUndefined()
    expect(aimFor({ kind: 'fan', rot: 0 }, { power: false, powerAfter: 60 })?.word).toBe('blows')
  })
})

describe('where a spot label goes', () => {
  const half = { w: 30, h: 10 }, size = { w: 60, h: 20 }, canvas = { w: 400, h: 300 }, at = { x: 200, y: 150 }
  const under = { l: 180, r: 220, t: 162, b: 190 }, over = { l: 160, r: 190, t: 110, b: 140 }
  test('under the spot, or above it when a fixture is under it', () => {
    expect(labelAt(at, half, size, canvas, [])).toEqual({ x: 170, y: 168 })
    expect(labelAt(at, half, size, canvas, [under])).toEqual({ x: 170, y: 112 })
  })
  test('beside it when a fixture is under it and another above it (Shuru 3: the post and the tiffin)', () => {
    expect(labelAt(at, half, size, canvas, [under, over])).toEqual({ x: 238, y: 140 })
  })
  test('never off the canvas', () => {
    expect(labelAt({ x: 200, y: 285 }, half, size, canvas, [])).toEqual({ x: 170, y: 247 })
    expect(labelAt({ x: 10, y: 150 }, half, size, canvas, []).x).toBe(2)
    // No room on the right: round thirteen tries the left side too, and with that covered as well
    // it stays with whichever of the other two hides less.
    const blocked = [{ ...under, l: 320, r: 360 }, { ...over, l: 320, r: 330 }]
    expect(labelAt({ x: 340, y: 150 }, half, size, canvas, blocked)).toEqual({ x: 242, y: 140 })
    expect(labelAt({ x: 340, y: 150 }, half, size, canvas, [...blocked, { l: 230, r: 310, t: 130, b: 170 }]).y).toBe(112)
  })
})
