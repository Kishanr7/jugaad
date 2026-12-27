import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { levels } from '../../src/levels'
import { boardAt, replaced } from '../../src/levels/replaced'
import { decode, encode } from '../../src/links'
import { JOINTS, PARTS } from '../../src/parts'
import { load, sandbox, score, unlocked } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import { place, slotLabel } from '../../src/slots'
import { verbFor } from '../../src/verbs'
import { winLine } from '../../src/verdict'
import type { Build, Kind, Level } from '../../src/types'

// Round thirteen: fresh testers called Shuru fill-in-the-blank. The labels named the answer, the
// trays held only winners, and any win earned three stars. Now each puzzle asks one small choice
// (which part, which spot, how many), the spots say where and not what, and the stars follow the
// usual bands: three for the cheapest answer, two for a dearer one. Hints still never cap them.
const byId = (id: string) => levels.find(l => l.id === id)!
beforeAll(initPhysics)
afterEach(() => vi.unstubAllGlobals())

// Fill the spots through the editor's own path; a refusal comes back as its reason.
function fill(level: Level, fills: [string, Kind][]): Build | string {
  let b: Build = { parts: [], joints: [] }
  for (const [slot, kind] of fills) {
    const next = place(level, b, slot, kind)
    if (typeof next === 'string') return next
    b = next
  }
  return b
}
function outcome(level: Level, fills: [string, Kind][]) {
  const b = fill(level, fills)
  if (typeof b === 'string') return b
  const run = createRun(level, b)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < level.limit) f = run.step()
    return f.status === 'success' ? `win ${score(level, b).stars}★` : 'miss'
  } finally { run.free() }
}

describe('each Shuru puzzle is one small choice', () => {
  test('Shuru 1: which part rolls? The wheel at three stars, the dearer tyre at two, never the crate', () => {
    const l = byId('shuru1')
    expect(l.stock).toEqual({ wheel: 1, tyre: 1, crate: 1 })
    expect(outcome(l, [])).toBe('miss')
    expect(outcome(l, [['hub', 'wheel']])).toBe('win 3★')
    expect(outcome(l, [['hub', 'tyre']])).toBe('win 2★')
    expect(outcome(l, [['hub', 'crate']])).toBe('miss')
  })
  test('Shuru 2: a plank spans the gap; a crate drops into it', () => {
    const l = byId('shuru2')
    expect(outcome(l, [['gap', 'plank']])).toBe('win 3★')
    expect(outcome(l, [['gap', 'crate']])).toBe('miss')
  })
  test('Shuru 3: the brick, dropped on the far end of the seesaw, is the only throw', () => {
    const l = byId('shuru3')
    const results = Object.fromEntries(['dropL', 'dropR'].flatMap(spot => (['brick', 'wheel'] as Kind[]).map(k =>
      [`${spot} ${k}`, outcome(l, [['beam', 'plank'], [spot, k]])])))
    expect(results).toEqual({ 'dropL brick': 'miss', 'dropL wheel': 'miss', 'dropR brick': 'win 3★', 'dropR wheel': 'miss' })
    expect(outcome(l, [['beam', 'plank'], ['dropL', 'wheel'], ['dropR', 'brick']])).toBe('miss')
    expect(outcome(l, [['dropR', 'brick']])).toBe('miss')
  })
  test('Shuru 5: one balloon can’t lift the crate, in either spot; two can', () => {
    const l = byId('shuru5')
    expect(l.fixtures.find(f => f.id === l.goal!.target)!.kind).toBe('crate')
    expect(outcome(l, [['lift', 'balloon']])).toBe('miss')
    expect(outcome(l, [['lift2', 'balloon']])).toBe('miss')
    expect(outcome(l, [['lift', 'brick'], ['lift2', 'balloon']])).toBe('miss')
    expect(outcome(l, [['lift', 'balloon'], ['lift2', 'balloon']])).toBe('win 3★')
  })
  test('Shuru 6: three spots, four parts, and a budget that buys only one working set', () => {
    const l = byId('shuru6')
    expect(l.slots!.length).toBe(3)
    expect(Object.values(l.stock).reduce((a, b) => a + (b ?? 0), 0)).toBe(4)
    expect(outcome(l, [['hub', 'wheel'], ['gap1', 'plank'], ['gap2', 'bamboo']])).toBe('win 3★')
    expect(outcome(l, [['hub', 'wheel'], ['gap1', 'bamboo'], ['gap2', 'plank']])).toBe('miss')
    expect(outcome(l, [['hub', 'tyre'], ['gap1', 'plank'], ['gap2', 'bamboo']])).toBe('Over budget!')
    expect(outcome(l, [['hub', 'tyre'], ['gap1', 'bamboo'], ['gap2', 'plank']])).toBe('Over budget!')
    expect(outcome(l, [['hub', 'wheel'], ['gap2', 'bamboo']])).toBe('miss')
  })
})

describe('the spots and the stars', () => {
  test('every Shuru spot says where, never what: no part the player chooses between is named', () => {
    for (const l of levels.filter(l => l.world === 'Shuru')) for (const s of l.slots!) {
      const text = slotLabel(s, k => verbFor(k, l), l.stock)
      expect(s.hint, `${l.id} ${s.id}`).toBeTruthy()
      expect(text.length).toBeLessThanOrEqual(24)
      // The plank of Shuru 3 may be named: its own spot takes nothing else, so it isn't the choice.
      for (const k of Object.keys(l.stock) as Kind[]) if (l.id !== 'shuru3' || k !== 'plank') expect(text.toLowerCase(), `${l.id} ${s.id}`).not.toContain(PARTS[k].name.toLowerCase())
    }
  })
  test('stars follow the price, and hints never cap them on a first-steps board', () => {
    const one = byId('shuru1'), tyre = one.solutions.obvious
    expect(tyre.parts[0].kind).toBe('tyre')
    expect(score(one, tyre).stars).toBe(2)
    expect(score(one, one.solutions.cheap, true).stars).toBe(3)
    expect(score(one, one.solutions.cheap).champion).toBe(false)
    expect(winLine(score(one, one.solutions.cheap), 29, '', false, true)).toBe('Solved with the cheapest parts!')
    expect(winLine(score(one, tyre), 29, '', false, true)).toContain('★★★ at ₹29 or less')
  })
})

describe('Shuru saves and links from round twelve', () => {
  test('the changed Shuru boards are archived; a cleared Shuru 6 on its old board still opens the worlds', () => {
    expect([...replaced.get(6)!.keys()].filter(id => id.startsWith('shuru')).sort()).toEqual(['shuru1', 'shuru2', 'shuru3', 'shuru5', 'shuru6'])
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
    const best: Record<string, unknown> = {}, winners: Record<string, Build> = {}
    for (let n = 1; n <= 6; n++) {
      const old = boardAt('shuru' + n, 5) ?? byId('shuru' + n)
      best['shuru' + n] = score(old, old.solutions.cheap)
      winners['shuru' + n] = old.solutions.cheap
    }
    store.set('jugaad.4', JSON.stringify({ revision: 5, builds: {}, best, winners, tries: {}, lastDaily: 0, streak: 0, muted: false, wind: false, rain: false }))
    const book = load()
    for (const id of ['shuru1', 'shuru2', 'shuru3', 'shuru5', 'shuru6']) {
      expect(book.best[id], id).toBeUndefined()
      expect(book.best[id + '-v5'], id).toEqual(best[id])
    }
    // Shuru 4 did not change, so its record stays.
    expect(book.best.shuru4).toEqual(best.shuru4)
    for (const id of ['shuru2', 'shuru3', 'shuru6', 'gali1', 'chhat1', 'rasoi1']) expect(unlocked(book, id), id).toBe(true)
    expect(unlocked(book, 'gali2')).toBe(false)
  })
  test('a round-twelve Shuru link replays watch-only on its old board', async () => {
    const old = boardAt('shuru3', 5)!, b = old.solutions.cheap
    const wire = { v: 5, l: 'shuru3', w: 0, p: b.parts.map(p => [p.id, Object.keys(PARTS).indexOf(p.kind), p.x, p.y, p.rot, +!!p.flip]),
      j: b.joints.map(j => [j.a, j.ai, j.b, j.bi, Object.keys(JOINTS).indexOf(j.kind)]) }
    const opened = await decode('#c=u' + Buffer.from(JSON.stringify(wire)).toString('base64url'), levels, sandbox)
    expect(opened.stale).toBe(true)
    expect(opened.level.id).toBe('shuru3-v5')
    const fresh = await decode(await encode(byId('shuru3'), byId('shuru3').solutions.cheap), levels, sandbox)
    expect(fresh.stale).toBe(false)
  })
})
