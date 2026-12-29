import { readFileSync } from 'node:fs'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { dailies, levels } from '../../src/levels'
import { archivedBoards, archivedById, boardAt, replaced, REVISION, stockBefore, trimmed } from '../../src/levels/replaced'
import { decode, encode, legal, VERSION } from '../../src/links'
import { JOINTS, PARTS } from '../../src/parts'
import { dailyFor, load, sandbox, save, score, unlocked, win } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Joint, Level } from '../../src/types'
import { NATURAL } from './natural'

// Round fourteen: the owner found Gali 7's answer, a four-plank staircase at odd angles, "so vague".
// Every board changed this round has a cheap answer that is the first idea its scene suggests, said
// in one plain sentence, built at right or 45° angles (or lined up with the slope it extends), with
// short chains. Changed boards are archived as <id>-v6 at revision seven.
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
const moved = (b: Build, id: string, x: number, y: number): Build =>
  ({ ...b, parts: b.parts.map(p => p.id === id ? { ...p, x, y } : p) })

// The plain answer for each board this round changed, and its natural build.
const NATURAL_ANSWERS: Record<string, { answer: string, build: (l: Level) => Build }> = {
  rasoi3: { answer: 'Hinge a bamboo on the brick and drop the tyre on the far end.', build: l => l.solutions.cheap },
  rasoi5: { answer: 'Hang the ladoo on a rope from a two-bamboo arm and band it down to the floor brick.', build: l => l.solutions.cheap },
  rasoi7: { answer: 'Set the bucket on the window sill and drop the tyre on a two-bamboo seesaw.', build: l => l.solutions.cheap },
  daily9: { answer: 'Nail three belans out from the brick and hang the bucket on a band.', build: l => l.solutions.cheap },
  gali7: { answer: 'Nail a plank by its end to the wall peg as a shelf under the window.', build: l => l.solutions.cheap },
  chhat5: { answer: 'Tie a balloon to the chai and a rope from the chai to the roof peg.', build: l => l.solutions.cheap },
  gali3: { answer: 'Nail three bamboo poles flat from the brick to bridge the gap.', build: l => l.solutions.cheap },
  daily19: { answer: 'Extend the counter with a slope and nail a flat brick to its tip.', build: l => l.solutions.cheap },
}
const CHANGED = ['rasoi3', 'rasoi5', 'rasoi7', 'daily9', 'gali7', 'chhat5'] as const
// Only the cheap reference changed: same board, tray and goal, so no archive.
const REFERENCE_ONLY = ['gali3', 'daily19'] as const

// Right angles and 45° turns, or the angle of a platform the part lines up with (Daily 19's slope
// continues its 15° counter).
const plainAngle = (l: Level, rot: number) => rot % 3 === 0 || l.platforms.some(p => (p.rot ?? 0) === rot)
// The most parts joined in a row by nails and hinges.
function chain(b: Build) {
  const rigid = b.joints.filter((j: Joint) => j.kind === 'nail' || j.kind === 'hinge')
  const ids = new Set(b.parts.map(p => p.id))
  const next = (id: string) => rigid.flatMap(j => j.a === id ? [j.b] : j.b === id ? [j.a] : []).filter(o => ids.has(o))
  let most = 0
  const walk = (id: string, seen: Set<string>) => {
    most = Math.max(most, seen.size)
    for (const o of next(id)) if (!seen.has(o)) walk(o, new Set([...seen, o]))
  }
  for (const p of b.parts) walk(p.id, new Set([p.id]))
  return most
}

describe.each(Object.entries(NATURAL_ANSWERS))('%s: the cheap answer is the natural one', (id, { answer, build }) => {
  const l = byId(id), b = build(l)
  test('one plain sentence, and the natural build is the ★★★ reference and wins', () => {
    expect(answer.split(/(?<=[.!?])\s+/)).toHaveLength(1)
    expect(answer.length).toBeLessThanOrEqual(100)
    expect(b).toEqual(l.solutions.cheap)
    expect(legal(l, b)).toBe(true)
    expect(wins(l, b)).toBe(true)
    expect(score(l, b).stars).toBe(3)
    expect(wins(l, { parts: [], joints: [] })).toBe(false)
  })
  test('no odd angles and short chains', () => {
    for (const p of b.parts) expect(plainAngle(l, p.rot), `${p.id} at rot ${p.rot}`).toBe(true)
    expect(chain(b)).toBeLessThanOrEqual(3)
  })
})

describe('the natural answers forgive a rough build', () => {
  test('Rasoi 3: the tyre wins dropped from anywhere high over the far end', () => {
    const l = byId('rasoi3'), b = l.solutions.cheap, spots = [[680, 60], [690, 100], [700, 140], [710, 60], [680, 160], [700, 40]]
    expect(spots.filter(([x, y]) => wins(l, moved(b, 'p2', x, y))).length).toBeGreaterThanOrEqual(5)
  })
  test('Rasoi 7: the tyre wins dropped from a range of heights over the left end', () => {
    const l = byId('rasoi7'), b = l.solutions.cheap
    const spots = [[550, 160], [550, 220], [550, 280], [540, 220], [560, 220]]
    expect(spots.filter(([x, y]) => wins(l, moved(b, 't', x, y))).length).toBeGreaterThanOrEqual(4)
  })
  test('Rasoi 5: the band wins from most dots of the floor brick to most dots of the ladoo', () => {
    const l = byId('rasoi5'), b = l.solutions.cheap, band = b.joints.findIndex(j => j.kind === 'band')
    let won = 0
    for (const ai of [0, 1, 2, 3, 4] as const) for (const bi of [0, 1, 2, 3, 4] as const)
      if (wins(l, { ...b, joints: b.joints.map((j, i) => i === band ? { kind: 'band', a: 'post2', ai, b: 'cargo', bi } : j) })) won++
    expect(won).toBeGreaterThanOrEqual(20)
  })
  test('Rasoi 5: two ropes, ₹2 cheaper than the rope and band, run out of time', () => {
    const l = byId('rasoi5'), b = l.solutions.cheap
    for (const ai of [0, 1, 2, 3, 4] as const) for (const bi of [0, 1, 2, 3, 4] as const)
      expect(wins(l, { ...b, joints: b.joints.map(j => j.kind === 'band' ? { kind: 'rope', a: 'post2', ai, b: 'cargo', bi } : j) }), `post2.${ai}-cargo.${bi}`).toBe(false)
  })
})

describe('Rasoi 3 has no part that wins by being pushed out of another', () => {
  const l = byId('rasoi3')
  test('the tray is the seesaw and two weights: no balloon, no ✦ part', () => {
    // A balloon placed into the pole or the ladoo and nailed there was shoved out hard enough to
    // fling the ladoo for ₹29, under the ₹42 tyre. The editor lets parts overlap, and refusing only
    // overlaps with fixed pieces would not stop it: most such builds overlap the player's own pole
    // or the loose ladoo. So the balloon left the tray, and with it the ✦ part.
    expect(l.stock).toEqual({ tyre: 1, bamboo: 1, stove: 1 })
    expect(l.silly).toBeUndefined()
    for (const b of Object.values(l.solutions)) expect(b.parts.map(p => p.kind).sort()).toEqual(b === l.solutions.cheap ? ['bamboo', 'tyre'] : ['bamboo', 'stove'])
  })
  test('the ladoo nailed to an unhinged pole on the brick misses the switch from the natural drop', () => {
    const pole = { id: 's', kind: 'bamboo' as const, x: 640, y: 345, rot: 0 }
    const b: Build = { parts: [pole, { id: 't', kind: 'tyre', x: 690, y: 100, rot: 0 }], joints: [{ kind: 'nail', a: 'cargo', ai: 2, b: 's', bi: 1 }] }
    expect(legal(l, b)).toBe(true)
    expect(wins(l, b)).toBe(false)
  })
})

describe('revision seven archives every changed board', () => {
  const seven = replaced.get(7)!
  test('the share version and save revision are seven, and the archive holds exactly the changed boards', () => {
    expect(REVISION).toBe(7)
    expect(VERSION).toBe(7)
    expect([...seven.keys()].sort()).toEqual([...CHANGED].sort())
    for (const [id, old] of seven) {
      expect(old.id).toBe(id + '-v6')
      expect(all.some(l => l.id === old.id), old.id).toBe(false)
      expect(archivedBoards(id).at(-1)).toBe(old)
      expect(archivedById.get(old.id)).toBe(old)
      expect(wins(old, old.solutions.cheap), old.id).toBe(true)
      // A link from round thirteen (version 6) opens the old board; a new one opens the new board.
      expect(boardAt(id, 6)).toBe(old)
      expect(boardAt(id, 7)).toBeUndefined()
    }
    for (const id of CHANGED) expect(JSON.stringify(byId(id)), id).not.toBe(JSON.stringify({ ...seven.get(id)!, id }))
  })
  test('a reference-only change keeps the board and its records', () => {
    for (const id of REFERENCE_ONLY) {
      expect(archivedBoards(id).some(b => b.id.endsWith('-v6')), id).toBe(false)
      expect(boardAt(id, 6), id).toBeUndefined()
    }
  })
  test('Rasoi 3 keeps the stove round ten trimmed on its archived board', () => {
    const old = seven.get('rasoi3')!
    expect(trimmed[old.id]).toEqual({ stove: 1 })
    expect(trimmed.rasoi3).toBeUndefined()
    expect(stockBefore(old).stove).toBe(1)
    expect(stockBefore(byId('rasoi3'))).toEqual(byId('rasoi3').stock)
  })
  test('a round-thirteen link opens watch-only on its old board and still wins there', async () => {
    for (const id of CHANGED) {
      const old = boardAt(id, 6)!, b = old.solutions.cheap
      const wire = { v: 6, l: id, w: 0, p: b.parts.map(p => [p.id, Object.keys(PARTS).indexOf(p.kind), p.x, p.y, p.rot, +!!p.flip]),
        j: b.joints.map(j => [j.a, j.ai, j.b, j.bi, Object.keys(JOINTS).indexOf(j.kind)]) }
      const opened = await decode('#c=u' + Buffer.from(JSON.stringify(wire)).toString('base64url'), all, sandbox)
      expect(opened.stale, id).toBe(true)
      expect(opened.level.id).toBe(id + '-v6')
      expect(legal(opened.level, opened.build)).toBe(true)
      expect(wins(opened.level, opened.build), id).toBe(true)
    }
    for (const id of CHANGED) {
      const fresh = await decode(await encode(byId(id), byId(id).solutions.cheap), all, sandbox)
      expect(fresh.stale, id).toBe(false)
      expect(fresh.level).toBe(byId(id))
    }
  })
  test('a round-thirteen save sets the changed boards aside, keeps the unlocks and leaves the rest', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
    const r3 = boardAt('rasoi3', 6)!, r7 = boardAt('rasoi7', 6)!, g3 = byId('gali3'), d9 = boardAt('daily9', 6)!
    const r5 = boardAt('rasoi5', 6)!, g7 = boardAt('gali7', 6)!, c5 = boardAt('chhat5', 6)!
    const oldG3 = { parts: g3.solutions.obvious.parts, joints: g3.solutions.obvious.joints }
    const saved = {
      revision: 6, streak: 4, lastDaily: 12, muted: false, wind: false, rain: false,
      builds: { rasoi3: r3.solutions.cheap, gali3: oldG3 },
      winners: { rasoi3: r3.solutions.cheap, rasoi7: r7.solutions.cheap, gali3: oldG3, daily9: d9.solutions.cheap },
      best: { rasoi3: score(r3, r3.solutions.cheap), rasoi7: score(r7, r7.solutions.cheap), gali3: score(g3, oldG3), daily9: score(d9, d9.solutions.cheap) } as Record<string, ReturnType<typeof score>>,
      tries: { rasoi3: 2, rasoi7: 1, gali3: 1, rasoi5: 5 },
    }
    saved.best.gali7 = score(g7, g7.solutions.cheap)
    saved.best.chhat5 = score(c5, c5.solutions.cheap)
    store.set('jugaad.4', JSON.stringify(saved))
    const book = load()
    for (const field of ['builds', 'winners', 'best', 'tries'] as const) {
      expect(book[field].rasoi3, field).toBeUndefined()
      expect(book[field]['rasoi3-v6'], field).toEqual(saved[field].rasoi3)
      // Gali 3's board is the same, so its records stay.
      expect(book[field].gali3, field).toEqual(saved[field].gali3)
    }
    expect(book.best['rasoi7-v6']).toEqual(saved.best.rasoi7)
    expect(book.best.rasoi7).toBeUndefined()
    expect(book.best['daily9-v6']).toEqual(saved.best.daily9)
    expect(book.best.daily9).toBeUndefined()
    expect(book).toMatchObject({ streak: 4, lastDaily: 12 })
    // Wins on the old boards still open what they opened.
    expect(book.best['gali7-v6']).toEqual(saved.best.gali7)
    expect(book.best['chhat5-v6']).toEqual(saved.best.chhat5)
    // Five tries on the old Rasoi 5 count as clearing it, like a win.
    expect(book.tries['rasoi5-v6']).toBe(5)
    for (const id of ['gali7', 'chhat5', 'rasoi5']) expect(book.best[id], id).toBeUndefined()
    for (const id of ['rasoi4', 'rasoi6', 'rasoi8', 'gali8', 'chhat6']) expect(unlocked(book, id), id).toBe(true)
    expect(JSON.parse(store.get('jugaad.4')!).revision).toBe(7)
    expect(load()).toEqual(book)
    // The new boards earn their own stars.
    const l = byId('rasoi3')
    win(book, 'rasoi3', score(l, l.solutions.cheap), undefined, l.solutions.cheap)
    expect(book.best.rasoi3.stars).toBe(3)
    expect(book.best['rasoi3-v6']).toEqual(saved.best.rasoi3)
  })
  test('a round-thirteen Gali 3 win at the old ₹32 price keeps its stars; the new price is ₹30', () => {
    const l = byId('gali3'), old = { rupees: 32, count: 3, stars: 3, badge: false, champion: false }
    expect(score(l, l.solutions.cheap)).toMatchObject({ rupees: 30, stars: 3 })
    const book = { builds: {}, best: { gali3: old }, winners: {}, tries: {}, lastDaily: 0, streak: 0, muted: false, wind: false, rain: false }
    win(book, 'gali3', score(l, l.solutions.cheap), undefined, l.solutions.cheap)
    expect(book.best.gali3.rupees).toBe(30)
  })
  test('a round-thirteen tab saving over this one moves only what it changed to the old board', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
    const l = byId('rasoi3'), old = boardAt('rasoi3', 6)!, cheap = l.solutions.cheap, oldWin = old.solutions.cheap
    const book = load()
    win(book, 'rasoi3', score(l, cheap), undefined, cheap)
    book.tries.rasoi3 = 1
    expect(save(book)).toBe(true)
    // The round-thirteen code writes back the whole book it holds, stamped with revision six.
    const cur = JSON.parse(store.get('jugaad.4')!)
    cur.best.rasoi3 = score(old, oldWin); cur.winners.rasoi3 = oldWin; cur.tries.rasoi3 = 4
    store.set('jugaad.4', JSON.stringify({ ...cur, revision: 6 }))
    book.tries.rasoi4 = 1
    expect(save(book)).toBe(true)
    const after = JSON.parse(store.get('jugaad.4')!)
    expect(after.revision).toBe(7)
    expect(after.best['rasoi3-v6']).toEqual(score(old, oldWin))
    expect(after.winners['rasoi3-v6']).toEqual(oldWin)
    expect(after.best.rasoi3).toEqual(score(l, cheap))
    expect(after.winners.rasoi3).toEqual(cheap)
    expect(after.tries.rasoi3).toBe(1)
    expect(after.tries['rasoi3-v6']).toBe(3)
    expect(after.tries.rasoi4).toBe(1)
  })
  test('Daily 12 kept its board, so its round-thirteen links and saves are untouched', async () => {
    const l = byId('daily12'), b = l.solutions.cheap
    expect(archivedBoards('daily12').some(o => o.id === 'daily12-v6')).toBe(false)
    expect(boardAt('daily12', 6)).toBeUndefined()
    const wire = { v: 6, l: 'daily12', w: 0, p: b.parts.map(p => [p.id, Object.keys(PARTS).indexOf(p.kind), p.x, p.y, p.rot, +!!p.flip]),
      j: b.joints.map(j => [j.a, j.ai, j.b, j.bi, Object.keys(JOINTS).indexOf(j.kind)]) }
    const opened = await decode('#c=u' + Buffer.from(JSON.stringify(wire)).toString('base64url'), all, sandbox)
    expect(opened.stale).toBe(false)
    expect(opened.level).toBe(l)
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
    const saved = { revision: 6, streak: 1, lastDaily: 12, muted: false, wind: false, rain: false,
      builds: { daily12: b }, winners: { daily12: b }, best: { daily12: score(l, b) }, tries: { daily12: 3 } }
    store.set('jugaad.4', JSON.stringify(saved))
    const book = load()
    for (const field of ['builds', 'winners', 'best', 'tries'] as const) {
      expect(book[field].daily12, field).toEqual(saved[field].daily12)
      expect(book[field]['daily12-v6'], field).toBeUndefined()
    }
  })
  test('the daily rotation keeps every day on the same puzzle', () => {
    expect(dailies.map(l => l.id)).toEqual(Array.from({ length: 24 }, (_, i) => 'daily' + (i + 1)))
    for (let day = 1; day <= 48; day++) expect(dailyFor(dailies, day).id).toBe('daily' + ((day - 1) % 24 + 1))
  })
})

test('the NATURAL allowlist names real boards with a reason each', () => {
  for (const [id, why] of Object.entries(NATURAL)) {
    expect(all.some(l => l.id === id), id).toBe(true)
    expect(why.trim().length, id).toBeGreaterThan(10)
  }
  // The part-count floor is only relaxed where the natural answer needs it.
  for (const id of Object.keys(NATURAL)) expect(byId(id).solutions.cheap.parts.length, id).toBeLessThan(3)
})

test('the depth floor exempts Gali 7, whose answer is one plank nailed to the wall peg', () => {
  const l = byId('gali7'), b = l.solutions.cheap
  expect(b.parts.map(p => p.kind)).toEqual(['plank'])
  expect(b.joints).toEqual([{ kind: 'nail', a: 'khoonti', ai: 2, b: b.parts[0].id, bi: 1 }])
  expect(readFileSync('scripts/depth.mts', 'utf8')).toMatch(/EXEMPT = new Set\(\['gali1', 'gali2', 'gali7'\]\)/)
})
