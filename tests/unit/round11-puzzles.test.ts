import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import { levels } from '../../src/levels'
import { archivedBoards, boardAt, replaced, REVISION, trimmed } from '../../src/levels/replaced'
import { decode, encode, legal, VERSION } from '../../src/links'
import { powerNote } from '../../src/lines'
import { reaction } from '../../src/neighbours'
import { cost, PARTS } from '../../src/parts'
import { bands, load, sandbox, score, unlocked, win } from '../../src/progress'
import { clue, first } from '../../src/clues'
import { objective, pieceTip } from '../../src/guide'
import { verb } from '../../src/verbs'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Level } from '../../src/types'

// Round eleven: fresh testers rated Gali 4, Rasoi 3 and Rasoi 4 at 2/5.
const byId = (id: string) => levels.find(l => l.id === id)!
const src = (f: string) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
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

const gali4 = byId('gali4')
// The cart Gali 2 teaches: a deck under the load, a hinged cycle wheel at each end, and a goat behind.
const taught: Build = {
  parts: [
    { id: 'p', kind: 'bamboo', x: 350, y: 507, rot: 0 },
    { id: 'w1', kind: 'wheel', x: 242, y: 507, rot: 0 },
    { id: 'w2', kind: 'wheel', x: 458, y: 507, rot: 0 },
    { id: 'g', kind: 'goat', x: 95, y: 510, rot: 0 },
  ],
  joints: [
    { kind: 'nail', a: 'cargo', ai: 4, b: 'p', bi: 3 },
    { kind: 'hinge', a: 'p', ai: 1, b: 'w1', bi: 0 },
    { kind: 'hinge', a: 'p', ai: 2, b: 'w2', bi: 0 },
  ],
}
const goatOnly: Build = { parts: [{ id: 'g', kind: 'goat', x: 190, y: 510, rot: 0 }], joints: [] }

describe('Gali 4 takes the cart Gali 2 taught', () => {
  test('the taught cart is in stock and in budget, and wins at two stars', () => {
    expect(legal(gali4, taught)).toBe(true)
    expect(cost(taught)).toBe(108)
    expect(wins(gali4, taught)).toBe(true)
    expect(score(gali4, taught).stars).toBe(2)
  })
  test('it wins from any sensible goat start and when the cart is nudged', () => {
    for (const x of [60, 120, 150]) expect(wins(gali4, { ...taught, parts: taught.parts.map(p => p.id === 'g' ? { ...p, x } : p) }), 'goat at ' + x).toBe(true)
    for (const [dx, dy] of [[10, 0], [-10, 0], [0, -10]])
      expect(wins(gali4, { ...taught, parts: taught.parts.map(p => p.id === 'g' ? p : { ...p, x: p.x + dx, y: p.y + dy }) }), `${dx},${dy}`).toBe(true)
  })
  test('the goat alone and an empty board still fail; both reference machines still win', () => {
    expect(wins(gali4, goatOnly)).toBe(false)
    expect(wins(gali4, { parts: [], joints: [] })).toBe(false)
    expect(wins(gali4, gali4.solutions.obvious)).toBe(true)
    expect(wins(gali4, gali4.solutions.cheap)).toBe(true)
  })
  test('the old doorway let the same cart roll straight past', () => {
    const old = boardAt('gali4', 4)!
    expect(old.goal!.h).toBe(45)
    expect(wins(old, taught)).toBe(false)
  })
  test('only the doorway grew: same kerb, tray, budget, machines and hold', () => {
    const old = boardAt('gali4', 4)!, { h, ...rest } = gali4.goal!
    const { h: oldH, ...oldRest } = old.goal!
    expect(rest).toEqual(oldRest)
    expect([oldH, h]).toEqual([45, 70])
    for (const k of ['platforms', 'fixtures', 'stock', 'budget', 'limit', 'solutions'] as const) expect(gali4[k], k).toEqual(old[k])
    expect(bands(gali4)).toEqual({ three: 77, two: 115 })
  })
  test('Auto hinges the wheel and still wins, for two stars; the hint says how to make it the ₹77 nail', () => {
    const cheap = gali4.solutions.cheap
    const nail = cheap.joints.find(j => j.b === 'w')!
    expect(nail.kind).toBe('nail')
    const auto = { ...cheap, joints: cheap.joints.map(j => j === nail ? { ...j, kind: 'hinge' as const } : j) }
    expect(wins(gali4, auto)).toBe(true)
    expect(score(gali4, auto).stars).toBe(2)
    expect(clue(gali4)).toMatch(/tap that hinge and pick nail/i)
    expect(first(gali4)).toMatch(/goat is yours to place/)
  })
})

// Released round-ten links for Gali 4, written by the c876c76 encoder (share version 4).
const released = [
  { price: 77, hash: '#c=zPY0xCoAwEAT_svUWp7lDzVdCimARFEGx0EL8u0Qx7TA7e-GAV2KBR07LpCBOeCE2-BCQwUY5GK0RCiUy4ASVaj1Nup9toNCZVBaJ-S2Mac9rWRTHVbstP595Pw' },
  { price: 108, hash: '#c=zVcwxCsMwEAXRu_x6il1ZKqSrCBUmhUkwRKSwi5C7By9p0j6YeetQy2hX07bu9yx0qhmaar1ruigs5uRUMGzQNVNgrX-4CM94NYpb6ECPuNzW1_YUTvwMv4IfJuJ34fh8AQ' },
]

describe('the old Gali 4 board is archived like round eight', () => {
  test('revision five holds only Gali 4, and the share version moved with it', () => {
    // Later rounds add their own maps (round thirteen's is pinned in round13-fair.test.ts).
    expect([...replaced.keys()].sort().slice(0, 3)).toEqual([3, 4, 5])
    expect([...replaced.get(5)!.keys()]).toEqual(['gali4'])
    expect(REVISION).toBeGreaterThanOrEqual(5)
    expect(VERSION).toBe(REVISION)
    const old = replaced.get(5)!.get('gali4')!
    expect(old.id).toBe('gali4-v4')
    expect(old.title).toBe('Moving day')
    expect(old.title).not.toBe(gali4.title)
    expect(levels.some(l => l.id === old.id)).toBe(false)
    expect(archivedBoards('gali4')).toEqual([old])
    expect(wins(old, old.solutions.cheap)).toBe(true)
    expect(boardAt('gali4', 5)).toBeUndefined()
  })
  test.each(released)('a released ₹$price link opens watch-only on the old board and still wins', async ({ price, hash }) => {
    const { level, build, stale } = await decode(hash, levels, sandbox)
    expect(stale).toBe(true)
    expect(level.id).toBe('gali4-v4')
    expect(legal(level, build)).toBe(true)
    expect(cost(build)).toBe(price)
    expect(wins(level, build)).toBe(true)
  })
  test('a new link for the new board is playable', async () => {
    const fresh = await decode(await encode(gali4, taught), levels, sandbox)
    expect(fresh.stale).toBe(false)
    expect(fresh.level).toBe(gali4)
  })
  test('a round-ten save sets the old Gali 4 stars aside and keeps the unlock and everything else', () => {
    const old = boardAt('gali4', 4)!, b = old.solutions.cheap, g3 = byId('gali3').solutions.cheap
    const saved = {
      revision: 4, streak: 2, lastDaily: 7, muted: true, wind: false, rain: false,
      builds: { gali4: b, gali3: g3 }, winners: { gali4: b, gali3: g3 },
      best: { gali4: score(old, b), gali3: score(byId('gali3'), g3) }, tries: { gali4: 2, gali3: 1 },
    }
    const store = storage([['jugaad.4', JSON.stringify(saved)]])
    try {
      const book = load()
      for (const field of ['builds', 'winners', 'best', 'tries'] as const) {
        expect(book[field].gali4, field).toBeUndefined()
        expect(book[field]['gali4-v4'], field).toEqual(saved[field].gali4)
        expect(book[field].gali3, field).toEqual(saved[field].gali3)
      }
      expect(book).toMatchObject({ streak: 2, lastDaily: 7, muted: true })
      expect(unlocked(book, 'gali5')).toBe(true)
      expect(JSON.parse(store.get('jugaad.4')!).revision).toBe(REVISION)
      expect(load()).toEqual(book)
      // The new board can be beaten for its own three stars.
      win(book, 'gali4', score(gali4, gali4.solutions.cheap), undefined, gali4.solutions.cheap)
      expect(book.best.gali4.stars).toBe(3)
    } finally { vi.unstubAllGlobals() }
  })
})

describe('Gali 2 shows one goat', () => {
  const gali2 = byId('gali2')
  test('the free goat on the board is the only goat: none in the tray, none in the walkthrough outline', () => {
    const onBoard = gali2.fixtures.filter(f => f.kind === 'goat')
    expect(onBoard).toHaveLength(1)
    expect(onBoard[0].fixed).toBeFalsy()
    expect(gali2.stock.goat ?? 0).toBe(0)
    for (const b of [gali2.solutions.cheap, gali2.solutions.obvious]) expect(b.parts.some(p => p.kind === 'goat')).toBe(false)
    expect(gali2.task).toMatch(/goat already here pushes it for free/)
    expect(pieceTip('goat', gali2)).toMatch(/drive right along the floor/)
  })
  test('Gali 1 to 3 lost the ✦ goat decoy through `trimmed`; later puzzles keep their ✦ part', () => {
    for (const id of ['gali1', 'gali2', 'gali3']) {
      const l = byId(id)
      expect(l.silly, id).toBeUndefined()
      expect(l.stock.goat ?? 0, id).toBe(0)
      expect(trimmed[id], id).toEqual({ goat: 1 })
      expect(src('views.ts')).toMatch(/k===l\.silly&&l\.goal\?' silly':''/)
    }
    // Shuru's first steps (round twelve) have no ✦ part either: each teaches one idea.
    // Nor has round fourteen's Rasoi 3, a seesaw with a choice of weight (see levels.test.ts).
    for (const l of levels.filter(l => !['gali1', 'gali2', 'gali3', 'rasoi3'].includes(l.id) && !l.tutorial)) {
      expect(l.silly, l.id).toBeTruthy()
      expect(l.stock[l.silly!] ?? 0, l.id).toBeGreaterThan(0)
    }
    // The goat is first placed by hand in Gali 4, and its first hint says so.
    expect(gali4.stock.goat).toBe(1)
  })
  test('an old Gali 2 link that used the tray goat still opens, watch-only', async () => {
    const before = { ...gali2, stock: { ...gali2.stock, goat: 1 }, silly: 'goat' as const }
    const build: Build = { parts: [{ id: 'x', kind: 'goat', x: 1000, y: 510, rot: 0 }], joints: [] }
    expect(legal(before, build)).toBe(true)
    const shared = await decode(await encode(before, build), levels, sandbox)
    expect(shared.level).toBe(gali2)
    expect(shared.trimmed).toBe(true)
  })
})

describe('the power note', () => {
  test('Rasoi 4 has no fan, so its options say nothing about power', () => {
    const r4 = byId('rasoi4')
    expect(r4.power).toBe(true)
    expect(r4.stock.fan ?? 0).toBe(0)
    expect(powerNote(r4)).toBe('')
  })
  test('it appears exactly when a fan is in the tray or on the board', () => {
    for (const l of levels) {
      const fan = !!l.stock.fan || l.fixtures.some(f => f.kind === 'fan')
      expect(powerNote(l) !== '', l.id).toBe(fan)
    }
    expect(powerNote(byId('chhat2'))).toBe('Fans blow from the start')
    expect(powerNote({ power: false, stock: { fan: 1 }, fixtures: [] })).toBe('Fans stay off')
    expect(powerNote({ power: false, powerAfter: 120, stock: { fan: 1 }, fixtures: [] })).toBe('Fans start after 2 s')
    expect(src('main.ts')).toMatch(/const power=powerNote\(level\)/)
    expect(src('main.ts')).not.toMatch(/'Fan power on'/)
  })
})

describe('Rasoi 3 is a seesaw flick', () => {
  test('its name, task and first hint match the lever you can build', () => {
    const r3 = byId('rasoi3')
    expect(r3.title).toBe('Ladoo uchhal!')
    expect(r3.task).toMatch(/seesaw/)
    expect(first(r3)).toMatch(/^Think seesaw/)
    // The board is untouched: a hinge on the brick is still the heart of both machines.
    for (const b of [r3.solutions.cheap, r3.solutions.obvious]) expect(b.joints.some(j => j.a === 'post1' && j.kind === 'hinge')).toBe(true)
  })
})

test('the scooter tyre card says what the sim does: it grips, and barely bounces', () => {
  expect(verb.tyre).not.toMatch(/bounc/)
  const run = createRun({ ...sandbox, platforms: [], limit: 300 }, { parts: [{ id: 't', kind: 'tyre', x: 600, y: 150, rot: 0 }], joints: [] })
  try {
    let lowest = 0, top = Infinity, falling = true, f = run.frame()
    for (let i = 0; i < 300; i++) {
      f = run.step()
      const y = f.poses.t.y
      if (falling && y < lowest - .01) falling = false
      lowest = Math.max(lowest, y)
      if (!falling) top = Math.min(top, y)
    }
    // Dropped 364 px, it hops back less than 20.
    expect(lowest - top).toBeLessThan(20)
  } finally { run.free() }
  expect(PARTS.tyre.friction).toBe(1)
})

// The English pun titles and cheers round eleven replaced. None may come back.
const PUN_TITLES = ['The missing plank', 'Chai on wheels', 'Sweet flyover', 'Moving day', 'The tea round', 'Doorbell duty',
  'The last mile', 'High notes', 'Kite post', 'Laundry crane', 'Roof race', 'Sunset special', 'Laundry day',
  'The great mango jump', 'Gulel', 'Breakfast in bed', 'Whistle stop', 'Bucket list', 'All the tea']
const PUN_CHEERS = [/giant leap/i, /pigeons clapped/i, /film poster/i, /two inches left/i, /airmail/i, /with a brick/i,
  /beat the mechanic/i, /nobody cut the string/i, /biscuit do that/i, /deserves the spotlight/i, /ride home/i,
  /zero for the cat/i, /we’re open/i, /single file/i, /whole (lane|roof) heard/i]

describe('street Hinglish, not English puns', () => {
  test('no campaign title is one of the old English puns, and every title is short and its own', () => {
    for (const l of levels) {
      expect(PUN_TITLES, l.id).not.toContain(l.title)
      expect(l.title.length, l.id).toBeLessThanOrEqual(22)
    }
    expect(new Set(levels.map(l => l.title)).size).toBe(levels.length)
    expect(byId('gali8').title).toBe('Tempo nikal jayega!')
    expect(byId('gali4').title).toBe('Shifting day')
    expect(byId('chhat3').title).toBe('Motor chalu karo')
  })
  test('every win line is a short, different cheer with no English pun', () => {
    const lines = levels.map(l => reaction(l, true, 1))
    for (const [i, line] of lines.entries()) {
      for (const pun of PUN_CHEERS) expect(line, levels[i].id).not.toMatch(pun)
      expect(line.length, levels[i].id).toBeLessThanOrEqual(48)
    }
    expect(new Set(lines).size).toBe(lines.length)
    expect(reaction(byId('gali1'), true, 1)).toMatch(/^Arre wah!/)
  })
  test('the task lines stay plain and the rule still says what to do', () => {
    expect(objective(gali4)).toBe('Keep the middle of the almirah in the green spot by the door until the gold bar fills; if it leaves, the bar resets.')
    expect(gali4.task).toBe('The tempo left the almirah on the road. Get it over the kerb and in.')
  })
})
