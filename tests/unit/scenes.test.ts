import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { opening } from '../../src/clues'
import { dailies, levels } from '../../src/levels'
import { PARTS } from '../../src/parts'
import { pathCue } from '../../src/pathCue'
import { blank, load, save, type RecordBook } from '../../src/progress'
import { merge, progressText, readProgress } from '../../src/progressFile'
import { newParts, scenes, stageFor } from '../../src/scenes'
import { createRun, initPhysics } from '../../src/sim'
import { verb } from '../../src/verbs'
import type { Kind, Pose } from '../../src/types'

beforeAll(initPhysics)
type Film = Record<string, Pose[]>
function film(kind: Kind): Film {
  const { level, build } = stageFor(kind), run = createRun(level, build), out: Film = {}
  try {
    for (let i = 0; i <= scenes[kind].steps; i++) for (const [id, p] of Object.entries((i ? run.step() : run.frame()).poses)) (out[id] ??= []).push({ ...p })
  } finally { run.free() }
  return out
}
const moved = (f: Pose[]) => f.at(-1)!.x - f[0].x
const risen = (f: Pose[]) => f[0].y - Math.min(...f.map(p => p.y))
const turned = (f: Pose[]) => Math.max(...f.map(p => Math.abs(p.angle)))
const rolls = (f: Film) => { expect(moved(f.a)).toBeGreaterThan(120); expect(turned(f.a)).toBeGreaterThan(1) }
const spans = (f: Film) => {
  // The ladoo starts left of the hole, rests on the beam on its way, and ends past the beam's far end.
  const end = f.a.at(-1)!.x + PARTS[Object.keys(PARTS).find(k => PARTS[k as Kind].w / 2 + 5 === hole) as Kind].w / 2
  expect(f.b.at(-1)!.x).toBeGreaterThan(end); expect(Math.max(...f.b.map(p => p.y))).toBeLessThan(430)
}
let hole = 0
/** How high the ball comes back after its first landing. */
const rebound = (f: Pose[]) => { const hit = f.findIndex((p, i) => i > 0 && f[i + 1]?.y < p.y); return f[hit].y - Math.min(...f.slice(hit).map(p => p.y)) }
const landed = (f: Pose[]) => f.findIndex(p => p.y > 526)

// The word on the card, and what has to happen in its scene for that word to be true.
const told: Record<Kind, [string, (f: Film) => void]> = {
  wheel: ['rolls', rolls], tyre: ['grippy wheel', rolls], marble: ['rolls', rolls], ladoo: ['rolls', rolls],
  bamboo: ['light beam', spans], plank: ['spans gaps', spans], roller: ['short beam', spans],
  crate: ['big block', f => { expect(Math.abs(moved(f.a))).toBeLessThan(3); expect(f.b.at(-1)!.x).toBeLessThan(f.a[0].x - 50); expect(moved(f.b)).toBeGreaterThan(80) }],
  brick: ['weight', f => expect(risen(f.b)).toBeGreaterThan(120)],
  goat: ['walks, pushes', f => { expect(moved(f.a)).toBeGreaterThan(150); expect(moved(f.b)).toBeGreaterThan(120) }],
  fan: ['blows', f => { expect(moved(f.b)).toBeGreaterThan(200); expect(Math.abs(moved(f.a))).toBeLessThan(2) }],
  balloon: ['floats up', f => expect(risen(f.b)).toBeGreaterThan(150)],
  stove: ['balloon boost', f => { expect(risen(f.b)).toBeGreaterThan(100); expect(risen(f.d)).toBeLessThan(2) }],
  cooker: ['kicks', f => { expect(risen(f.a)).toBeGreaterThan(80); expect(f.a.at(-1)!.y).toBeGreaterThan(500) }],
  charpai: ['bounces', f => expect(rebound(f.b)).toBeGreaterThan(40)],
  mattress: ['big bounce', f => expect(rebound(f.b)).toBeGreaterThan(rebound(film('charpai').b) * 1.5)],
  bucket: ['catches', f => { expect(Math.abs(f.b.at(-1)!.x - f.a.at(-1)!.x)).toBeLessThan(20); expect(f.b.at(-1)!.y).toBeGreaterThan(f.a.at(-1)!.y) }],
  umbrella: ['slows falls', f => { expect(landed(f.c)).toBeGreaterThan(0); expect(landed(f.b)).toBeGreaterThan(landed(f.c) * 1.5) }],
  tumbler: ['slides', f => { expect(moved(f.a)).toBeGreaterThan(80); expect(Math.abs(f.a.at(-1)!.angle - f.a[0].angle)).toBeLessThan(.05) }],
  engine: ['turns a wheel', f => { expect(moved(f.a)).toBeGreaterThan(200); expect(turned(f.w1)).toBeGreaterThan(2) }],
  blade: ['spins in wind', f => expect(turned(f.a)).toBeGreaterThan(1)],
  almirah: ['very heavy', f => { expect(moved(f.g)).toBeGreaterThan(80); expect(moved(f.a)).toBeLessThan(40) }],
  tiffin: ['lunch box', f => expect(turned(f.a)).toBeLessThan(.05)],
  chai: ['keep it level', f => expect(turned(f.a)).toBeGreaterThan(35 * Math.PI / 180)]
}
describe('every part has a scene, and the part does in it what its word says', () => {
  test.each(Object.keys(PARTS) as Kind[])('%s', kind => {
    const [word, check] = told[kind]
    expect(verb[kind], 'a new word needs a scene that shows it').toBe(word)
    const { steps, from = 0 } = scenes[kind]
    expect((steps - from) / 60).toBeGreaterThanOrEqual(1.3)
    expect((steps - from) / 60).toBeLessThanOrEqual(2.7)
    hole = PARTS[kind].w / 2 + 5
    const f = film(kind)
    check(f)
    // Nothing keeps a player waiting: every part is in the picture within half a second.
    for (const q of stageFor(kind).build.parts) expect(f[q.id].slice(from, from + 30).some(p => p.y + PARTS[q.kind].h / 2 > scenes[kind].cam[1]), q.id).toBe(true)
    // Halfway, the frame reduced motion holds, the part itself is in the picture.
    const [left, top, width] = scenes[kind].cam, p = f.a[scenes[kind].steps >> 1]
    expect(p.x).toBeGreaterThan(left); expect(p.x).toBeLessThan(left + width)
    expect(p.y).toBeGreaterThan(top); expect(p.y).toBeLessThan(top + width * 51 / 122)
  })
})
const byId = (id: string) => levels.find(l => l.id === id)!
test('a tray offers the parts this save has not met, in its own order, and only the ones that act as their word says', () => {
  expect(newParts(byId('shuru1'))).toEqual(['wheel', 'tyre', 'crate'])
  expect(newParts(byId('gali8'), ['wheel', 'plank'])).toEqual(['fan', 'bamboo', 'goat', 'engine'])
  const gali8 = byId('gali8')
  expect(newParts({ ...gali8, power: false })).not.toContain('fan')
  // Rasoi 3 stocks a stove and no balloon, so there it is only heavy.
  expect(newParts(byId('rasoi3'))).not.toContain('stove')
  expect(newParts({ ...gali8, goal: null })).toEqual([])
})
test('the quiet line is the first sentence of the free hint and says something by itself', () => {
  for (const l of levels) {
    const line = opening(l)
    expect(line, l.id).toMatch(/^[A-Z].{10,90}[.!?]$/)
    expect(line.toLowerCase(), l.id).not.toBe(l.task.toLowerCase())
  }
  expect(opening(byId('rasoi2'))).toBe('When you press Chalo!, the ladoo drops at once.')
  // A daily set in Chhat must not borrow Chhat 1's hint.
  for (const l of dailies) expect(opening(l), l.id).toBe('')
})
test('an empty first-steps board has no path words; they come back once a part is in', () => {
  const l = byId('shuru1'), path = { points: [], steps: 0, stop: 'cap' as const }, dots = [{ x: 900, y: 300, alpha: 1 }]
  expect(pathCue(l, path, dots)).toBe('')
  expect(pathCue(l, path, dots, ['wheel'])).toMatch(/^Dots show/)
  expect(pathCue(byId('gali3'), path, dots)).toMatch(/^Dots show/)
})
describe('the parts met, in the save', () => {
  let store: Map<string, string>
  const put = (partsMet: unknown) => store.set('jugaad.4', JSON.stringify({ ...JSON.parse(store.get('jugaad.4')!), partsMet }))
  beforeEach(() => {
    store = new Map()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
  })
  afterEach(() => vi.unstubAllGlobals())
  test('absent in older saves, kept across loads, and damage never reaches the game', () => {
    const book = load()
    expect(book.partsMet).toBeUndefined()
    book.tries.gali1 = 3; book.partsMet = ['wheel']
    expect(save(book)).toBe(true)
    expect(load()).toMatchObject({ partsMet: ['wheel'], tries: { gali1: 3 } })
    put(['goat', 'rocket', 'toString', 4, null, 'goat'])
    expect(load().partsMet).toEqual(['goat'])
    for (const bad of ['wheel', { wheel: true }, 7, null]) { put(bad); expect(load()).toMatchObject({ tries: { gali1: 3 } }); expect(load().partsMet).toBeUndefined() }
  })
  test('a part met in either of two tabs stays met', () => {
    const first = load(), second = load()
    first.partsMet = ['wheel']; expect(save(first)).toBe(true)
    second.partsMet = ['crate']; expect(save(second)).toBe(true)
    expect(load().partsMet?.sort()).toEqual(['crate', 'wheel'])
  })
  test('travels in a progress file, cleaned, and adds to what this device has met', () => {
    const book = { ...blank(), partsMet: ['wheel', 'fan'] as Kind[] }
    const back = readProgress(progressText(book)) as RecordBook
    expect(back.partsMet).toEqual(['wheel', 'fan'])
    expect(merge({ ...blank(), partsMet: ['goat', 'fan'] }, back).partsMet?.sort()).toEqual(['fan', 'goat', 'wheel'])
    expect((readProgress(progressText({ ...book, partsMet: ['<img>', 'goat'] as Kind[] })) as RecordBook).partsMet).toEqual(['goat'])
    expect((readProgress(progressText(blank())) as RecordBook).partsMet).toBeUndefined()
  })
})
