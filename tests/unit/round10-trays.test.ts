import { beforeAll, describe, expect, test, vi } from 'vitest'
import { levels } from '../../src/levels'
import { archivedById, boardAt, stockBefore, trimmed } from '../../src/levels/replaced'
import { decode, encode, legal, watchOnly } from '../../src/links'
import { JOINTS, PARTS } from '../../src/parts'
import { load, sandbox, score, trimDraft, unlocked } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Kind, Level } from '../../src/types'

// Round ten: playtesters found five parts with unknown jobs noisy. In the first four puzzles
// of each world the tray holds the parts of the two reference machines and the ✦ part.
// A decoy is allowed only when it is named here with the lesson it teaches, and only one.
// Round twelve: Shuru 3 offers a light wheel beside the brick, so a first try shows that weight is what flings.
// Round thirteen: each Shuru tray offers one choice, so Shuru 1 and 2 have a wrong part too.
const DECOYS: Record<string, Kind> = { shuru1: 'crate', shuru2: 'crate', shuru3: 'wheel' }
const early = levels.filter(l => Number(l.id.match(/\d+$/)![0]) <= 4)
const byId = (id: string) => levels.find(l => l.id === id)!
const kinds = (b: Build) => b.parts.map(p => p.kind)
const most = (b: Build, k: Kind) => b.parts.filter(p => p.kind === k).length
beforeAll(initPhysics)
function wins(level: Level, build: Build) {
  const run = createRun(level, build)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < level.limit) f = run.step()
    return f.status === 'success'
  } finally { run.free() }
}
function storage(entries: [string, string][]) {
  const store = new Map(entries)
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  })
  return store
}

// The trays as round nine released them.
const ROUND_NINE: Record<string, Level['stock']> = {
  gali1: { plank: 2, crate: 1, goat: 1 }, gali2: { plank: 2, wheel: 2, goat: 1 },
  gali3: { plank: 3, bamboo: 3, goat: 1 }, gali4: { wheel: 2, tyre: 2, goat: 1, bamboo: 1 },
  chhat1: { balloon: 2, bamboo: 1 }, chhat2: { balloon: 2, fan: 1, bamboo: 1 },
  chhat3: { brick: 2, bamboo: 1, balloon: 2, fan: 1 }, chhat4: { bamboo: 3, charpai: 2, fan: 2 },
  rasoi1: { roller: 1, balloon: 2, stove: 1 }, rasoi2: { bamboo: 2, roller: 2, balloon: 1 },
  rasoi3: { tyre: 1, bamboo: 2, roller: 1, balloon: 1, stove: 1 },
  rasoi4: { tyre: 2, bamboo: 1, balloon: 1, engine: 1, roller: 1 },
}

describe.each(early)('$id tray', level => {
  const { cheap, obvious } = level.solutions
  const stocked = (Object.keys(level.stock) as Kind[]).filter(k => level.stock[k]! > 0)
  test('holds the reference parts and the ✦ part, plus at most one named decoy', () => {
    const needed = new Set([...kinds(cheap), ...kinds(obvious), ...(level.silly ? [level.silly] : [])])
    const others = stocked.filter(k => !needed.has(k))
    expect(others.length).toBeLessThanOrEqual(1)
    expect(others, 'unexplained decoy').toEqual(DECOYS[level.id] ? [DECOYS[level.id]] : [])
    for (const k of needed) expect(level.stock[k] ?? 0, k).toBeGreaterThanOrEqual(Math.max(most(cheap, k), most(obvious, k), 1))
  })
  // Shuru is new in round twelve: round nine released no tray for it. A board a later round
  // replaced (Rasoi 3 in round fourteen) is checked on its archive, the board round ten trimmed.
  if (!level.tutorial) test('only lost the parts recorded in `trimmed`', () => {
    const was = boardAt(level.id, 4) ?? level
    expect(stockBefore(was)).toEqual(ROUND_NINE[level.id])
    for (const k of Object.keys(trimmed[was.id] ?? {}) as Kind[]) expect(was.stock[k] ?? 0, k).toBe(0)
  })
})

test('every trimmed puzzle is an early one', () => {
  for (const id of Object.keys(trimmed)) expect(early.map(l => l.id), id).toContain(id.replace(/-v\d+$/, ''))
  // Round fourteen replaced Rasoi 3: its stove went with the board it was trimmed from.
  expect(trimmed['rasoi3-v6']).toEqual({ stove: 1 })
  expect(archivedById.get('rasoi3-v6')).toBe(boardAt('rasoi3', 4))
})

// A real round-nine machine: float the ladoo with a balloon over the stove. It won Rasoi 3
// for ₹77, one star, without the gulel the puzzle is about.
// Round fourteen replaced Rasoi 3, so the board round ten trimmed is the archived rasoi3-v6, and
// the records and links below are those of that board.
const rasoi3 = boardAt('rasoi3', 4)!, V6 = rasoi3.id
const before: Level = { ...rasoi3, stock: stockBefore(rasoi3) }
const anyBoard = (id: string) => levels.find(l => l.id === id) ?? archivedById.get(id)!
// A link the game wrote before round fourteen (share version 6 or older) for Rasoi 3.
const oldLink = (b: Build, v = 6) => '#c=u' + Buffer.from(JSON.stringify({ v, l: 'rasoi3', w: 0,
  p: b.parts.map(p => [p.id, Object.keys(PARTS).indexOf(p.kind), p.x, p.y, p.rot, +!!p.flip]),
  j: b.joints.map(j => [j.a, j.ai, j.b, j.bi, Object.keys(JOINTS).indexOf(j.kind)]) })).toString('base64url')
const floated: Build = {
  parts: [{ id: 'b', kind: 'balloon', x: 436, y: 345, rot: 0 }, { id: 's', kind: 'stove', x: 384, y: 529, rot: 0 }],
  joints: [{ kind: 'nail', a: 'cargo', ai: 2, b: 'b', bi: 1 }],
}

describe('the round-nine float machine', () => {
  test('was legal and won before, and needs the stove the tray lost', () => {
    expect(legal(before, floated)).toBe(true)
    expect(wins(before, floated)).toBe(true)
    expect(legal(rasoi3, floated)).toBe(false)
  })
})

describe('old saves with a trimmed part', () => {
  const best = score(before, floated)
  const old = {
    revision: 4, streak: 0, lastDaily: 0, muted: true, wind: false, rain: false,
    builds: { rasoi3: floated, rasoi2: byId('rasoi2').solutions.obvious },
    winners: { rasoi3: floated, rasoi2: byId('rasoi2').solutions.cheap },
    best: { rasoi3: best, rasoi2: score(byId('rasoi2'), byId('rasoi2').solutions.cheap) },
    tries: { rasoi3: 3, rasoi2: 1 },
  }
  test('drop the lost part from the draft and the whole best machine, keeping the score, tries and unlock', () => {
    const store = storage([['jugaad.3', JSON.stringify(old)]])
    const book = load()
    // The draft keeps its balloon and the nail to the ladoo; only the stove is gone.
    expect(book.builds[V6]).toEqual({ parts: [floated.parts[0]], joints: floated.joints })
    expect(legal(rasoi3, book.builds[V6])).toBe(true)
    expect(book.winners[V6]).toBeUndefined()
    expect(book.best[V6]).toEqual(best)
    expect(book.tries[V6]).toBe(3)
    expect(unlocked(book, 'rasoi4')).toBe(true)
    expect(book.builds.rasoi2).toEqual(old.builds.rasoi2)
    expect(book.winners.rasoi2).toEqual(old.winners.rasoi2)
    expect(book.muted).toBe(true)
    // Written back, so the next load starts clean, and loading again changes nothing.
    const written = store.get('jugaad.4')!
    expect(JSON.parse(written).builds[V6]).toEqual(book.builds[V6])
    expect(JSON.parse(written).winners[V6]).toBeUndefined()
    expect(load()).toEqual(book)
    expect(store.get('jugaad.4')).toBe(written)
    vi.unstubAllGlobals()
  })
  test('a draft keeps the parts of a trimmed kind the tray still holds, and drops the joints of the rest', () => {
    // A tray that kept one of two stoves: the first stays, the second and its joint go.
    const draft: Build = {
      parts: [...floated.parts, { id: 't', kind: 'stove', x: 900, y: 529, rot: 0 }],
      joints: [...floated.joints, { kind: 'nail', a: 't', ai: 0, b: 'b', bi: 0 }, { kind: 'rope', a: 's', ai: 0, b: 'b', bi: 2 }],
    }
    const tray: Level = { ...rasoi3, stock: { ...rasoi3.stock, stove: 1 }, budget: 500 }
    const kept = trimDraft(tray, { stove: 1 }, draft)!
    expect(kept.parts.map(p => p.id)).toEqual(['b', 's'])
    expect(kept.joints).toEqual([floated.joints[0], draft.joints[2]])
    expect(trimDraft(tray, { stove: 1 }, kept)).toEqual(kept)
    // A tray with none left loses every stove and every joint that held one.
    expect(trimDraft(rasoi3, { stove: 1 }, draft)).toEqual({ parts: [floated.parts[0]], joints: floated.joints })
  })
  test('keep a machine that still fits the tray, so Restore best still works', () => {
    const cheap = rasoi3.solutions.cheap
    storage([['jugaad.3', JSON.stringify({ ...old, builds: { rasoi3: cheap }, winners: { rasoi3: cheap } })]])
    const book = load()
    expect(book.builds[V6]).toEqual(cheap)
    expect(book.winners[V6]).toEqual(cheap)
    for (const [id, b] of Object.entries(book.winners)) expect(legal(anyBoard(id), b), id).toBe(true)
    vi.unstubAllGlobals()
  })
  test('a round-eight save is archived first and then trimmed', () => {
    storage([['jugaad.3', JSON.stringify({ ...old, revision: 3 })]])
    const book = load()
    expect(book.winners[V6]).toBeUndefined()
    expect(book.builds[V6]).toEqual({ parts: [floated.parts[0]], joints: floated.joints })
    expect(book.best[V6]).toEqual(best)
    vi.unstubAllGlobals()
  })
})

describe('old share links with a trimmed part', () => {
  test('open watch-only on the same, unchanged board, and say why truthfully', async () => {
    const shared = await decode(oldLink(floated, 4), levels, sandbox)
    expect(shared.level).toBe(rasoi3)
    // Round fourteen archived the board, so it is an older board now and the card says so; it
    // still runs exactly as it did. Before then such a link was trimmed but not stale.
    expect(shared.stale).toBe(true)
    expect(shared.trimmed).toBe(true)
    expect(watchOnly('trimmed')).toBe("This build uses a part no longer in this puzzle's tray. You can watch it, but not edit it.")
    expect(watchOnly('trimmed')).not.toMatch(/older|differently|version/)
    expect(watchOnly('stale')).toMatch(/may run differently/)
    expect(shared.build.parts.map(p => p.kind)).toEqual(['balloon', 'stove'])
    expect(shared.build.joints).toHaveLength(1)
    expect(wins(shared.level, shared.build)).toBe(true)
  })
  test('current links stay playable', async () => {
    for (const id of ['rasoi3', 'gali1']) {
      // The current Rasoi 3 is round fourteen's board.
      const level = byId(id), build = level.solutions.obvious
      const shared = await decode(await encode(level, build), levels, sandbox)
      expect(shared.level, id).toBe(level)
      expect(shared.stale, id).toBe(false)
      expect(shared.trimmed, id).toBe(false)
    }
    // Gali 1 with its crate: a part this tray kept.
    expect(kinds(byId('gali1').solutions.obvious)).toContain('crate')
  })
  test('links that never fit the tray are still refused', async () => {
    const fan: Build = { parts: [{ id: 'f', kind: 'fan', x: 900, y: 500, rot: 0 }], joints: [] }
    await expect(decode(oldLink(fan), levels, sandbox)).rejects.toThrow()
    const two: Build = { ...floated, parts: [...floated.parts, { id: 't', kind: 'stove', x: 900, y: 529, rot: 0 }] }
    await expect(decode(oldLink(two), levels, sandbox)).rejects.toThrow()
    await expect(decode(await encode(byId('rasoi3'), fan), levels, sandbox)).rejects.toThrow()
  })
})

test('the on/off settings load only as true or false', () => {
  for (const [value, read] of [[true, true], [false, false], ['yes', undefined], [1, undefined], [null, undefined]] as const) {
    storage([['jugaad.3', JSON.stringify({ revision: 4, builds: {}, winners: {}, best: {}, tries: {}, pathOff: value, bottomTray: value })]])
    const book = load()
    expect(book.pathOff, String(value)).toBe(read)
    expect(book.bottomTray, String(value)).toBe(read)
    vi.unstubAllGlobals()
  }
})
