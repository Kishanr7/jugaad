import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { levels, dailies } from '../../src/levels'
import { archivedBoards, boardAt, replaced, REVISION } from '../../src/levels/replaced'
import { decode, encode, legal, VERSION } from '../../src/links'
import { anchor, FLOOR, JOINTS, PARTS, SIN, WIDTH } from '../../src/parts'
import { dailyFor, load, sandbox, score, unlocked, win } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Joint, Level, Part } from '../../src/types'

// Round thirteen: a robustness probe found boards where a build that looks right misses by a
// pixel or one notch of rotation. The physics is unchanged; these boards were changed so that the
// reference ideas have slack, and the old boards are archived as <id>-v5 (revision six).
const all = [...levels, ...dailies]
const byId = (id: string) => all.find(l => l.id === id)!
beforeAll(initPhysics)
afterEach(() => vi.unstubAllGlobals())

function wins(level: Level, b: Build) {
  const run = createRun(level, b)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < level.limit) f = run.step()
    return f.status === 'success'
  } finally { run.free() }
}

// The editor's rotate: a part turns one notch (15°) with whatever hangs off it, about its first
// rigid joint. Parts carried along keep their joints, so the turned build is one a player can make.
const rigid = (j: Joint) => j.kind === 'nail' || j.kind === 'hinge'
function inBounds(b: Build) {
  return b.parts.every(p => {
    const { w, h } = PARTS[p.kind], c = Math.abs(SIN[(p.rot + 6) % 24]), s = Math.abs(SIN[p.rot])
    const hw = (c * w + s * h) / 2, hh = (s * w + c * h) / 2
    return p.x - hw >= -.01 && p.x + hw <= WIDTH + .01 && p.y - hh >= -.01 && p.y + hh <= FLOOR + .01
  })
}
function turn(b: Build, id: string, dir: number): Build | null {
  const parts = new Map(b.parts.map(p => [p.id, p]))
  const touches = (j: Joint, x: string) => j.a === x || j.b === x
  const comp = (skip?: Joint) => {
    const moving = new Map([[id, parts.get(id)!]])
    for (const cur of moving.keys()) for (const j of b.joints) {
      if (j === skip || !rigid(j) || !touches(j, cur)) continue
      const o = parts.get(j.a === cur ? j.b : j.a)
      if (o) moving.set(o.id, o)
    }
    return { moving, pins: b.joints.filter(j => rigid(j) && moving.has(j.a) !== moving.has(j.b)) }
  }
  const pivot = b.joints.find(j => rigid(j) && touches(j, id))
  const first = comp(pivot)
  const { moving, pins } = first.pins.length > 1 ? comp() : first
  const origin = (j: Joint) => moving.has(j.a) ? anchor(moving.get(j.a)!, j.ai) : anchor(moving.get(j.b)!, j.bi)
  const centre = pins.length ? origin(pins[0]) : parts.get(id)!
  if (pins.some(j => Math.hypot(origin(j).x - centre.x, origin(j).y - centre.y) > .01)) return null
  const step = (dir + 24) % 24, s = SIN[step], c = SIN[(step + 6) % 24]
  const next = { parts: b.parts.map(p => moving.has(p.id) ? { ...p, rot: (p.rot + step) % 24, x: centre.x + c * (p.x - centre.x) - s * (p.y - centre.y), y: centre.y + s * (p.x - centre.x) + c * (p.y - centre.y) } : p), joints: b.joints }
  return inBounds(next) ? next : null
}
// A turned build that starts inside a platform or a fixed piece is one a player would see as wrong.
function overlap(a: { x: number, y: number, w: number, h: number, r: number }, b: typeof a) {
  const corners = (o: typeof a) => { const c = Math.cos(o.r), s = Math.sin(o.r); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [o.x + u * o.w / 2 * c - v * o.h / 2 * s, o.y + u * o.w / 2 * s + v * o.h / 2 * c]) }
  const ca = corners(a), cb = corners(b)
  for (const o of [a, b]) for (const ax of [[Math.cos(o.r), Math.sin(o.r)], [-Math.sin(o.r), Math.cos(o.r)]]) {
    const pa = ca.map(p => p[0] * ax[0] + p[1] * ax[1]), pb = cb.map(p => p[0] * ax[0] + p[1] * ax[1])
    if (Math.max(...pa) <= Math.min(...pb) + 2 || Math.max(...pb) <= Math.min(...pa) + 2) return false
  }
  return true
}
const box = (p: Part) => ({ x: p.x, y: p.y, w: PARTS[p.kind].w, h: PARTS[p.kind].h, r: p.rot * Math.PI / 12 })
function clashes(level: Level, b: Build) {
  return b.parts.some(p => level.platforms.some(q => overlap(box(p), { x: q.x, y: q.y, w: q.w, h: q.h, r: (q.rot ?? 0) * Math.PI / 12 }))
    || level.fixtures.some(f => f.fixed && !b.joints.some(j => (j.a === p.id && j.b === f.id) || (j.b === p.id && j.a === f.id)) && overlap(box(p), box(f))))
}
// Every one-notch turn of every part, either way, that a player could build: how many still win.
function notches(level: Level, b: Build) {
  let won = 0, tried = 0
  for (const p of b.parts) for (const d of [1, -1]) {
    const next = turn(b, p.id, d)
    if (!next || clashes(level, next)) continue
    tried++
    if (wins(level, next)) won++
  }
  return { won, tried }
}
// A free part moved on a grid of offsets: the share of positions that still win.
function slack(level: Level, b: Build, id: string, reach = 16, step = 4) {
  let won = 0, tried = 0
  for (let dy = -reach; dy <= reach; dy += step) for (let dx = -reach; dx <= reach; dx += step) {
    tried++
    if (wins(level, { ...b, parts: b.parts.map(p => p.id === id ? { ...p, x: p.x + dx, y: p.y + dy } : p) })) won++
  }
  return won / tried
}

const CHANGED = ['gali7', 'daily7', 'daily16', 'daily21'] as const
const SHURU = ['shuru1', 'shuru2', 'shuru3', 'shuru5', 'shuru6'] as const

describe('Gali 7: the window frame stops the chai and a shelf catches it', () => {
  const l = byId('gali7')
  test('the frame is a solid jamb at the window, and the empty board still misses', () => {
    const jamb = l.platforms.find(p => p.id === 'jamb')!
    expect(jamb).toBeTruthy()
    expect(jamb.x + jamb.w / 2).toBeLessThan(l.goal!.x - l.goal!.w / 2 + 10)
    expect(wins(l, { parts: [], joints: [] })).toBe(false)
  })
  // Round fourteen made the shelf one part nailed to a wall peg (round14-natural.test.ts), so a
  // one-notch turn has two ways to go, and tilting up runs it into the jamb, which a player
  // would see as wrong. The turn a player can build must still catch the chai.
  test('the cheap and obvious shelves survive every one-notch turn a player can build', () => {
    for (const name of ['cheap', 'obvious'] as const) {
      const { won, tried } = notches(l, l.solutions[name])
      expect(tried, name).toBeGreaterThanOrEqual(1)
      expect(won, `${name} ${won}/${tried}`).toBe(tried)
    }
  })
  // The four-plank staircase up from the floor brick was round thirteen's answer. Its board is
  // archived as gali7-v6, where old saves and links still play it, so its slack is checked there.
  const v6 = replaced.get(7)!.get('gali7')!
  test('round thirteen\'s staircase board: both builds survive at least half of all one-notch turns', () => {
    expect(v6.id).toBe('gali7-v6')
    for (const name of ['cheap', 'obvious'] as const) {
      const { won, tried } = notches(v6, v6.solutions[name])
      expect(tried, name).toBeGreaterThanOrEqual(3)
      expect(won / tried, `${name} ${won}/${tried}`).toBeGreaterThanOrEqual(.5)
    }
  })
  test('round thirteen\'s staircase board: turning the last two planks up to three notches each wins a third of the time', () => {
    const b = v6.solutions.cheap, [a, c] = b.parts.slice(-2).map(p => p.id)
    let won = 0, tried = 0
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      let next: Build | null = b
      if (i) next = turn(next, a, i)
      if (next && j) next = turn(next, c, j)
      if (!next || clashes(v6, next)) continue
      tried++
      if (wins(v6, next)) won++
    }
    expect(won / tried, `${won}/${tried}`).toBeGreaterThanOrEqual(.3)
  })
})

describe('Daily 21: the bell sits where a slow balloon still reaches it', () => {
  const l = byId('daily21')
  test('either fan of the two-fan build can stand 16 px off and still ring it', () => {
    const b = l.solutions.obvious
    expect(slack(l, b, 'f1'), 'f1').toBeGreaterThanOrEqual(.8)
    expect(slack(l, b, 'f2'), 'f2').toBeGreaterThanOrEqual(.8)
  })
  test('both builds survive every one-notch turn, and too much lift still sticks under the wires', () => {
    for (const name of ['cheap', 'obvious'] as const) {
      const { won, tried } = notches(l, l.solutions[name])
      expect(won, name).toBe(tried)
    }
    const cheap = l.solutions.cheap, balloon = cheap.parts.find(p => p.kind === 'balloon')!
    const bare = { parts: cheap.parts.filter(p => p.kind !== 'roller').map(p => p.id === balloon.id ? { ...p, y: 466 } : p),
      joints: [{ kind: 'nail' as const, a: 'cargo', ai: 3 as const, b: balloon.id, bi: 4 as const }] }
    expect(wins(l, bare)).toBe(false)
  })
})

describe('Dailies 7 and 16: the catcher itself has slack', () => {
  test('Daily 7: a wall behind the hand keeps the ladoo whichever way the last charpai tilts', () => {
    const l = byId('daily7'), b = l.solutions.cheap, last = b.parts.at(-1)!.id
    expect(l.platforms.some(p => p.id === 'wall')).toBe(true)
    for (const d of [1, -1]) expect(wins(l, turn(b, last, d)!), `${last} ${d}`).toBe(true)
  })
  test('Daily 16: a backboard drops the ladoo into the bucket even with the bucket tilted a notch', () => {
    const l = byId('daily16'), b = l.solutions.cheap, bucket = b.parts.find(p => p.kind === 'bucket')!.id
    expect(l.platforms.some(p => p.id === 'board')).toBe(true)
    for (const d of [1, -1]) expect(wins(l, turn(b, bucket, d)!), `${bucket} ${d}`).toBe(true)
  })
})

describe('revision six archives every changed board', () => {
  const six = replaced.get(6)!
  test('the share version and save revision are six, and the archive holds exactly the changed boards', () => {
    // Round fourteen moved both to seven (round14-natural.test.ts).
    expect(REVISION).toBeGreaterThanOrEqual(6)
    expect(VERSION).toBe(REVISION)
    expect([...six.keys()].sort()).toEqual([...CHANGED, ...SHURU].sort())
    for (const [id, old] of six) {
      expect(old.id).toBe(id + '-v5')
      expect(all.some(l => l.id === old.id), old.id).toBe(false)
      expect(archivedBoards(id)).toContain(old)
      expect(wins(old, old.solutions.cheap), old.id).toBe(true)
      // A link from round twelve (version 5) opens the old board; a new one opens the new board.
      expect(boardAt(id, 5)).toBe(old)
      // A round-thirteen link opens the live board, or its archive if round fourteen replaced it.
      expect(boardAt(id, 6)).toBe(replaced.get(7)?.get(id))
      expect(JSON.stringify(byId(id))).not.toBe(JSON.stringify({ ...old, id }))
    }
  })
  test('a round-twelve link opens watch-only on its old board and still wins there', async () => {
    for (const id of ['gali7', 'daily21', 'shuru1']) {
      const old = boardAt(id, 5)!, b = old.solutions.cheap
      const wire = { v: 5, l: id, w: 0, p: b.parts.map(p => [p.id, Object.keys(PARTS).indexOf(p.kind), p.x, p.y, p.rot, +!!p.flip]),
        j: b.joints.map(j => [j.a, j.ai, j.b, j.bi, Object.keys(JOINTS).indexOf(j.kind)]) }
      const opened = await decode('#c=u' + Buffer.from(JSON.stringify(wire)).toString('base64url'), all, sandbox)
      expect(opened.stale, id).toBe(true)
      expect(opened.level.id).toBe(id + '-v5')
      expect(legal(opened.level, opened.build)).toBe(true)
      expect(wins(opened.level, opened.build), id).toBe(true)
      // A link written now opens the new board and can be played.
      const fresh = await decode(await encode(byId(id), byId(id).solutions.cheap), all, sandbox)
      expect(fresh.stale).toBe(false)
      expect(fresh.level).toBe(byId(id))
    }
  })
  test('a round-twelve save sets the changed boards aside, keeps the unlocks and leaves the rest', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
    const g7 = boardAt('gali7', 5)!, g6 = byId('gali6'), d21 = boardAt('daily21', 5)!
    const saved = {
      revision: 5, streak: 3, lastDaily: 9, muted: false, wind: false, rain: false,
      builds: { gali7: g7.solutions.cheap, gali6: g6.solutions.cheap },
      winners: { gali7: g7.solutions.cheap, gali6: g6.solutions.cheap, daily21: d21.solutions.cheap },
      best: { gali7: score(g7, g7.solutions.cheap), gali6: score(g6, g6.solutions.cheap), daily21: score(d21, d21.solutions.cheap) },
      tries: { gali7: 2, gali6: 1, daily21: 1 },
    }
    store.set('jugaad.4', JSON.stringify(saved))
    const book = load()
    for (const field of ['builds', 'winners', 'best', 'tries'] as const) {
      expect(book[field].gali7, field).toBeUndefined()
      expect(book[field]['gali7-v5'], field).toEqual(saved[field].gali7)
      expect(book[field].gali6, field).toEqual(saved[field].gali6)
    }
    expect(book.best['daily21-v5']).toEqual(saved.best.daily21)
    expect(book.best.daily21).toBeUndefined()
    expect(book).toMatchObject({ streak: 3, lastDaily: 9 })
    expect(unlocked(book, 'gali8')).toBe(true)
    expect(JSON.parse(store.get('jugaad.4')!).revision).toBe(REVISION)
    expect(load()).toEqual(book)
    // The new board earns its own stars.
    const g = byId('gali7')
    win(book, 'gali7', score(g, g.solutions.cheap), undefined, g.solutions.cheap)
    expect(book.best.gali7.stars).toBe(3)
  })
  test('the daily rotation keeps every day on the same puzzle', () => {
    expect(dailies.map(l => l.id)).toEqual(Array.from({ length: 24 }, (_, i) => 'daily' + (i + 1)))
    for (let day = 1; day <= 48; day++) expect(dailyFor(dailies, day).id).toBe('daily' + ((day - 1) % 24 + 1))
  })
})
