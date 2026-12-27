import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { levels } from '../../src/levels'
import { PARTS } from '../../src/parts'
import { verb } from '../../src/verbs'
import { bands, starPriceShown, type RecordBook } from '../../src/progress'
import { joinChips, place, spotDots, spotShape } from '../../src/slots'
import type { Build, Kind, Level, Point } from '../../src/types'

// Round thirteen, after three fresh testers: Shuru still gave its answers away. The task line named
// the part, an empty spot drew a faint picture of the intended part, the join word "turns" on an
// empty spot said "something round", and the ★★★ price on Shuru 5 and 6 equalled the only working
// build. These tests pin the blind versions.
vi.mock('../../src/art', () => {
  const canvas = () => ({ width: 1, height: 1, getContext: () => null })
  return { partArt: canvas, background: canvas, platformArt: canvas, puppet: canvas }
})
vi.mock('../../src/models/sets', () => ({ canLight: () => false, diorama: () => undefined }))
vi.mock('../../src/inspect', () => ({ inspector: () => ({ hide() {}, inspect() {}, consumed: () => false }) }))

const shuru = levels.filter(l => l.world === 'Shuru')
const byId = (id: string) => levels.find(l => l.id === id)!
const none = (): Build => ({ parts: [], joints: [] })
const built = (b: Build | string) => { expect(typeof b).not.toBe('string'); return b as Build }

// ---- A small stand-in page: elements that take any call, and a 2D context that records draws.
type Call = { name: string; args: unknown[] }
let calls: Call[] = []
function context() {
  return new Proxy({}, {
    get: (_, k) => k === 'measureText' ? () => ({ width: 40 }) : k === 'canvas' ? { width: 1200, height: 600 }
      : (...args: unknown[]) => { calls.push({ name: String(k), args }) },
    set: () => true
  })
}
class El extends EventTarget {
  id = ''; className = ''; hidden = false; title = ''; textContent = ''; innerHTML = ''
  dataset: Record<string, string> = {}
  kids: El[] = []
  attrs = new Map<string, string>()
  style = { setProperty() {}, opacity: '' }
  classList = { add() {}, remove() {}, toggle() {}, contains: () => false, has: () => false }
  width = 1200; height = 600
  constructor(public tag = 'div', public found: Record<string, El> = {}) { super() }
  append(...k: El[]) { this.kids.push(...k) }
  prepend(...k: El[]) { this.kids.unshift(...k) }
  remove() {}
  querySelector(sel: string) { return sel === 'canvas' ? this.found.canvas ?? (this.found.canvas = new El('canvas')) : this.found[sel] ?? null }
  querySelectorAll() { return [] }
  setAttribute(k: string, v: string) { this.attrs.set(k, v) }
  removeAttribute(k: string) { this.attrs.delete(k) }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1200, height: 600, right: 1200, bottom: 600 } }
  getContext() { return context() }
  setPointerCapture() {}
  focus() {}
  matches() { return false }
  closest() { return null }
}
let frames: FrameRequestCallback[] = []
let root: El
function install() {
  calls = []; frames = []
  root = new El('div', { '#money': new El('div') })
  const ids: Record<string, El> = { tray: new El(), stage: new El(), desk: new El() }
  Object.assign(globalThis, {
    window: new El(), HTMLElement: El, devicePixelRatio: 1,
    document: {
      querySelector: (sel: string) => sel === '#root' ? root : sel === 'dialog' ? new El('dialog') : null,
      querySelectorAll: () => [],
      getElementById: (id: string) => ids[id] ?? null,
      createElement: (tag: string) => new El(tag)
    },
    matchMedia: () => ({ matches: true, addEventListener() {} }),
    requestAnimationFrame: (f: FrameRequestCallback) => { frames.push(f); return frames.length },
    cancelAnimationFrame: () => {}
  })
}
const stage = {
  factor: 1, zoom: 1, offset: { x: 0, y: 0 },
  get bounds() { return { left: 0, top: 0, width: 1200, height: 600 } as DOMRect },
  point: (p: Point) => p, screen: (p: Point) => p
}
let abort: AbortController | undefined
// Draw one frame of the slot overlay for this board and build; the context's calls come back.
async function overlay(l: Level, build: Build) {
  install()
  const { Editor } = await import('../../src/editor')
  const { slotControls } = await import('../../src/slotPlay')
  abort = new AbortController()
  slotControls(new Editor(l, build, () => {}), stage as never, () => {}, () => false, abort.signal)
  calls = []
  frames.shift()!(0)
  return calls
}
const texts = (list: Call[]) => list.filter(c => c.name === 'fillText').map(c => c.args[0] as string)
const pictures = (list: Call[]) => list.filter(c => c.name === 'drawImage').length
beforeEach(() => vi.resetModules())
afterEach(() => { abort?.abort(); abort = undefined })

describe('an empty spot that takes more than one kind gives nothing away', () => {
  test('it is a neutral box as big as the largest part it takes; a one-kind spot keeps its part', () => {
    for (const l of shuru) for (const s of l.slots!) {
      const kinds = s.kinds.filter(k => (l.stock[k] ?? 0) > 0)
      const shape = spotShape(l, s)
      if (kinds.length > 1) {
        expect(shape.kind, `${l.id} ${s.id}`).toBeUndefined()
        expect(shape.w).toBe(Math.max(...kinds.map(k => PARTS[k].w)))
        expect(shape.h).toBe(Math.max(...kinds.map(k => PARTS[k].h)))
      } else expect(shape, `${l.id} ${s.id}`).toEqual({ kind: kinds[0], w: PARTS[kinds[0]].w, h: PARTS[kinds[0]].h })
      // Holding a part the spot takes previews that part's real shape there.
      for (const k of kinds) expect(spotShape(l, s, k)).toEqual({ kind: k, w: PARTS[k].w, h: PARTS[k].h })
    }
  })
  test('a multi-kind spot draws no part picture; a one-kind spot still does', async () => {
    // Shuru 2's one spot takes a plank or a crate: a dashed box and its label, no picture.
    expect(pictures(await overlay(byId('shuru2'), none()))).toBe(0)
    // Shuru 6: three spots, all multi-kind.
    expect(pictures(await overlay(byId('shuru6'), none()))).toBe(0)
    // Shuru 4's two spots take only the goat, which shows faintly in each.
    expect(pictures(await overlay(byId('shuru4'), none()))).toBe(2)
    // Shuru 3: only the beam spot on the post is one kind.
    expect(pictures(await overlay(byId('shuru3'), none()))).toBe(1)
  })
  test('the rope dot under a neutral box sits on the box, not on one part\'s edge', () => {
    const five = byId('shuru5'), lift = five.slots![0]
    const box = spotShape(five, lift)
    expect(spotDots(five, lift)[0]).toMatchObject({ x: lift.x, y: lift.y + box.h / 2, kind: 'rope' })
    // Holding the brick, the dot moves to the brick's own bottom.
    expect(spotDots(five, lift, 'brick')[0]).toMatchObject({ x: lift.x, y: lift.y + PARTS.brick.h / 2 })
  })
})

describe('the join word waits for a part', () => {
  test('an empty spot shows a dot but no "turns" or "tied"', async () => {
    for (const id of ['shuru1', 'shuru3', 'shuru5', 'shuru6']) {
      const said = texts(await overlay(byId(id), none()))
      expect(said, id).not.toContain('turns')
      expect(said, id).not.toContain('tied')
    }
  })
  test('once a part is in, its spot\'s joins carry their word; a crate in the hinge spot is hinged too', async () => {
    const one = byId('shuru1'), hub = one.slots![0]
    for (const kind of ['crate', 'wheel'] as Kind[]) {
      const b = built(place(one, none(), 'hub', kind))
      expect(joinChips(one, b, hub).map(j => j.word)).toEqual(['turns'])
      expect(texts(await overlay(one, b)), kind).toContain('turns')
    }
    expect(joinChips(one, none(), hub)).toEqual([])
    // Shuru 5's rope is tied only to a filled spot.
    const five = byId('shuru5'), b = built(place(five, none(), 'lift', 'balloon'))
    expect(joinChips(five, b, five.slots![0]).map(j => j.word)).toEqual(['tied'])
    expect(joinChips(five, b, five.slots![1])).toEqual([])
  })
})

describe('Shuru tasks state the goal and the problem, not the part', () => {
  const words = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter(Boolean)
  test('no task names a tray part or the word its card shows', () => {
    for (const l of shuru) {
      const task = words(l.task), cargo = l.fixtures.find(f => f.id === l.goal!.target)!.kind
      for (const k of Object.keys(l.stock) as Kind[]) {
        if (k === cargo) continue
        for (const w of words(PARTS[k].name)) expect(task, `${l.id} names ${PARTS[k].name}`).not.toContain(w)
        // The card's verb: the phrase as a whole, and its first word ("rolls", "spans", "floats").
        expect(l.task.toLowerCase(), `${l.id} says ${verb[k]}`).not.toContain(verb[k])
        const lead = words(verb[k])[0]
        if (lead.length > 3) expect(task, `${l.id} says ${lead}`).not.toContain(lead)
      }
      // Plain English, under the length the task bar holds, with the Hinglish title kept.
      expect(l.task).toMatch(/^[A-Z][A-Za-z ,.’]+\.$/)
      expect(l.task.length, l.id).toBeLessThanOrEqual(72)
    }
    expect(shuru.map(l => l.title)).toEqual(['Gol hai, chalega', 'Gaddha bharo', 'Upar uchhalo', 'Bakri ki disha', 'Gubbara upar', 'Dono milake'])
  })
  test('the first hint names no tray part where there is a choice of part; the second may', async () => {
    const { first, clue } = await import('../../src/clues')
    for (const l of shuru) {
      const kinds = new Set(l.slots!.filter(s => s.kinds.length > 1).flatMap(s => s.kinds))
      for (const k of kinds) expect(first(l).toLowerCase(), `${l.id} ${k}`).not.toMatch(new RegExp(`\\b${PARTS[k].name.toLowerCase()}\\b`))
      expect(clue(l).length, l.id).toBeGreaterThan(20)
    }
    expect(clue(byId('shuru2'))).toMatch(/plank/)
    expect(clue(byId('shuru6'))).toMatch(/bamboo/)
  })
})

describe('Shuru 5 and 6 keep the ★★★ price back until the first run', () => {
  const book = (tries: Record<string, number> = {}) => ({ builds: {}, best: {}, winners: {}, tries, lastDaily: 0, streak: 0, muted: false, wind: false, rain: false }) as unknown as RecordBook
  test('only Shuru 5 and 6 are marked, and the price shows once a run is counted', () => {
    expect(levels.filter(l => l.starsAfterRun).map(l => l.id)).toEqual(['shuru5', 'shuru6'])
    for (const l of levels) {
      expect(starPriceShown(l, 0), l.id).toBe(!l.starsAfterRun)
      expect(starPriceShown(l, 1), l.id).toBe(true)
    }
  })
  test('the meter shows cost and budget before a run, and the star ticks and target after', async () => {
    const five = byId('shuru5'), three = bands(five).three
    install()
    const { updatePrice } = await import('../../src/workshop')
    const meter = root.found['#money']
    updatePrice(five, 0, false, false)
    expect(meter.title).toBe(`₹0 / ₹${five.budget}`)
    expect(meter.title).not.toContain('★')
    expect(meter.kids.some(k => k.tag === 'em')).toBe(false)
    updatePrice(five, 0, false, true)
    expect(meter.title).toContain(`★★★ at ₹${three} or less`)
    expect(meter.kids.find(k => k.tag === 'em')?.textContent).toBe(`★★★ ≤ ₹${three}`)
  })
  test('a hint never lowers the meter\'s stars on a first-steps board, and no star price is over the budget', async () => {
    const one = byId('shuru1'), gali = byId('gali4'), stars = () => root.found['#money'].kids.filter(k => k.tag === 'em').at(-1)!.textContent
    install()
    const { updatePrice } = await import('../../src/workshop')
    updatePrice(one, bands(one).three, true)
    expect(stars()).toBe('★★★')
    updatePrice(gali, bands(gali).three, true)
    expect(stars()).toBe('★★☆')
    for (const l of shuru) {
      updatePrice(l, 1)
      for (const [, price] of root.found['#money'].title.matchAll(/at ₹(\d+)/g)) expect(Number(price), l.id).toBeLessThanOrEqual(l.budget)
    }
  })
  test('Shuru 6\'s win line fits a three-part answer', () => {
    expect(readFileSync('src/neighbours.ts', 'utf8')).not.toContain('Wheel and plank, both')
  })
  test('the goal card holds the price back on the bench until the save counts a run', async () => {
    install()
    const { bench } = await import('../../src/views')
    const target = (l: Level, b: RecordBook) => { bench(l, 'Level', b); return root.innerHTML.match(/<em class="star-target"( hidden)?>([^<]*)<\/em>/) }
    const five = byId('shuru5'), six = byId('shuru6'), four = byId('shuru4')
    expect(target(five, book())?.[1]).toBe(' hidden')
    expect(target(five, book({ shuru5: 1 }))?.[1]).toBeUndefined()
    expect(target(six, book())?.[1]).toBe(' hidden')
    expect(target(four, book())?.[1]).toBeUndefined()
    expect(target(four, book())?.[2]).toBe(`★★★ at ₹${bands(four).three} or less`)
  })
})
