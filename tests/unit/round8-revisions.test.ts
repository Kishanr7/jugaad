import { beforeAll, describe, expect, test, vi } from 'vitest'
import { released } from '../round8-replays'
import { released as rasoiReleased } from '../rasoi-replays'
import { levels } from '../../src/levels'
import { archivedBoards, boardAt, replaced, REVISION } from '../../src/levels/replaced'
import { decode, encode, legal, VERSION } from '../../src/links'
import { cost } from '../../src/parts'
import { load, sandbox, save, score, unlocked, win } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Level } from '../../src/types'

// Round eight replaced Gali 7, Chhat 5 and Rasoi 7. Their released boards stay archived like
// round seven's Rasoi 1 and 5: old links replay there watch-only, and old saves move off the new ids.
const ids = ['gali7', 'chhat5', 'rasoi7'] as const
const byId = (id: string) => levels.find(l => l.id === id)!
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

describe('the replaced boards are kept by revision', () => {
  test('one map per round, and the share version and save revision move together', () => {
    // Later rounds add their own maps (round eleven's is pinned in round11-puzzles.test.ts).
    expect([...replaced.keys()].sort().slice(0, 2)).toEqual([3, 4])
    expect([...replaced.get(3)!.keys()]).toEqual(['rasoi1', 'rasoi5'])
    expect([...replaced.get(4)!.keys()]).toEqual([...ids])
    expect(REVISION).toBeGreaterThanOrEqual(4)
    expect(VERSION).toBe(REVISION)
  })
  test('each archived board is the released one under its own id, outside the picker', () => {
    for (const id of ids) {
      const old = replaced.get(4)!.get(id)!
      expect(old.id).toBe(id + '-v3')
      expect(levels.some(l => l.id === old.id)).toBe(false)
      expect(old.title).not.toBe(byId(id).title)
      expect(wins(old, old.solutions.cheap)).toBe(true)
      // Round thirteen archived Gali 7 again (gali7-v5), after this one.
      expect(archivedBoards(id)[0]).toEqual(old)
    }
  })
  test('a link opens the board that was live when it was written', () => {
    expect(boardAt('rasoi1', 2)?.id).toBe('rasoi1-v2')
    expect(boardAt('rasoi1', 3)).toBeUndefined()
    for (const id of ids) {
      expect(boardAt(id, 2)?.id).toBe(id + '-v3')
      expect(boardAt(id, 3)?.id).toBe(id + '-v3')
      // A round-eight link opens the round-eight board, archived only if a later round replaced it
      // (Gali 7 in round thirteen; Chhat 5 and Rasoi 7 in round fourteen).
      expect(boardAt(id, 4)).toBe(archivedBoards(id)[1])
      expect(boardAt(id, 1)).toBeUndefined()
    }
    expect(boardAt('gali6', 2)).toBeUndefined()
  })
})

describe('old share links', () => {
  test.each(released)('v$v $title link still wins on its original watch-only board', async ({ id, title, hash, price }) => {
    const { level, build, stale } = await decode(hash, levels, sandbox)
    expect(stale).toBe(true)
    expect(level.id).toBe(id + '-v3')
    expect(level.title).toBe(title)
    expect(legal(level, build)).toBe(true)
    expect(cost(build)).toBe(price)
    expect(wins(level, build)).toBe(true)
  })
  test('round-seven links for Rasoi 1 and 5 keep their own archived boards', async () => {
    for (const { hash, title } of rasoiReleased) {
      const { level, stale } = await decode(hash, levels, sandbox)
      expect(stale).toBe(true)
      expect(level.title).toBe(title)
    }
  })
  test('new links for the new boards replay and can be beaten', async () => {
    for (const id of ids) {
      const current = byId(id)
      const fresh = await decode(await encode(current, current.solutions.cheap), levels, sandbox)
      expect(fresh.stale).toBe(false)
      expect(fresh.level).toBe(current)
      expect(fresh.build.joints).toEqual(current.solutions.cheap.joints)
    }
  })
  test('v2 and v3 links on unchanged puzzles stay playable, and a link from a newer game is watch-only', async () => {
    const l = byId('gali6')
    for (const v of [2, 3, 4]) {
      const url = '#c=u' + Buffer.from(JSON.stringify({ v, l: l.id, w: 0, p: [], j: [] })).toString('base64url')
      const data = await decode(url, levels, sandbox)
      expect(data.level).toBe(l)
      expect(data.stale).toBe(false)
    }
    const next = '#c=u' + Buffer.from(JSON.stringify({ v: VERSION + 1, l: l.id, w: 0, p: [], j: [] })).toString('base64url')
    expect((await decode(next, levels, sandbox)).stale).toBe(true)
  })
})

describe('old saves', () => {
  test('a round-seven tab saving last cannot replace a new win or its archive', () => {
    const old = boardAt('gali7', 3)!, current = byId('gali7')
    const oldWin = old.solutions.cheap, newWin = current.solutions.cheap
    const legacy = { rasoiRevision: 3, winners: { gali7: oldWin }, best: { gali7: score(old, oldWin) } }
    const store = storage([['jugaad.2', JSON.stringify(legacy)]])
    try {
      const book = load()
      expect(store.get('jugaad.2')).toBe(JSON.stringify(legacy))
      win(book, 'gali7', score(current, newWin), undefined, newWin)
      expect(save(book)).toBe(true)
      store.set('jugaad.2', JSON.stringify({ ...legacy, muted: true }))
      const again = load()
      expect(again.winners).toEqual({ 'gali7-v3': oldWin, gali7: newWin })
      expect(again).toEqual(book)
    } finally { vi.unstubAllGlobals() }
  })
  test('a mixed preview save keeps both the four-plank win and the earlier two-plank archive', () => {
    // The four-plank board of round eight is archived as gali7-v5 since round thirteen.
    const old = boardAt('gali7', 3)!, eight = boardAt('gali7', 4)!
    const book = load()
    win(book, old.id, score(old, old.solutions.cheap), undefined, old.solutions.cheap)
    win(book, 'gali7', score(eight, eight.solutions.cheap), undefined, eight.solutions.cheap)
    storage([['jugaad.2', JSON.stringify({ ...book, revision: 4, rasoiRevision: 3 })]])
    try {
      const moved = load()
      expect(moved.winners).toEqual({ [old.id]: old.solutions.cheap, [eight.id]: eight.solutions.cheap })
      expect(moved.best[eight.id]).toEqual(book.best.gali7)
      expect(load()).toEqual(moved)
    } finally { vi.unstubAllGlobals() }
  })
  test('an unreadable machine cannot erase a streak, a valid win or a sibling draft', () => {
    const l = byId('gali6'), good = l.solutions.cheap
    const best = { gali6: score(l, good) }
    const legacy = {
      rasoiRevision: 3, streak: 8, lastDaily: 42, best, tries: { gali7: 5 },
      builds: {
        gali7: { parts: null, joints: [] }, gali6: good,
        chhat5: { parts: [{ ...good.parts[0], kind: { toString: null } }], joints: [] },
      },
      winners: { chhat5: { parts: [null], joints: [] }, rasoi7: { parts: [], joints: [null] }, gali6: good },
    }
    storage([['jugaad.2', JSON.stringify(legacy)]])
    try {
      const book = load()
      expect(book).toMatchObject({ streak: 8, lastDaily: 42, best, tries: { 'gali7-v3': 5 } })
      expect(book.builds).toEqual({ gali6: good })
      expect(book.winners).toEqual({ gali6: good })
      book.muted = true
      expect(save(book)).toBe(true)
      expect(load()).toEqual(book)
    } finally { vi.unstubAllGlobals() }
  })
  test('a round-seven save retires only the three replaced records, keeps unlocks and survives a reload', async () => {
    const old = load()
    Object.assign(old, { muted: true, wind: true, bottomTray: true, rain: true, streak: 4, lastDaily: 9 })
    for (const { id, hash, v } of released) {
      if (v !== 3) continue
      const { level, build } = await decode(hash, levels, sandbox)
      old.builds[id] = build
      old.tries[id] = 3
      win(old, id, score(level, build), undefined, build)
    }
    for (const id of ['gali6', 'rasoi1', 'chhat4', 'day3']) {
      const b = levels[0].solutions.cheap
      old.builds[id] = b
      old.tries[id] = 1
      win(old, id, score(levels[0], b), undefined, b)
    }
    const store = storage([['jugaad.2', JSON.stringify({ ...old, rasoiRevision: 3 })]])
    try {
      const book = load()
      expect(book).toMatchObject({ muted: true, wind: true, bottomTray: true, rain: true, streak: 4, lastDaily: 9 })
      for (const field of ['builds', 'winners', 'tries', 'best'] as const) {
        for (const id of ids) {
          expect(book[field][id]).toBeUndefined()
          expect(book[field][id + '-v3']).toEqual(old[field][id])
        }
        for (const id of ['gali6', 'rasoi1', 'chhat4', 'day3']) expect(book[field][id]).toEqual(old[field][id])
        expect(book[field]['rasoi1-v2']).toBeUndefined()
      }
      expect(JSON.parse(store.get('jugaad.4')!).revision).toBe(REVISION)
      for (const next of ['gali8', 'chhat6', 'rasoi8']) expect(unlocked(book, next)).toBe(true)
      expect(load()).toEqual(book)
      for (const id of ids) {
        const l = byId(id), b = l.solutions.cheap
        book.tries[id] = 1
        book.builds[id] = b
        win(book, id, score(l, b), undefined, b)
        expect(book.best[id].stars).toBe(3)
      }
      expect(save(book)).toBe(true)
      expect(load()).toEqual(book)
    } finally { vi.unstubAllGlobals() }
  })
  test('a save from before round seven moves each record to the board it was played on', () => {
    const b: Build = { parts: [], joints: [] }
    const s = score(levels[0], levels[0].solutions.cheap)
    const old = { builds: { rasoi1: b, gali7: b }, winners: {}, best: { rasoi1: s, gali7: s }, tries: { rasoi1: 2, gali7: 5 } }
    storage([['jugaad.2', JSON.stringify(old)]])
    try {
      const book = load()
      expect(book.best).toEqual({ 'rasoi1-v2': s, 'gali7-v3': s })
      expect(book.tries).toEqual({ 'rasoi1-v2': 2, 'gali7-v3': 5 })
      expect(unlocked(book, 'rasoi2')).toBe(true)
      expect(unlocked(book, 'gali8')).toBe(true)
      expect(unlocked(book, 'chhat6')).toBe(false)
    } finally { vi.unstubAllGlobals() }
  })
  test('a save already on this revision keeps its records where they are', () => {
    const b = byId('gali7').solutions.cheap
    const book = { builds: { gali7: b }, winners: { gali7: b }, best: { gali7: score(byId('gali7'), b) }, tries: { gali7: 1 }, revision: REVISION }
    storage([['jugaad.2', JSON.stringify(book)]])
    try {
      const loaded = load()
      expect(loaded.builds.gali7).toEqual(b)
      expect(loaded.best['gali7-v3']).toBeUndefined()
    } finally { vi.unstubAllGlobals() }
  })
})
