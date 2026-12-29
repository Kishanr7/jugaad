import { createHash } from 'node:crypto'
import { beforeAll, describe, expect, test } from 'vitest'
import { levels, dailies } from '../../src/levels'
import { PLACES, placeBounds, placeWords, spotFor } from '../../src/art/places'
import { destinationLayout, keepsSign } from '../../src/fx/goalBadge'
import { objective } from '../../src/guide'
import { FLOOR, PARTS, SIN } from '../../src/parts'
import { score } from '../../src/progress'
import { boardAt, stockBefore } from '../../src/levels/replaced'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Level } from '../../src/types'
import baseline from './round9-baseline.json'
import references from './fixtures/round14-references.json'

// Round nine: every goal reads as a story with a drawn destination. The destination is
// decoration only, so the boards, goal rectangles and machines are the released ones.
const puzzles = [...levels, ...dailies]
const original = baseline as Record<string, { goal: Record<string, unknown>, physics: string }>
beforeAll(initPhysics)

// Python's json.dumps(sort_keys=True, separators=(',',':')) wrote the baseline.
const canon = (v: unknown): string => v === undefined || v === null ? 'null'
  : Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
  : typeof v === 'object' ? '{' + Object.keys(v as object).sort().map(k => JSON.stringify(k) + ':' + canon((v as any)[k])).join(',') + '}'
  : JSON.stringify(v)
// Round ten took decoys out of early trays and records each one in `trimmed`. Adding them
// back must give the round-nine board exactly, so nothing else about a board can drift.
const physics = (l: Level) => createHash('sha256').update(canon({
  budget: l.budget, stock: stockBefore(l), power: l.power, powerAfter: l.powerAfter, limit: l.limit,
  platforms: l.platforms, fixtures: l.fixtures, solutions: l.solutions
})).digest('hex')

function end(level: Level, build: Build) {
  const run = createRun(level, build)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < level.limit) f = run.step()
    return f
  } finally { run.free() }
}
const box = (p: { x: number, y: number, rot?: number }, w: number, h: number) => {
  const r = p.rot ?? 0, c = Math.abs(SIN[(r + 6) % 24]), s = Math.abs(SIN[r])
  const hw = (c * w + s * h) / 2, hh = (s * w + c * h) / 2
  return { l: p.x - hw, r: p.x + hw, t: p.y - hh, b: p.y + hh }
}

const overlaps = (a: ReturnType<typeof box>, b: ReturnType<typeof box>) =>
  a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t

test('bell brackets and their end caps stay below the top of the board', () => {
  for (const { id, goal: g } of puzzles) if (g?.place === 'bell') {
    expect(g.y + placeBounds('bell', spotFor(g, 0)).t, id).toBeGreaterThan(0)
  }
})

test('the street window clears the chai ring and its pointer', () => {
  const l = levels.find(l => l.id === 'gali7')!, g = l.goal!
  const cup = l.fixtures.find(f => f.id === g.target)!, { w, h } = PARTS[cup.kind]
  const { art } = destinationLayout(l.id, g, h)
  expect(art!.r).toBeLessThan(cup.x - Math.max(22, Math.hypot(w, h) * .45 + 8))
})

test('the destination leaves the cargo, clock and gold bar visible on every board', () => {
  for (const l of puzzles) {
    const g = l.goal!, cargo = l.fixtures.find(f => f.id === g.target)!, { w, h } = PARTS[cargo.kind]
    const { art, badge, gauge } = destinationLayout(l.id, g, h)
    expect(overlaps(art!, box(cargo, w, h)), l.id + ' cargo').toBe(false)
    if (!keepsSign(g)) continue
    expect(badge.y, l.id).toBeGreaterThanOrEqual(35)
    expect(overlaps(art!, box(badge, 100, 70)), l.id + ' sign').toBe(false)
    if ((g.holdSteps ?? 1) > 1) expect(overlaps(art!, box(gauge, 76, 10)), l.id + ' bar').toBe(false)
  }
})

// Words a person wouldn't use about a goal: the old box-and-timer phrasing.
const JARGON = /\bcent(re|er)\b|\bbox(es)?\b|\bsteps?\b|\bseconds?\b|\d\s*s\b|\bzone\b|\btarget\b/i

describe.each(puzzles)('$id reads as a story', level => {
  const g = level.goal!, cargo = level.fixtures.find(f => f.id === g.target)!
  test('has a destination, and plain words for the task and the rule', () => {
    expect(PLACES).toContain(g.place)
    expect(level.task, 'task').not.toMatch(JARGON)
    expect(level.task.length, 'task length').toBeLessThanOrEqual(72)
    const text = objective(level)
    expect(text, 'objective').not.toMatch(JARGON)
    expect(text).toContain(placeWords[g.place!].noun.replace(/^the /, ''))
    expect(text.split(/(?<=[.!?])\s+/).length, 'what, then one short rule').toBeLessThanOrEqual(2)
    // A goal that has to be held keeps the clock sign and its gold bar.
    if (g.kind === 'hold' || (g.holdSteps ?? 1) > 1) {
      expect(keepsSign(g)).toBe(true)
      expect(text).toContain('gold bar')
    }
  })
  test('the destination changes no physics', () => {
    // A board a later round replaced is pinned by its archive, the board round nine shipped
    // (share version 4). Round eleven made Gali 4's doorway taller and archived the old one.
    // Round twelve added Shuru's six boards to the baseline as they first shipped.
    // Round fourteen changed only the cheap reference of Gali 3 and Daily 19, so the baseline is
    // checked with the reference it replaced (fixtures/round14-references.json).
    const board = boardAt(level.id, 4) ?? level
    const old = (references as Record<string, Partial<Level['solutions']>>)[level.id]
    const shipped = old && typeof old === 'object' ? { ...board, solutions: { ...board.solutions, ...old } } : board
    const { place, ground, side, shift, ...rect } = shipped.goal!
    expect(rect).toEqual(original[level.id].goal)
    expect(physics(shipped)).toBe(original[level.id].physics)
    // The same machine plays out identically with and without the decoration.
    const { place: _p, ground: _g, side: _s, shift: _h, ...now } = g
    const plain = { ...level, goal: now }
    const a = end(level, level.solutions.cheap), b = end(plain as Level, level.solutions.cheap)
    expect(a.status).toBe('success')
    expect([a.step, a.status, a.held]).toEqual([b.step, b.status, b.held])
    expect(a.poses).toEqual(b.poses)
  })
  test('the drawing keeps clear of every platform and fixed piece, and stands on real ground', () => {
    const spot = spotFor(g, PARTS[cargo.kind].h), b = placeBounds(g.place!, spot)
    const art = { l: g.x + b.l, r: g.x + b.r, t: g.y + b.t, b: g.y + b.b }
    const solids = [...level.platforms.map(p => [p.id, box(p, p.w, p.h)] as const),
      ...level.fixtures.filter(f => f.fixed).map(f => [f.id, box(f, PARTS[f.kind].w, PARTS[f.kind].h)] as const)]
    // Round thirteen: Gali 7's window has a solid left jamb that stops the chai. The drawn
    // window frames it, so that one platform may sit inside the drawing.
    // Round fourteen: Rasoi 7's window has a solid sill for the bucket, inside the drawing too.
    const framed = (id: string) => (level.id === 'gali7' && id === 'jamb') || (level.id === 'rasoi7' && id === 'sill')
    for (const [id, o] of solids) if (!framed(id))
      expect(art.l < o.r - 1 && art.r > o.l + 1 && art.t < o.b - 1 && art.b > o.t + 1, `${g.place} covers ${id}`).toBe(false)
    if (g.ground !== undefined && g.ground < FLOOR) {
      const under = level.platforms.filter(p => !p.rot && Math.abs(p.y - p.h / 2 - g.ground!) < .5)
      expect(under.some(p => p.x - p.w / 2 <= art.l + 1 && p.x + p.w / 2 >= art.r - 1), `${g.place} stands on a ledge`).toBe(true)
    } else if (g.ground !== undefined) expect(g.ground).toBe(FLOOR)
  })
})

// The first three puzzles of each world teach one idea a newcomer can see on the board.
describe.each(['Gali', 'Chhat', 'Rasoi'])('%s starts gently', world => {
  test.each(levels.filter(l => l.world === world).slice(0, 3).map(l => [l.id, l] as const))('%s', (_, level) => {
    expect(level.solutions.cheap.parts.length).toBeLessThanOrEqual(3)
    const { obvious } = level.solutions
    expect(end(level, obvious).status).toBe('success')
    expect(score(level, obvious).stars).toBeGreaterThanOrEqual(2)
  })
})
