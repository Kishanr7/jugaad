import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test } from 'vitest'
import { dailies, levels } from '../../src/levels'
import { cost, PARTS } from '../../src/parts'
import { bands, score } from '../../src/progress'
import { bestLine, decorateGoal, starGap } from '../../src/rematch'
import { befriend, provenWin } from '../../src/rival'
import { nearMiss } from '../../src/nearMiss'
import { Review } from '../../src/review'
import { labelSpots, place, type LabelAsk } from '../../src/slots'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Frame, Goal, Level, Run } from '../../src/types'

// Round thirteen, after review: star text on first steps, the fall line, the friend check's
// slices, the goal card's refresh and the spot labels.
const src = (file: string) => readFileSync(new URL(`../../src/${file}`, import.meta.url), 'utf8')
const byId = (id: string) => levels.find(l => l.id === id)!
beforeAll(initPhysics)

describe('first steps use the usual star text', () => {
  test('a Shuru 1 tyre win is two stars and names the price of the third', () => {
    const l = byId('shuru1'), tyre = place(l, { parts: [], joints: [] }, 'hub', 'tyre') as Build
    const s = score(l, tyre)
    expect([s.rupees, s.stars, bands(l).three]).toEqual([34, 2, 29])
    expect(bestLine(l, s)).toBe('Your best ₹34 ★★☆ · ★★★ at ₹29 or less')
    expect(starGap(l, s)).toBe(5)
    // A three-star first step has nothing left to chase: no "beats our fix", no champion.
    expect(bestLine(l, score(l, l.solutions.cheap))).toBe('Your best ₹29 ★★★')
  })
  test('the goal card and the help line no longer promise three stars for any win', () => {
    expect(src('views.ts')).toContain('>★★★ at ₹${bands(l).three} or less</em>')
    expect(src('views.ts')).not.toMatch(/l\.tutorial\?'':`<em>/)
    expect(src('main.ts')).not.toContain('Any build that works earns three stars')
    expect(src('main.ts')).toContain('The cheapest working build earns three stars.')
    expect(src('rematch.ts')).not.toContain('level.tutorial || best.stars')
  })
})

describe('a cargo that fell says so, not that it tipped', () => {
  const stall: Goal = { kind: 'carry', target: 'c', x: 600, y: 300, w: 100, h: 80, place: 'stall' }
  const at = (path: [number, number, number][]): Frame[] => path.map(([x, y, a], step) => ({
    step, held: 0, impacts: [], poses: { c: { x, y, angle: a * Math.PI / 180 } },
    status: step === path.length - 1 ? 'failure' : 'running', reason: step === path.length - 1 ? 'Chai tipped past 35°. Try a steadier ride!' : undefined
  }))
  const lv = { goal: stall, fixtures: [{ id: 'c', kind: 'chai' as const, x: 600, y: 200, rot: 0 }] }
  test('through the box and out the bottom: fell out of the place', () => {
    const m = nearMiss(lv, at([[600, 200, 0], [600, 300, 0], [600, 420, 10], [600, 520, 60]]), 'chai')!
    expect([m.note, m.line]).toEqual(['fell out of the stall', 'The chai fell out of the stall.'])
  })
  test('down past the box without going in: fell past it', () => {
    const m = nearMiss(lv, at([[700, 200, 0], [700, 350, 0], [700, 520, 60]]), 'chai')!
    expect([m.note, m.line]).toEqual(['fell past the stall', 'The chai fell past the stall.'])
  })
  test('a shaky ride still tips, inside the box or on the way', () => {
    expect(nearMiss(lv, at([[600, 200, 0], [600, 300, 10], [600, 300, 41]]), 'chai')!.line).toBe('The chai tipped at 41°. Try a steadier ride!')
    expect(nearMiss(lv, at([[300, 300, 0], [320, 300, 20], [340, 300, 41]]), 'chai')!.line).toBe('The chai tipped at 41°. Try a steadier ride!')
  })
  test('an empty Gali 7: the chai falls out of the window, and the sim\'s verdict is unchanged', () => {
    const l = byId('gali7'), r = createRun(l, { parts: [], joints: [] }), tape = new Review(r)
    let f = r.frame()
    while (f.status === 'running') f = tape.next()
    expect(f.reason).toMatch(/tipped past 35°/)
    // The sim counts the steps it spent falling through the box, and the ring shows them truthfully.
    expect(Math.max(...tape.all().map(x => x.held))).toBeGreaterThan(0)
    expect(nearMiss(l, tape.all(), 'chai')?.line).toBe('The chai fell out of the window.')
    r.free()
  })
})

describe('the friend check stays off the main thread\'s way', () => {
  test('each slice stops at its time budget, and takes at least one step', async () => {
    const d = dailies[8]
    let clock = 0, slices = 0, steps = 0, most = 0, inSlice = 0
    const create = (l: Level, b: Build, w: boolean): Run => {
      const run = createRun(l, b, w)
      return { ...run, frame: () => run.frame(), step: () => { steps++; inSlice++; return run.step() }, free: () => run.free() }
    }
    const pause = () => { slices++; most = Math.max(most, inSlice); inSlice = 0; return Promise.resolve() }
    // Each clock read is a millisecond: a 4 ms budget is four steps.
    expect(await provenWin(d, d.solutions.cheap, false, create, pause, 4, () => clock++)).toBe(true)
    expect(most).toBeLessThanOrEqual(4)
    expect(slices).toBeGreaterThan(steps / 5)
    // A clock that leaps still makes progress, one step a slice.
    let leaps = 0
    expect(await provenWin(d, d.solutions.cheap, false, createRun, () => Promise.resolve(), 4, () => (leaps += 100))).toBe(true)
  })
  test('the default pause waits for an idle moment where the browser has one', () => {
    expect(src('rival.ts')).toMatch(/requestIdleCallback/)
    expect(src('rival.ts')).toContain('pause: () => Promise<unknown> = idle, budget = 4')
  })
  test('the player\'s own draft for the day is not a friend', async () => {
    const d = dailies[8], cheap = d.solutions.cheap
    const b = { winners: {} as Record<string, Build>, builds: { day9: structuredClone(cheap) } as Record<string, Build>, rivals: undefined }
    expect(await befriend(b, 'day9', d, cheap, false, createRun, () => Promise.resolve())).toBe(false)
    expect(b.rivals).toBeUndefined()
  })
  test('once kept, the goal card of the same daily is refreshed', () => {
    const main = src('main.ts')
    expect(main).toContain('if(key===day&&!replay&&showing)refreshGoal()')
    expect(main).toContain('if(better)refreshGoal()')
  })
})

describe('the goal card lines', () => {
  // Just enough of the DOM for decorateGoal.
  class El {
    children: El[] = []; className = ''; textContent = ''; tag: string
    constructor(tag: string) { this.tag = tag }
    append(e: El) { this.children.push(e) }
    remove() { for (const p of all) p.children = p.children.filter(c => c !== this) }
    querySelector(q: string) { return this.querySelectorAll(q)[0] ?? null }
    querySelectorAll(q: string) { return this.children.filter(c => c.tag === 'em' && (q === 'em' || c.className === 'best-line')) }
  }
  const all: El[] = []
  test('a refresh replaces the old lines instead of stacking them', () => {
    const g = globalThis as { document?: unknown }, had = g.document
    g.document = { createElement: (t: string) => new El(t) }
    try {
      const card = new El('div'); all.push(card)
      card.append(new El('em'))
      decorateGoal(card as never, ['Your best ₹34 ★★☆'], true)
      decorateGoal(card as never, ['Your best ₹29 ★★★', "Friend's best: ₹40"], true)
      expect(card.children.map(c => c.textContent)).toEqual(['Your best ₹29 ★★★', "Friend's best: ₹40"])
    } finally { g.document = had }
  })
})

describe('spot labels on Shuru 3 and Shuru 5 read apart', () => {
  // About 8.6 px a character at the labels' 15 px bold, at the board's own scale.
  const asks = (l: Level): LabelAsk[] => l.slots!.filter(s => l.id !== 'shuru3' || s.id !== 'beam').map(s => {
    const w = Math.max(...s.kinds.map(k => PARTS[k].w)), h = Math.max(...s.kinds.map(k => PARTS[k].h))
    return { at: { x: s.x, y: s.y }, half: { w: w / 2, h: h / 2 }, size: { w: s.hint!.length * 8.6 + 14, h: 24 } }
  })
  for (const id of ['shuru3', 'shuru5']) test(id, () => {
    const l = byId(id), a = asks(l), spots = labelSpots(a, { w: 1200, h: 700 }, [])
    for (const s of l.slots!) expect(s.hint!.length, s.id).toBeLessThanOrEqual(24)
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      const p = spots[i], q = spots[j]
      const apart = p.x + a[i].size.w + 4 <= q.x || q.x + a[j].size.w + 4 <= p.x || p.y + a[i].size.h + 4 <= q.y || q.y + a[j].size.h + 4 <= p.y
      expect(apart, `${id} ${i}/${j}`).toBe(true)
    }
  })
})

describe('small review items', () => {
  test('Load my best stays on the bar after a miss, and works from there', () => {
    expect(src('rematch.css')).not.toMatch(/\.done[^{]*#rematch/)
    expect(src('main.ts')).toMatch(/case 'load-best':\n.*\n\s*if\(showing&&!replay&&run&&run\.frame\(\)\.status==='failure'\)reset\(\)/)
  })
  test('slow motion starts over on a seek and spends nothing at the slow speed setting', () => {
    const main = src('main.ts')
    expect(main.slice(main.indexOf('function seek('), main.indexOf('function winPose('))).toContain('slowMo.reset()')
    expect(main).toContain('settleAllowed&&!motion.matches&&!fast&&!slow)')
  })
  test('the best ghost is stronger inside a slot board\'s pale boxes', () => {
    expect(src('bestGhost.ts')).toContain('layer.alpha = l.slots?.length ? .55 : .38')
    expect(cost(byId('shuru1').solutions.cheap)).toBe(29)
  })
})

test('the idle pause calls requestIdleCallback on globalThis, as browsers require', async () => {
  const g = globalThis as { requestIdleCallback?: unknown }, had = g.requestIdleCallback
  let calls = 0
  g.requestIdleCallback = function (this: unknown, cb: () => void) {
    if (this !== globalThis) throw new TypeError('Illegal invocation')
    calls++; setTimeout(cb, 0); return 1
  }
  try {
    const { idle } = await import('../../src/rival')
    await idle()
    expect(calls).toBe(1)
  } finally { if (had) g.requestIdleCallback = had; else delete g.requestIdleCallback }
})
