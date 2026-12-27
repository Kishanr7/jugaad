import { readFileSync } from 'node:fs'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { levels, dailies } from '../../src/levels'
import { after } from '../../src/after'
import { clue, first } from '../../src/clues'
import { decode, encode, legal } from '../../src/links'
import { reaction } from '../../src/neighbours'
import { anchor } from '../../src/parts'
import { load, sandbox, score, unlocked, win, type RecordBook } from '../../src/progress'
import { REVISION } from '../../src/levels/replaced'
import { createRun, initPhysics } from '../../src/sim'
import type { Anchor, Build, Joint, Kind, Level, Part, Slot } from '../../src/types'

// Round twelve: playtesters said the idea was solid but the physics and the play were confusing.
// Shuru is a new first world of six one-idea puzzles. Each part snaps into a fixed slot and
// joins itself. Round thirteen made each puzzle a small choice (see round13-shuru.test.ts).
const shuru = levels.filter(l => l.world === 'Shuru')
const byId = (id: string) => levels.find(l => l.id === id)!
const read = (f: string) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8')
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
// What the board holds when these slots hold these parts: each part takes its slot's id and pose,
// and a slot joint is made once both of its ends exist.
function filled(level: Level, choice: Record<string, Kind>): Build {
  const slots = level.slots!.filter(s => choice[s.id])
  const parts: Part[] = slots.map(s => ({ id: s.id, kind: choice[s.id], x: s.x, y: s.y, rot: s.rot, ...(s.flip ? { flip: true } : {}) }))
  const ids = new Set([...level.fixtures.map(f => f.id), ...parts.map(p => p.id)])
  const joints: Joint[] = slots.flatMap(s => (s.joints ?? []).filter(j => ids.has(j.to))
    .map(j => ({ kind: j.kind, a: s.id, ai: j.dot as Anchor, b: j.to, bi: j.toDot as Anchor })))
  return { parts, joints }
}
// Every way to fill the slots from the tray: each slot empty or holding one part it takes.
function fillings(level: Level) {
  let out: Record<string, Kind>[] = [{}]
  for (const s of level.slots!) out = out.flatMap(c => [c, ...s.kinds.map(k => ({ ...c, [s.id]: k }))])
  return out.filter(c => {
    const used: Partial<Record<Kind, number>> = {}
    for (const k of Object.values(c)) used[k] = (used[k] ?? 0) + 1
    return (Object.keys(used) as Kind[]).every(k => used[k]! <= (level.stock[k] ?? 0))
  })
}
function storage(entries: [string, string][] = []) {
  const store = new Map(entries)
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  })
  return store
}

test('Shuru is the first world: six tutorial puzzles with slots, then Gali 1', () => {
  expect(shuru.map(l => l.id)).toEqual(['shuru1', 'shuru2', 'shuru3', 'shuru4', 'shuru5', 'shuru6'])
  expect(levels.slice(0, 6)).toEqual(shuru)
  expect(levels[6].id).toBe('gali1')
  for (const l of shuru) {
    expect(l.tutorial, l.id).toBe(true)
    expect(l.slots!.length, l.id).toBeGreaterThanOrEqual(1)
    expect(l.slots!.length, l.id).toBeLessThanOrEqual(3)
    expect(l.silly, l.id).toBeUndefined()
    expect(l.goal?.place, l.id).toBeTruthy()
    expect(first(l)?.trim(), l.id).toBeTruthy()
    expect(clue(l)?.trim(), l.id).toBeTruthy()
    expect(reaction(l, true, 1), l.id).toBeTruthy()
  }
  // No other world, and no daily, has slots or calls itself a tutorial.
  for (const l of [...levels, ...dailies].filter(l => l.world !== 'Shuru')) {
    expect(l.slots, l.id).toBeUndefined()
    expect(l.tutorial, l.id).toBeUndefined()
  }
  expect(dailies).toHaveLength(24)
})

describe.each(shuru)('$id · $title', level => {
  const slots = new Map<string, Slot>(level.slots!.map(s => [s.id, s]))
  // Round thirteen: a Shuru puzzle may have a dearer second answer (Shuru 1's tyre) as its obvious build.
  test('its answers are the slots filled, at the slots’ poses, with the slots’ joins', () => {
    for (const b of Object.values(level.solutions)) {
      for (const p of b.parts) {
        const s = slots.get(p.id)!
        expect(s, p.id).toBeTruthy()
        expect(s.kinds).toContain(p.kind)
        expect([p.x, p.y, p.rot, !!p.flip]).toEqual([s.x, s.y, s.rot, !!s.flip])
      }
      expect(b).toEqual(filled(level, Object.fromEntries(b.parts.map(p => [p.id, p.kind]))))
      // Slot joints join dots that touch.
      const pieces = new Map<string, Part>([...level.fixtures, ...b.parts].map(p => [p.id, p]))
      for (const j of b.joints) if (j.kind === 'nail' || j.kind === 'hinge') {
        const a = anchor(pieces.get(j.a)!, j.ai), c = anchor(pieces.get(j.b)!, j.bi)
        expect(Math.hypot(a.x - c.x, a.y - c.y), `${j.a}-${j.b}`).toBeLessThan(1e-6)
      }
      expect(legal(level, b)).toBe(true)
    }
  })
  test('the tray holds what the slots need, plus at most two wrong choices', () => {
    // Round thirteen: every Shuru puzzle is a choice, so even Shuru 1 and 2 carry a wrong part.
    const needed = new Set(Object.values(level.solutions).flatMap(b => b.parts.map(p => p.kind)))
    const extra = (Object.keys(level.stock) as Kind[]).filter(k => !needed.has(k))
    expect(extra.length).toBeLessThanOrEqual(2)
    // Every part in the tray fits a slot, so every wrong choice can be tried.
    for (const k of Object.keys(level.stock) as Kind[]) expect(level.slots!.some(s => s.kinds.includes(k)), k).toBe(true)
    // Only Shuru 6 uses the budget as part of the choice; every other filling fits it.
    if (level.id !== 'shuru6')
      for (const c of fillings(level)) expect(legal(level, filled(level, c)), JSON.stringify(c)).toBe(true)
  })
  test('the answers win, the empty board fails, and so does every wrong choice', () => {
    expect(wins(level, level.solutions.cheap)).toBe(true)
    expect(wins(level, { parts: [], joints: [] })).toBe(false)
    const right = new Set(Object.values(level.solutions).map(b => JSON.stringify(Object.fromEntries(b.parts.map(p => [p.id, p.kind])))))
    // A filling over the budget can't be built (Shuru 6), so it is no choice.
    const all = fillings(level).filter(c => legal(level, filled(level, c)))
    expect(all.length).toBeGreaterThanOrEqual(3)
    for (const c of all) expect(wins(level, filled(level, c)), JSON.stringify(c)).toBe(right.has(JSON.stringify(c)))
  })
  test('the cheapest answer earns three stars, with or without the hint and sketch', () => {
    expect(score(level, level.solutions.cheap)).toMatchObject({ stars: 3, champion: false })
    expect(score(level, level.solutions.cheap, true).stars).toBe(3)
  })
  test('a share link opens the same machine', async () => {
    const opened = await decode(await encode(level, level.solutions.cheap), levels, sandbox)
    expect(opened.level).toBe(level)
    expect(opened.build.parts.map(p => [p.id, p.kind, p.x, p.y, p.rot])).toEqual(level.solutions.cheap.parts.map(p => [p.id, p.kind, p.x, p.y, p.rot]))
  })
})

describe('who starts where', () => {
  const book = (): RecordBook => { storage(); return load() }
  test('a new player starts in Shuru and opens the other worlds by finishing Shuru 6', () => {
    const b = book()
    expect(unlocked(b, 'shuru1')).toBe(true)
    for (const id of ['shuru2', 'gali1', 'chhat1', 'rasoi1', 'gali2']) expect(unlocked(b, id), id).toBe(false)
    expect(unlocked(b, 'sandbox')).toBe(true)
    expect(unlocked(b, 'daily3')).toBe(true)
    for (const l of shuru) {
      expect(unlocked(b, l.id), l.id).toBe(true)
      expect(unlocked(b, 'gali1')).toBe(false)
      win(b, l.id, score(l, l.solutions.cheap), undefined, l.solutions.cheap)
    }
    for (const id of ['gali1', 'chhat1', 'rasoi1']) expect(unlocked(b, id), id).toBe(true)
    expect(unlocked(b, 'gali2')).toBe(false)
  })
  test('five tries open the next step, as in every world, Shuru 6 included', () => {
    const b = book()
    b.tries.shuru1 = 5
    expect(unlocked(b, 'shuru2')).toBe(true)
    expect(unlocked(b, 'shuru3')).toBe(false)
    b.tries.shuru6 = 4
    expect(unlocked(b, 'gali1')).toBe(false)
    b.tries.shuru6 = 5
    expect(unlocked(b, 'gali1')).toBe(true)
  })
  test('a daily or the sandbox played first still leaves a new player in Shuru', () => {
    const b = book()
    b.tries.day3 = 2
    b.tries.sandbox = 4
    win(b, 'day3', score(dailies[2], dailies[2].solutions.cheap), 3)
    expect(unlocked(b, 'gali1')).toBe(false)
    expect(unlocked(b, 'shuru2')).toBe(false)
  })
  test('an old save keeps Gali, Chhat and Rasoi open and sees Shuru as an optional world', () => {
    const gali1 = byId('gali1')
    const old = { revision: REVISION, tries: { gali1: 1, chhat3: 2 }, best: { gali1: score(gali1, gali1.solutions.cheap) },
      builds: {}, winners: { gali1: gali1.solutions.cheap }, lastDaily: 0, streak: 0, muted: false, wind: false, rain: false }
    const store = storage([['jugaad.4', JSON.stringify(old)]])
    const b = load()
    // Nothing moved: no migration, no rewrite of the save.
    expect(store.get('jugaad.4')).toBe(JSON.stringify(old))
    expect(b.best.gali1).toEqual(old.best.gali1)
    for (const id of ['gali1', 'gali2', 'chhat1', 'rasoi1']) expect(unlocked(b, id), id).toBe(true)
    expect(unlocked(b, 'gali3')).toBe(false)
    expect(unlocked(b, 'chhat2')).toBe(false)
    for (const l of shuru) expect(unlocked(b, l.id), l.id).toBe(true)
  })
  test('a save with only tries, or only an archived board, counts as an old save', () => {
    const b = book()
    b.tries.rasoi2 = 1
    expect(unlocked(b, 'gali1')).toBe(true)
    const c = book()
    c.best['gali4-v4'] = { rupees: 99, count: 3, stars: 1, badge: false, champion: false }
    expect(unlocked(c, 'chhat1')).toBe(true)
  })
})

test('Next level after Shuru 6 is Gali 1, and Shuru leads the picker', () => {
  const six = byId('shuru6')
  expect(after(six, true, false, undefined, levels)).toEqual({ tweak: 'Tweak', forward: { action: 'next', label: 'Next level' } })
  expect(levels[levels.indexOf(six) + 1].id).toBe('gali1')
  // The picker lists worlds in the order their puzzles come, so Shuru's box is the first.
  expect([...new Set(levels.map(l => l.world))]).toEqual(['Shuru', 'Gali', 'Chhat', 'Rasoi'])
})

test('the depth floor exempts tutorial puzzles', () => {
  expect(read('scripts/depth.mts')).toMatch(/!EXEMPT\.has\(level\.id\) && !level\.tutorial/)
})
