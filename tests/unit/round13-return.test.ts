import { readFileSync } from 'node:fs'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { dailies, levels } from '../../src/levels'
import { cost } from '../../src/parts'
import { empty, load, save, score, win } from '../../src/progress'
import { bestLine, goalLines, rematchFor, sillyLine, starGap } from '../../src/rematch'
import { befriend, cleanRivals, noteRival, provenWin, RIVAL_DAYS, rivalGoal, rivalLine, rivalShare, sameBuild } from '../../src/rival'
import { dailyShare } from '../../src/daily'
import { fitTo } from '../../src/slots'
import { Editor } from '../../src/editor'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Level } from '../../src/types'

// Round thirteen: solved puzzles reopen as a challenge, and a friend's daily link becomes a rival.
const src = (file: string) => readFileSync(new URL(`../../src/${file}`, import.meta.url), 'utf8')
const byId = (id: string) => levels.find(l => l.id === id)!
const gali1 = byId('gali1'), gali4 = byId('gali4'), shuru3 = byId('shuru3')
const book = () => ({ builds: {} as Record<string, Build>, best: {} as Record<string, ReturnType<typeof score>>, winners: {} as Record<string, Build> })
beforeAll(initPhysics)

describe('a solved puzzle reopens clean', () => {
  test('no draft, or a draft that is the winner, opens a clean board with the best to beat', () => {
    const b = book(), cheap = gali1.solutions.cheap
    expect(rematchFor(b, 'gali1', gali1)).toBeUndefined()
    win(b as never, 'gali1', score(gali1, cheap), undefined, cheap)
    expect(rematchFor(b, 'gali1', gali1)).toEqual({ best: b.best.gali1, winner: cheap })
    b.builds.gali1 = structuredClone(cheap)
    expect(rematchFor(b, 'gali1', gali1)?.winner).toEqual(cheap)
    // An unset flip and false are the same machine.
    b.builds.gali1 = { ...cheap, parts: cheap.parts.map(p => ({ ...p, flip: !!p.flip })) }
    expect(rematchFor(b, 'gali1', gali1)).toBeDefined()
    b.builds.gali1 = empty()
    expect(rematchFor(b, 'gali1', gali1)).toBeDefined()
  })
  test('a draft that differs from the winner is kept, and nothing is written', () => {
    const b = book(), cheap = gali4.solutions.cheap, other = gali4.solutions.obvious
    win(b as never, 'gali4', score(gali4, cheap), undefined, cheap)
    b.builds.gali4 = { parts: other.parts.slice(0, 1), joints: [] }
    const before = structuredClone(b)
    expect(rematchFor(b, 'gali4', gali4)).toBeUndefined()
    // A best whose machine was dropped still keeps an unfinished draft.
    delete b.winners.gali4
    expect(rematchFor(b, 'gali4', gali4)).toBeUndefined()
    b.winners.gali4 = cheap
    expect(b).toEqual(before)
  })
  test('the sandbox and dailies key by their own save keys; a goal-less board never reopens clean', () => {
    const b = book(), d = dailies[0]
    win(b as never, 'day9', score(d, d.solutions.cheap), 9, d.solutions.cheap)
    expect(rematchFor(b, 'day9', d)).toBeDefined()
    expect(rematchFor(b, d.id, d)).toBeUndefined()
    expect(rematchFor({ ...b, best: { sandbox: b.best.day9 } }, 'sandbox', { ...d, goal: null } as Level)).toBeUndefined()
  })
  test('a slot board reopens with its slots empty, and Load my best puts the win back', () => {
    const editor = new Editor(shuru3, fitTo(shuru3, empty()), () => {})
    expect(editor.build.parts).toEqual([])
    expect(editor.commit(structuredClone(shuru3.solutions.cheap))).toBe(true)
    expect(editor.build).toEqual(shuru3.solutions.cheap)
  })
  test('Load my best restores the winner into the editor, and it still wins', () => {
    const cheap = gali1.solutions.cheap
    const editor = new Editor(gali1, fitTo(gali1, empty()), () => {})
    expect(editor.commit(structuredClone(cheap))).toBe(true)
    const run = createRun(gali1, editor.build)
    let f = run.frame()
    while (f.status === 'running') f = run.step()
    run.free()
    expect(f.status).toBe('success')
    editor.undo()
    expect(editor.build).toEqual(empty())
  })
})

describe('the best line', () => {
  const two = { rupees: 92, count: 4, stars: 2, badge: false, champion: false }
  test('names the best, its stars and the price for the next star', () => {
    const three = cost(gali4.solutions.cheap)
    expect(three).toBeLessThan(92)
    expect(bestLine(gali4, two)).toBe(`Your best ₹92 ★★☆ · ★★★ at ₹${three} or less`)
    expect(bestLine(gali4, { ...two, rupees: three })).toBe(`Your best ₹${three} ★★☆ · solve it alone for ★★★`)
    expect(bestLine(gali4, { ...two, rupees: three, stars: 3 })).toBe(`Your best ₹${three} ★★★ · under ₹${three} beats our fix`)
    expect(bestLine(gali4, { ...two, rupees: three - 1, stars: 3, champion: true })).toBe(`Your best ₹${three - 1} ★★★ · Jugaad champion`)
    expect(bestLine(shuru3, { ...two, stars: 3 })).toBe('Your best ₹92 ★★★')
    expect(starGap(gali4, two)).toBe(92 - three)
    expect(starGap(gali4, { ...two, rupees: three })).toBe(0)
    expect(starGap(gali4, { ...two, stars: 3 })).toBe(0)
    expect(starGap(gali4, undefined)).toBe(0)
  })
  test('adds the ✦ challenge until a win uses the silly part, never on a daily', () => {
    expect(sillyLine(gali4, two, false)).toBe('✦ Win with the goat for Pure Jugaad')
    expect(sillyLine(gali4, { ...two, badge: true }, false)).toBe('')
    expect(sillyLine(gali4, two, true)).toBe('')
    expect(goalLines(gali4, two, false)).toEqual([bestLine(gali4, two), '✦ Win with the goat for Pure Jugaad'])
    expect(goalLines(dailies[0], two, true, { price: 93, at: 1 })).toEqual([bestLine(dailies[0], two), "Friend's best: ₹93"])
    expect(goalLines(dailies[0], undefined, true, { price: 93, at: 1 })).toEqual(["Friend's best: ₹93"])
    expect(goalLines(gali4, undefined, false)).toEqual([])
  })
  test('is wired into opening a level without touching best or winners', () => {
    const main = src('main.ts')
    expect(main).toContain('again=!shared&&!build&&(levels.includes(l)||!!today)?rematchFor(book,key,l):undefined')
    expect(main).toContain('editor=new Editor(l,fitTo(l,build??(again?empty():book.builds[key])??empty()),toast)')
    expect(main).toContain('stage.setBest(l,again?.winner)')
    expect(main).toContain("case 'load-best':")
    expect(src('rematch.ts')).not.toMatch(/\.(best|winners)\[[^\]]+\]\s*=/)
    expect(src('rematch.ts')).not.toMatch(/style=/)
    expect(src('views.ts')).toContain('to three stars')
  })
})

describe('a friend rival on the daily', () => {
  let store: Map<string, string>
  beforeEach(() => {
    store = new Map()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
  })
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

  test('keeps the cheapest of several links for one day', () => {
    const b: { rivals?: Record<string, { price: number, at: number }> } = {}
    expect(noteRival(b, 'day9', 93, 1)).toBe(true)
    expect(noteRival(b, 'day9', 99, 2)).toBe(false)
    expect(noteRival(b, 'day9', 88, 3)).toBe(true)
    expect(noteRival(b, 'gali1', 10, 3)).toBe(false)
    expect(noteRival(b, 'day9', 1.5, 3)).toBe(false)
    expect(b.rivals).toEqual({ day9: { price: 88, at: 3 } })
  })
  test('the result card and share text compare you with your friend', () => {
    const r = { price: 93, at: 1 }
    expect(rivalLine(88, r)).toBe('You ₹88 · your friend ₹93 — you win!')
    expect(rivalLine(98, r)).toBe('You ₹98 · your friend ₹93 — ₹5 to beat')
    expect(rivalLine(93, r)).toBe('You ₹93 · your friend ₹93 — a tie!')
    expect(rivalLine(88)).toBe('')
    expect(rivalGoal(r)).toBe("Friend's best: ₹93")
    const text = dailyShare(9, dailies[8].solutions.cheap, 2, '#c=zabc')
    expect(rivalShare(text, 88)).toBe(text)
    const shared = rivalShare(text, 88, r).split('\n')
    expect(shared).toEqual([text.split('\n')[0], 'Beat my ₹88', text.split('\n')[1]])
    expect(rivalShare(text, 88, r).length).toBeLessThan(450)
    expect(src('main.ts')).toContain('rivalShare(dailyShare(today,editor.build,winTries[key]??book.tries[key],await encode(level,editor.build)),cost(editor.build),book.rivals?.[key])')
    expect(src('main.ts')).toContain('rivalLine(s.rupees,book.rivals[key])')
  })
  test('cleans damaged and old entries on load, keeping the last month', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.parse('2026-12-18T00:00:00Z') + 59.5 * 86400000) // day 60
    expect(cleanRivals({ day60: { price: 5, at: 1 } }, 60)).toEqual({ day60: { price: 5, at: 1 } })
    store.set('jugaad.4', JSON.stringify({
      builds: {}, best: {}, winners: {}, tries: {}, lastDaily: 0, streak: 0, muted: false, wind: false, rain: false,
      rivals: { day60: { price: 93, at: 5, name: 'Asha' }, day31: { price: 40, at: 1 }, [`day${60 - RIVAL_DAYS}`]: { price: 40, at: 1 },
        day62: { price: 7, at: 1 }, day59: { price: -3, at: 1 }, day58: { price: '9', at: 1 }, gali1: { price: 9, at: 1 }, day57: null }
    }))
    expect(load().rivals).toEqual({ day60: { price: 93, at: 5 }, day31: { price: 40, at: 1 } })
    store.set('jugaad.4', JSON.stringify({ builds: {}, best: {}, winners: {}, tries: {}, rivals: [1, 2] }))
    expect(load()).not.toHaveProperty('rivals')
    store.set('jugaad.4', JSON.stringify({ builds: {}, best: {}, winners: {}, tries: {}, rivals: { day1: { price: 9, at: 1 } } }))
    expect(load()).not.toHaveProperty('rivals')
  })
  test('two tabs merge their friend prices, keeping the cheaper for each day', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.parse('2026-12-18T00:00:00Z') + 9.5 * 86400000) // day 10
    const a = load(), b = load()
    noteRival(a, 'day10', 93)
    noteRival(a, 'day9', 50)
    expect(save(a)).toBe(true)
    noteRival(b, 'day10', 88)
    b.muted = true
    expect(save(b)).toBe(true)
    a.rain = true
    expect(save(a)).toBe(true)
    const merged = load()
    expect(merged.rivals?.day10.price).toBe(88)
    expect(merged.rivals?.day9.price).toBe(50)
    expect(merged).toMatchObject({ muted: true, rain: true })
  })
  test('a friend link counts only once its machine is proven to win, and never the player\'s own winner', async () => {
    const d = dailies[8], cheap = d.solutions.cheap
    expect(await provenWin(d, cheap, false, createRun)).toBe(true)
    const b: { rivals?: Record<string, { price: number, at: number }>, winners: Record<string, Build> } = { winners: {} }
    const ready = () => Promise.resolve()
    const kind = Object.keys(d.stock)[0] as Build['parts'][number]['kind']
    const flop: Build = { parts: [{ id: 'p1', kind, x: 60, y: 60, rot: 0 }], joints: [] }
    expect(await befriend(b, 'day9', d, flop, false, createRun, ready)).toBe(false)
    expect(b.rivals).toBeUndefined()
    expect(await befriend(b, 'day9', d, cheap, false, createRun, ready)).toBe(true)
    expect(b.rivals?.day9.price).toBe(cost(cheap))
    // A dearer second link changes nothing, and skips the run.
    const run = vi.fn(createRun)
    expect(await befriend(b, 'day9', d, d.solutions.obvious, false, run, ready)).toBe(cost(d.solutions.obvious) < cost(cheap))
    if (cost(d.solutions.obvious) >= cost(cheap)) expect(run).not.toHaveBeenCalled()
    const own = { winners: { day10: structuredClone(cheap) } as Record<string, Build> }
    expect(await befriend(own, 'day10', d, cheap, false, createRun, ready)).toBe(false)
    expect(sameBuild(own.winners.day10, cheap)).toBe(true)
    expect(await befriend({ winners: {} }, 'daily9', d, cheap, false, createRun, ready)).toBe(false)
    expect(src('main.ts')).toContain('befriend(book,key,data.level,data.build,!!data.wind,createRun,initPhysics)')
  })
})
