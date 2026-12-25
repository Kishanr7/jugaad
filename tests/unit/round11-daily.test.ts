import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { dailies, levels } from '../../src/levels'
import { PLACES } from '../../src/art/places'
import { decode, encode, VERSION } from '../../src/links'
import { cost } from '../../src/parts'
import { bands, dailyFor, sandbox, site } from '../../src/progress'
import type { Build, Level } from '../../src/types'
import { beatLine, dailyButton, dailyShare, isDaily, liveStreak, partIcons, PART_ICONS, tomorrow } from '../../src/daily'

// Round eleven: enough dailies that day 15 is new, a rotation that never repeats a puzzle within
// two weeks, the streak on the home button, a shared score with a watch link, and tomorrow's teaser.
const src = (f: string) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
const fresh = dailies.slice(14)
const all = [...levels, ...dailies]

describe('the daily pool', () => {
  test('ten new puzzles follow the original fourteen, which keep their ids and order', () => {
    expect(dailies.length).toBeGreaterThanOrEqual(24)
    expect(dailies.slice(0, 14).map(l => l.id)).toEqual(Array.from({ length: 14 }, (_, i) => 'daily' + (i + 1)))
    expect(fresh.map(l => l.id)).toEqual(Array.from({ length: fresh.length }, (_, i) => 'daily' + (i + 15)))
    expect(new Set(dailies.map(l => l.title)).size).toBe(dailies.length)
    // One spelling for the jump, as in Chhat 8's title.
    for (const l of all) expect(l.title, l.id).not.toMatch(/chhalaang/)
  })
  test('the new puzzles spread over all three worlds, many part sets and many destinations', () => {
    for (const world of ['Gali', 'Chhat', 'Rasoi']) expect(fresh.filter(l => l.world === world).length).toBeGreaterThanOrEqual(3)
    const sets = new Set(fresh.map(l => Object.keys(l.stock).sort().join('/')))
    expect(sets.size).toBe(fresh.length)
    const places = new Set(fresh.map(l => l.goal!.place))
    expect(places.size).toBeGreaterThanOrEqual(7)
    for (const p of places) expect(PLACES).toContain(p)
    expect(new Set(fresh.map(l => l.goal!.kind)).size).toBeGreaterThanOrEqual(4)
  })
  test('short titles and a plain task line', () => {
    for (const l of fresh) {
      expect(l.title.length, l.id).toBeLessThanOrEqual(20)
      expect(l.task, l.id).toMatch(/^[A-Z][^!?]*\.$/)
    }
  })
  test('three stars for the cheapest machine, two up to the obvious one, which costs 30% more', () => {
    for (const l of fresh) {
      const three = cost(l.solutions.cheap), obvious = cost(l.solutions.obvious)
      expect(bands(l), l.id).toEqual({ three, two: Math.max(Math.floor(three * 3 / 2), obvious) })
      expect(obvious, l.id).toBeGreaterThanOrEqual(Math.ceil(three * 1.3))
    }
  })
})

describe('the rotation', () => {
  test('day 15, New Year’s Day 2027, is a new puzzle, not daily #1 again', () => {
    expect(dailyFor(dailies, 15).id).toBe('daily15')
    expect(dailyFor(dailies, 15)).not.toBe(dailies[0])
  })
  test('the first days keep their puzzle, so saved daily results stay valid', () => {
    for (let n = 1; n <= dailies.length; n++) expect(dailyFor(dailies, n)).toBe(dailies[n - 1])
  })
  test('no puzzle comes back within 14 days, and no two days in a row match, for years', () => {
    for (let n = 2; n <= 2000; n++) {
      const today = dailyFor(dailies, n)
      for (let back = 1; back <= 14 && n - back >= 1; back++) expect(dailyFor(dailies, n - back), `day ${n}`).not.toBe(today)
    }
  })
  test('odd days still land on a real puzzle, and small pools never repeat a day in a row', () => {
    for (const n of [0, -1, -400, 2.7, Number.NaN, Number.POSITIVE_INFINITY]) expect(dailies).toContain(dailyFor(dailies, n))
    for (const size of [2, 3, 7]) {
      const pool = dailies.slice(0, size)
      for (let n = 2; n < 100; n++) expect(dailyFor(pool, n)).not.toBe(dailyFor(pool, n - 1))
    }
    expect(dailyFor([], 3)).toBeUndefined()
  })
})

describe('the streak on the Daily button', () => {
  test('shows from two days, while yesterday or today is done, so finishing today keeps it up', () => {
    expect(liveStreak({ streak: 3, lastDaily: 9 }, 10)).toBe(3)
    expect(liveStreak({ streak: 1, lastDaily: 9 }, 10)).toBe(0)
    expect(liveStreak({ streak: 4, lastDaily: 10 }, 10)).toBe(4)
    expect(liveStreak({ streak: 1, lastDaily: 10 }, 10)).toBe(0)
    expect(liveStreak({ streak: 4, lastDaily: 8 }, 10)).toBe(0)
    // A clock set back past the last daily shows no badge.
    expect(liveStreak({ streak: 4, lastDaily: 11 }, 10)).toBe(0)
    expect(dailyButton({ streak: 4, lastDaily: 10 }, 10)).toContain('aria-label="Daily Jugaad, 4-day streak"')
  })
  test('a flat badge with a sensible accessible name and no inline style', () => {
    const on = dailyButton({ streak: 3, lastDaily: 9 }, 10)
    expect(on).toContain('data-do="daily"')
    expect(on).toContain('aria-label="Daily Jugaad, 3-day streak"')
    expect(on).toContain('<b class="streak" aria-hidden="true">🔥 3</b>')
    expect(on).not.toMatch(/style=/)
    const off = dailyButton({ streak: 1, lastDaily: 9 }, 10)
    expect(off).toContain('aria-label="Daily Jugaad"')
    expect(off).not.toContain('streak')
    expect(src('views.ts')).toContain('${dailyButton(book)}')
    expect(src('daily.css')).not.toMatch(/box-shadow/)
  })
})

describe('sharing a daily', () => {
  const level = dailies[14], build = level.solutions.cheap
  test('the score line names the price, the parts and the tries, then a watch link', async () => {
    const fragment = await encode(level, build)
    const text = dailyShare(15, build, 2, fragment)
    expect(text.split('\n')[0]).toBe(`Jugaad #15 ✅ ₹${cost(build)} ${partIcons(build)} · 2 tries`)
    expect(text.split('\n')[1]).toBe(`${site}/${fragment}`)
    expect(dailyShare(15, build, 1, fragment)).toContain(' · 1 try\n')
    expect(partIcons(build)).toBe(build.parts.map(p => PART_ICONS[p.kind]).join(''))
    expect(Object.keys(PART_ICONS).length).toBe(24)
  })
  test.each(dailies.map(l => [l.id, l] as const))('%s: the link opens the same machine to watch, short enough for WhatsApp', async (_, l: Level) => {
    for (const b of [l.solutions.cheap, l.solutions.obvious] as Build[]) {
      const fragment = await encode(l, b)
      expect(fragment).toMatch(/^#c=[zu][A-Za-z0-9_-]+$/)
      expect((site + '/' + fragment).length).toBeLessThan(400)
      const back = await decode(fragment, all, sandbox)
      expect(back.level).toBe(l)
      expect(back.stale).toBe(false)
      expect(back.trimmed).toBe(false)
      expect(back.build.parts).toEqual(b.parts.map(p => ({ ...p, flip: !!p.flip })))
      expect(back.build.joints).toEqual(b.joints)
    }
  })
  test('the link carries the puzzle and the machine, nothing about the player', async () => {
    const fragment = await encode(level, build)
    const bytes = Uint8Array.from(atob(fragment.slice(4).replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
    const raw = fragment[3] === 'z' ? new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : bytes
    const wire = JSON.parse(new TextDecoder().decode(raw))
    expect(Object.keys(wire).sort()).toEqual(['j', 'l', 'p', 'v', 'w'])
    expect(wire.v).toBe(VERSION)
    expect(wire.l).toBe('daily15')
  })
  test('a shared daily asks to beat its price and opens the same daily fresh', () => {
    expect(beatLine(build)).toBe(`Beat ₹${cost(build)}`)
    expect(isDaily(level)).toBe(true)
    expect(isDaily(levels[0])).toBe(false)
    expect(isDaily(sandbox)).toBe(false)
    const main = src('main.ts')
    expect(main).toContain('dailyShare(today,editor.build,winTries[key]??book.tries[key],await encode(level,editor.build))')
    expect(main).toContain("btn('beat',daily?'Try this daily':'Try to beat it'")
    expect(main).toContain('openLevel(level,isDaily(level)?undefined:editor.build,undefined,wind)')
  })
})

describe('tomorrow on the result card', () => {
  test('names where tomorrow’s cargo goes', () => {
    expect(tomorrow(dailies, 14)).toBe('Tomorrow: the stumps')
    expect(tomorrow(dailies, 18)).toBe('Tomorrow: Dadaji’s bed')
    expect(tomorrow(dailies, dailies.length)).toBe('Tomorrow: a bell')
    for (let n = 1; n <= dailies.length; n++) expect(tomorrow(dailies, n)).toMatch(/^Tomorrow: \S/)
    expect(src('main.ts')).toContain('<p class="kal">${tomorrow(dailies,today)}</p>')
  })
})
