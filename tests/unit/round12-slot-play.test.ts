import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import fixture from './fixtures/slot-level.json'
import shuru from '../../src/levels/shuru.json'
import type { Build, Level, Point } from '../../src/types'

// Round twelve: the slot board's pointer and keys, driven through a small stand-in for the page.
// The browser spec (tests/browser/round12-slots.spec.ts) plays the same moves in a real page.
vi.mock('../../src/art', () => ({ partArt: () => ({}) }))
vi.mock('../../src/inspect', () => ({ inspector: () => ({ hide() {}, inspect() {}, consumed: () => false }) }))

const level = fixture as unknown as Level
const solved = level.solutions.cheap
const none: Build = { parts: [], joints: [] }

class Classes extends Set<string> {
  remove(c: string) { this.delete(c) }
  contains(c: string) { return this.has(c) }
}
class El extends EventTarget {
  id = ''; className = ''; hidden = false; title = ''; textContent = ''
  dataset: Record<string, string> = {}
  children: El[] = []
  parent?: El
  classList = new Classes()
  attrs = new Map<string, string>()
  rect = { left: 0, top: 0, width: 0, height: 0 }
  scrollHeight = 0; clientHeight = 0; scrollWidth = 0; clientWidth = 0; scrollTop = 0; scrollLeft = 0
  constructor(public tag = 'div') { super() }
  set innerHTML(html: string) { if (html.includes('<canvas')) this.append(new El('canvas')) }
  append(...kids: El[]) { for (const k of kids) { k.parent = this; this.children.push(k) } }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(k => k !== this) }
  querySelector(sel: string): El | null {
    for (const k of this.children) {
      if (sel === 'canvas' && k.tag === 'canvas' || sel === `[data-kind="${k.dataset.kind}"]`) return k
      const deeper = k.querySelector(sel)
      if (deeper) return deeper
    }
    return null
  }
  closest(sel: string): El | null {
    if (sel === '[data-kind]' && this.dataset.kind) return this
    return this.parent ? this.parent.closest(sel) : null
  }
  matches() { return false }
  setAttribute(k: string, v: string) { this.attrs.set(k, v) }
  setPointerCapture() {}
  focus() { (globalThis as unknown as { document: { activeElement: El } }).document.activeElement = this }
  getBoundingClientRect() { return { ...this.rect, right: this.rect.left + this.rect.width, bottom: this.rect.top + this.rect.height } }
  getContext() { return new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 40 }) : k === 'getTransform' ? () => ({ a: 1 }) : k === 'canvas' ? { width: 1200, height: 600 } : () => {}, set: () => true }) }
  get width() { return 1200 } set width(_: number) {}
  get height() { return 600 } set height(_: number) {}
}
const page = (still = true) => {
  const root = new El(), tray = new El(), host = new El(), canvas = new El('canvas')
  root.append(tray, host); host.append(canvas)
  const cards: Record<string, El> = {}
  for (const [i, kind] of ['plank', 'brick'].entries()) {
    const card = new El('button'); card.dataset.kind = kind
    card.rect = { left: 100 + 120 * i, top: 640, width: 100, height: 60 }
    tray.append(card); cards[kind] = card
  }
  const win = new El()
  const frames: FrameRequestCallback[] = []
  const doc = {
    activeElement: null as El | null,
    querySelector: (sel: string) => sel === '#root' ? root : null,
    getElementById: (id: string) => ({ tray, stage: host, root } as Record<string, El>)[id] ?? null,
    createElement: (tag: string) => new El(tag)
  }
  Object.assign(globalThis, {
    window: win, document: doc, HTMLElement: El, devicePixelRatio: 1,
    matchMedia: () => ({ matches: still, addEventListener() {} }),
    requestAnimationFrame: (f: FrameRequestCallback) => { frames.push(f); return frames.length },
    cancelAnimationFrame: () => {}
  })
  const stage = {
    canvas, factor: 1, zoom: 1, offset: { x: 0, y: 0 },
    get bounds() { return { left: 0, top: 0, width: 1200, height: 600 } as DOMRect },
    point: (p: Point) => p, screen: (p: Point) => p
  }
  return { root, tray, host, canvas, cards, win, frames, stage, doc }
}
type Page = ReturnType<typeof page>
function pointer(type: string, target: El, at: Point, id = 1) {
  const ev = new Event(type, { bubbles: true }) as Event & Record<string, unknown>
  Object.assign(ev, { button: 0, buttons: type === 'pointerup' ? 0 : 1, pointerId: id, pointerType: 'mouse', clientX: at.x, clientY: at.y, detail: 1 })
  Object.defineProperty(ev, 'target', { value: target })
  return ev
}
const centre = (el: El) => ({ x: el.rect.left + el.rect.width / 2, y: el.rect.top + el.rect.height / 2 })

let p: Page
let changes: string[]
let said: string[]
let abort: AbortController
async function start(build: Build = none, playing = () => false, still = true, l = level) {
  p = page(still)
  const { Editor } = await import('../../src/editor')
  const { slotControls } = await import('../../src/slotPlay')
  said = []; changes = []
  const e = new Editor(l, build, t => said.push(t))
  abort = new AbortController()
  slotControls(e, p.stage as never, what => changes.push(what), playing, abort.signal)
  return e
}
const root = () => p.root
function down(target: El, at: Point) { root().dispatchEvent(pointer('pointerdown', target, at)) }
function move(target: El, at: Point) { root().dispatchEvent(pointer('pointermove', target, at)) }
function up(target: El, at: Point) { root().dispatchEvent(pointer('pointerup', target, at)) }
function key(k: string, extra: Partial<KeyboardEvent> = {}) {
  const ev = new Event('keydown') as Event & Record<string, unknown>
  Object.assign(ev, { key: k, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...extra })
  p.win.dispatchEvent(ev)
}

beforeEach(() => vi.resetModules())
afterEach(() => abort?.abort())

describe('slot play through the pointer and keys', () => {
  test('the board gets its overlay and the slotted class, and loses both when the level closes', async () => {
    await start()
    expect(root().classList.has('slotted')).toBe(true)
    expect(p.host.children.some(k => k.className === 'slot-layer')).toBe(true)
    // One frame of drawing runs without throwing.
    p.frames.shift()!(0)
    abort.abort()
    expect(root().classList.has('slotted')).toBe(false)
    expect(p.host.children.some(k => k.className === 'slot-layer')).toBe(false)
  })
  test('a drag from the tray shows the plank under the pointer at the spot pose, and letting go snaps it in', async () => {
    const e = await start()
    const card = p.cards.plank
    down(card, centre(card))
    move(card, { x: 400, y: 400 })
    expect(e.draft).toMatchObject({ kind: 'plank', x: 400, y: 400, rot: 0 })
    expect(e.build).toEqual(none)
    move(card, { x: 630, y: 320 })
    expect(e.draft).toMatchObject({ id: 'deck', kind: 'plank', x: 630, y: 320, rot: 0 })
    p.frames.shift()!(0)
    up(card, { x: 630, y: 320 })
    expect(e.build).toEqual(solved)
    expect(e.draft).toBeUndefined()
    expect(changes).toContain('drop')
  })
  test('with motion on, the part eases from where it was let go and lands with its joint', async () => {
    const e = await start(none, () => false, false)
    const card = p.cards.plank
    down(card, centre(card)); move(card, { x: 660, y: 330 }); up(card, { x: 660, y: 330 })
    expect(e.build).toEqual(none)
    const now = performance.now()
    // The draw loop and the ease share the frame queue: run what is queued, a little later each time.
    for (const t of [now + 40, now + 80]) for (const f of p.frames.splice(0)) f(t)
    expect(e.draft?.id).toBe('deck')
    expect(e.draft!.x).toBeGreaterThan(597); expect(e.draft!.x).toBeLessThan(660)
    expect(e.previewJoints).toEqual([])
    for (const f of p.frames.splice(0)) f(now + 400)
    expect(e.build).toEqual(solved)
    expect(e.draft).toBeUndefined()
  })
  test('a drop off every spot leaves the board empty and says where to drop', async () => {
    const e = await start()
    const card = p.cards.plank
    down(card, centre(card)); move(card, { x: 1000, y: 100 }); up(card, { x: 1000, y: 100 })
    expect(e.build).toEqual(none)
    expect(said.at(-1)).toBe('Drop it on a dashed spot')
  })
  test('a tap on a tray part with one spot puts it there; the next tap on it keeps it, one more takes it off', async () => {
    const e = await start(), tap = () => { down(p.canvas, { x: 540, y: 290 }); up(p.canvas, { x: 540, y: 290 }) }
    down(p.cards.plank, centre(p.cards.plank)); up(p.cards.plank, centre(p.cards.plank))
    expect(e.build).toEqual(solved)
    tap()
    expect(e.build).toEqual(solved)
    tap()
    expect(e.build).toEqual(none)
  })
  test('a tap on an empty spot fills it with the part it takes', async () => {
    const e = await start()
    down(p.canvas, { x: 597, y: 292 }); up(p.canvas, { x: 597, y: 292 })
    expect(e.build).toEqual(solved)
  })
  test('over a filled spot the held part stands in for the one it would replace, and letting go swaps them', async () => {
    const three = (shuru as unknown as Level[]).find(l => l.id === 'shuru3')!, drop = three.slots!.find(s => s.id === 'dropR')!
    const { place } = await import('../../src/slots')
    const wheel = place(three, place(three, none, 'beam', 'plank') as Build, 'dropR', 'wheel') as Build
    const e = await start(wheel, () => false, true, three)
    const card = p.cards.brick, near = { x: drop.x + 18, y: drop.y + 14 }
    down(card, centre(card)); move(card, near)
    // One part with the spot's id, and it is the held one: two would draw as one, the held part unseen.
    expect(e.items.filter(i => i.id === 'dropR').map(i => i.kind)).toEqual(['brick'])
    p.frames.shift()!(0)
    up(card, near)
    expect(e.build).toEqual(three.solutions.cheap)
  })
  test('the held part\'s arrow is drawn before the spot labels, so it never crosses "Let go to snap"', async () => {
    const five = (shuru as unknown as Level[]).find(l => l.id === 'shuru5')!, lift = five.slots![0]
    const e = await start(none, () => false, true, five)
    const words: string[] = [], at = { x: lift.x + 10, y: lift.y + 10 }
    const plain = p.canvas.getContext()
    // The overlay's own canvas is the last one added to the stage.
    vi.spyOn(El.prototype, 'getContext').mockReturnValue(new Proxy(plain, { get: (c, k) => k === 'fillText' ? (t: string) => words.push(t) : Reflect.get(c, k) }))
    abort.abort()
    const { slotControls } = await import('../../src/slotPlay')
    abort = new AbortController()
    slotControls(e, p.stage as never, () => {}, () => false, abort.signal)
    vi.restoreAllMocks()
    const card = p.cards.plank
    card.dataset.kind = 'balloon'
    down(card, centre(card)); move(card, at)
    p.frames.at(-1)!(0)
    expect(words).toContain('Let go to snap')
    expect(words.indexOf('floats up')).toBeGreaterThanOrEqual(0)
    expect(words.indexOf('floats up')).toBeLessThan(words.indexOf('Let go to snap'))
  })
  test('dragging a placed part off the board takes it off; back onto its spot changes nothing', async () => {
    const e = await start(solved)
    down(p.canvas, { x: 540, y: 290 }); move(p.canvas, { x: 560, y: 300 }); up(p.canvas, { x: 560, y: 300 })
    expect(e.build).toBe(solved)
    expect(e.past).toHaveLength(0)
    down(p.canvas, { x: 540, y: 290 }); move(p.canvas, { x: 1000, y: 100 }); up(p.canvas, { x: 1000, y: 100 })
    expect(e.build).toEqual(none)
  })
  test('the brick spot joins the plank once both are in', async () => {
    const e = await start()
    down(p.cards.brick, centre(p.cards.brick)); up(p.cards.brick, centre(p.cards.brick))
    expect(e.build.joints).toEqual([])
    down(p.cards.plank, centre(p.cards.plank)); up(p.cards.plank, centre(p.cards.plank))
    expect(e.build.joints).toHaveLength(2)
  })
  test('keyboard: Enter on a tray part chooses, Enter places; X and Delete take it off; Ctrl+Z undoes', async () => {
    const e = await start()
    const click = new Event('click', { bubbles: true }) as Event & Record<string, unknown>
    Object.assign(click, { detail: 0 })
    Object.defineProperty(click, 'target', { value: p.cards.plank })
    root().dispatchEvent(click)
    expect(said.at(-1)).toBe('Arrows pick a spot. Enter puts it there.')
    expect(p.doc.activeElement).toBe(p.canvas)
    key('ArrowRight'); key('Enter')
    expect(e.build).toEqual(solved)
    key('x'); key('Delete')
    expect(e.build).toEqual(none)
    key('z', { ctrlKey: true })
    expect(e.build).toEqual(solved)
  })
  test('nothing happens while a run plays', async () => {
    const e = await start(none, () => true)
    down(p.cards.plank, centre(p.cards.plank)); up(p.cards.plank, centre(p.cards.plank))
    down(p.canvas, { x: 597, y: 292 }); up(p.canvas, { x: 597, y: 292 })
    expect(e.build).toEqual(none)
  })
  test('an empty tray part says why it cannot go', async () => {
    const e = await start(solved)
    down(p.cards.plank, centre(p.cards.plank)); up(p.cards.plank, centre(p.cards.plank))
    expect(e.build).toEqual(solved)
    expect(said.at(-1)).toBe('Out of stock')
  })
})
