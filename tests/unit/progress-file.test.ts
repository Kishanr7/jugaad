import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { inventions } from '../../src/inventions'
import { dailies, levels } from '../../src/levels'
import { replaced, REVISION } from '../../src/levels/replaced'
import { cost } from '../../src/parts'
import { bestLine, machineName, rematchFor } from '../../src/rematch'
import { blank, dailyFor, dayNumber, load, save, score, unlocked, win, type RecordBook } from '../../src/progress'
import { addProgress, merge, NEWER, progressName, progressText, readProgress, tally, UNREADABLE } from '../../src/progressFile'

const TODAY = 13
const byId = (id: string) => levels.find(l => l.id === id)!
const wins = (book: RecordBook, id: string, which: 'cheap' | 'obvious' = 'cheap') => {
  const l = byId(id)
  win(book, id, score(l, l.solutions[which]), undefined, l.solutions[which])
  book.tries[id] = (book.tries[id] ?? 0) + 1
  return book
}
const read = (text: string) => {
  const book = readProgress(text)
  if (typeof book === 'string') throw Error(book)
  return book
}
const wrap = (save: unknown, more = {}) => JSON.stringify({ format: 'jugaad-progress', version: 1, revision: REVISION, save, ...more })
let store: Map<string, string>, full: boolean
beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse('2026-12-30T12:00:00Z') })
  store = new Map()
  full = false
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { if (full) throw new DOMException('full', 'QuotaExceededError'); store.set(k, v) },
  })
  expect(dayNumber()).toBe(TODAY)
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

function rich() {
  const book = load()
  for (const l of levels) wins(book, l.id, l.id.endsWith('2') ? 'obvious' : 'cheap')
  for (let day = 1; day <= TODAY; day++) {
    const l = dailyFor(dailies, day)
    win(book, `day${day}`, score(l, l.solutions.cheap), day, l.solutions.cheap)
  }
  book.builds = { gali1: byId('gali1').solutions.obvious, sandbox: { parts: [{ id: 'p0', kind: 'goat', x: 600, y: 510, rot: 0, flip: true }], joints: [] } }
  return Object.assign(book, { muted: true, wind: true, rain: true, bottomTray: true, pathOff: true, joinsMet: ['rope'], rivals: { day12: { price: 40, at: 5 } } } as Partial<RecordBook>)
}

test('a whole record survives a save, a cleared browser and a load', () => {
  const book = rich()
  save(book)
  const text = progressText(book), before = store.get('jugaad.4')
  store.clear()
  const fresh = load()
  expect(addProgress(fresh, read(text))).toBe(true)
  expect(fresh).toEqual(book)
  expect(load()).toEqual(book)
  expect(JSON.parse(store.get('jugaad.4')!)).toEqual(JSON.parse(before!))
  expect(Object.keys(JSON.parse(text))).toEqual(['format', 'version', 'revision', 'save'])
  expect(progressName(new Date(2026, 11, 30, 1))).toBe('jugaad-progress-2026-12-30.json')
  expect(tally(book)).toMatch(/^\d+ stars, 30 puzzles, 13 dailies$/)
  expect(tally(blank())).toBe('0 stars, 0 puzzles')
})

test('loading the same file again, or this device\'s own file, changes nothing at all', () => {
  const mine = rich()
  mine.tries.gali1 = 4
  save(mine)
  // Its own file changes nothing the first time.
  const own = structuredClone(mine), ownRaw = store.get('jugaad.4')
  expect(addProgress(mine, read(progressText(mine)))).toBe(true)
  expect(mine).toEqual(own)
  expect(store.get('jugaad.4')).toBe(ownRaw)
  // A different record changes it once, then never again.
  const other = wins(wins(blank(), 'gali1', 'obvious'), 'gali2', 'cheap')
  Object.assign(other, { tries: { gali1: 9, gali2: 1, chhat3: 2 }, lastDaily: 12, streak: 12, joinsMet: ['band'], rivals: { day13: { price: 30, at: 7 } },
    builds: { chhat1: byId('chhat1').solutions.obvious } })
  const text = progressText(other)
  expect(addProgress(mine, read(text))).toBe(true)
  const once = structuredClone(mine), onceRaw = store.get('jugaad.4')
  expect(once).not.toEqual(own)
  expect(once.tries).toMatchObject({ gali1: 9, chhat3: 2 })
  for (let i = 0; i < 2; i++) expect(addProgress(mine, read(text))).toBe(true)
  expect(mine).toEqual(once)
  expect(store.get('jugaad.4')).toBe(onceRaw)
  expect(load()).toEqual(once)
})

test('every reference build in the game passes the checks on a file', () => {
  const book = blank()
  for (const which of ['cheap', 'obvious'] as const) {
    for (const l of [...levels, ...dailies]) book.builds[l.id] = l.solutions[which]
    expect(read(progressText(book)).builds).toEqual(book.builds)
  }
  for (const { build } of inventions) expect(read(wrap({ builds: { sandbox: build } })).builds.sandbox).toEqual(build)
})

test('merging keeps the better result, its machine and every star, whichever side it is on', () => {
  const a = wins(wins(blank(), 'gali1', 'cheap'), 'gali2', 'obvious')
  const b = wins(wins(wins(blank(), 'gali1', 'obvious'), 'gali2', 'cheap'), 'shuru1')
  b.best.gali1.badge = true
  a.tries.gali1 = 7
  for (const book of [merge(structuredClone(a), read(progressText(b))), merge(structuredClone(b), read(progressText(a)))]) {
    expect(book.best.gali1).toEqual({ ...a.best.gali1, badge: true })
    expect(book.best.gali2).toEqual(b.best.gali2)
    expect(book.winners).toEqual({ gali1: a.winners.gali1, gali2: b.winners.gali2, shuru1: b.winners.shuru1 })
    expect(book.tries).toEqual({ gali1: 7, gali2: 1, shuru1: 1 })
    // The same file again adds nothing: no extra tries, stars or days.
    expect(merge(structuredClone(book), read(progressText(b)))).toEqual(book)
  }
})

test('a cheaper sketched fix in a file cannot cost a star', () => {
  const three = blank(), sketched = blank()
  three.best.gali1 = { rupees: 14, count: 1, stars: 3, badge: false, champion: false }
  sketched.best.gali1 = { rupees: 12, count: 1, stars: 2, badge: false, champion: false }
  for (const [a, b] of [[three, sketched], [sketched, three]])
    expect(merge(structuredClone(a), b).best.gali1).toMatchObject({ rupees: 12, stars: 3 })
})

test('a better score without its machine keeps the cheaper machine, and the button names its real price', () => {
  const l = byId('gali1'), { cheap, obvious } = l.solutions
  const device = wins(blank(), 'gali1', 'obvious'), scoreOnly = blank()
  scoreOnly.best.gali1 = score(l, cheap)
  const book = merge(structuredClone(device), read(progressText(scoreOnly)))
  expect(book.best.gali1).toMatchObject({ rupees: cost(cheap), stars: 3 })
  expect(book.winners.gali1).toEqual(obvious)
  const { best, winner } = rematchFor(book, 'gali1', l)!
  expect(machineName(winner!, best)).toBe(`₹${cost(obvious)} build`)
  expect(machineName(cheap, best)).toBe('best')
  // Such a record, exported in turn, must not push a cheaper machine off another device.
  const dearer = structuredClone(book)
  dearer.winners.gali1 = { parts: [...cheap.parts, { id: 'p9', kind: 'plank', x: 100, y: 500, rot: 0 }], joints: cheap.joints }
  const extra = cost(dearer.winners.gali1)
  expect(extra).toBeLessThan(cost(obvious))
  for (const [a, b] of [[book, dearer], [dearer, book]])
    expect(cost(merge(structuredClone(a), read(progressText(b))).winners.gali1)).toBe(extra)
  // Another tab may pass the best score with the dearer machine it still holds.
  const tab = structuredClone(dearer)
  win(tab, 'gali1', score(l, cheap), undefined, obvious)
  expect(tab.winners).toEqual(dearer.winners)
  // A machine cheaper than the score it came with is not the one that won, so it pushes nothing out.
  const forged = wins(blank(), 'gali1', 'obvious')
  forged.winners.gali1 = { parts: cheap.parts, joints: [] }
  expect(merge(structuredClone(device), read(progressText(forged)))).toEqual(device)
  // Any cheaper win here replaces the dearer machine, and the best stays. A dearer one doesn't.
  const between = dearer.winners.gali1, played = structuredClone(book)
  expect(win(played, 'gali1', score(l, between), undefined, between)).toBe(false)
  expect(win(played, 'gali1', score(l, obvious), undefined, obvious)).toBe(false)
  expect(played.winners.gali1).toEqual(between)
  expect(played.best.gali1).toEqual(book.best.gali1)
  // A best with no machine at all still waits for its own, as it did before progress files.
  const none = structuredClone(scoreOnly)
  win(none, 'gali1', score(l, obvious), undefined, obvious)
  expect(none.winners).toEqual({})
  win(none, 'gali1', score(l, cheap), undefined, cheap)
  expect(none.winners.gali1).toEqual(cheap)
  // The best's own machine arrives with a later file, or when the player makes the same win here.
  expect(merge(structuredClone(book), wins(blank(), 'gali1')).winners.gali1).toEqual(cheap)
  expect(win(book, 'gali1', score(l, cheap), undefined, cheap)).toBe(false)
  expect(book.winners.gali1).toEqual(cheap)
})

test('a kept star below our price is not told to go below it', () => {
  const l = byId('gali1'), three = cost(l.solutions.cheap)
  const alone = blank(), sketched = blank()
  alone.best.gali1 = score(l, l.solutions.cheap)
  sketched.best.gali1 = { rupees: three - 2, count: 1, stars: 2, badge: false, champion: false }
  for (const [a, b] of [[alone, sketched], [sketched, alone]]) {
    const best = merge(structuredClone(a), b).best.gali1
    expect(best).toMatchObject({ rupees: three - 2, stars: 3, champion: false })
    expect(bestLine(l, best)).toBe(`Your best ₹${three - 2} ★★★`)
  }
  expect(bestLine(l, alone.best.gali1)).toBe(`Your best ₹${three} ★★★ · under ₹${three} beats our fix`)
})

test('drafts and settings on this device stay, and a fresh device takes the file\'s', () => {
  const [mine, other] = [byId('gali1').solutions.obvious, byId('gali1').solutions.cheap]
  const file = blank()
  Object.assign(file, { muted: true, pathOff: true, builds: { gali1: other, gali2: byId('gali2').solutions.cheap, gali3: byId('gali3').solutions.cheap } })
  const played = wins(blank(), 'shuru1')
  played.builds = { gali1: mine, gali2: { parts: [], joints: [] } }
  merge(played, file)
  expect(played.builds).toEqual({ ...file.builds, gali1: mine })
  expect(played).toMatchObject({ muted: false })
  expect(played.pathOff).toBeUndefined()
  expect(merge(blank(), file)).toMatchObject({ muted: true, pathOff: true })
})

test.each([
  // device [last day, streak], file, merged
  [[13, 5], [0, 0], [13, 5]],
  [[13, 2], [13, 9], [13, 9]],
  // Neighbouring days: the longer run never broke. The two are not added up.
  [[12, 5], [13, 1], [13, 5]],
  [[12, 5], [13, 3], [13, 5]],
  // A gap means the older run is over, however long it was.
  [[10, 10], [13, 2], [13, 2]],
  [[3, 3], [5, 1], [5, 1]],
])('streaks: %j with %j gives %j, from either side', (a, b, merged) => {
  const book = ([lastDaily, streak]: number[]) => ({ ...blank(), lastDaily, streak })
  for (const [x, y] of [[a, b], [b, a]]) {
    const once = merge(book(x), book(y))
    expect([once.lastDaily, once.streak]).toEqual(merged)
    const twice = merge(once, book(y))
    expect([twice.lastDaily, twice.streak]).toEqual(merged)
  }
})

test('a loaded streak gains no day when it is stored, even after another tab saved', () => {
  const device = load()
  Object.assign(device, { lastDaily: 12, streak: 5 })
  save(device)
  const other = load()
  other.rain = true
  save(other)
  expect(addProgress(device, { ...blank(), lastDaily: 13, streak: 1 })).toBe(true)
  expect(load()).toMatchObject({ lastDaily: 13, streak: 5, rain: true })
  // The other tab still holds the old record. Its next save must not undo or inflate the load.
  other.muted = true
  save(other)
  expect(load()).toMatchObject({ lastDaily: 13, streak: 5, muted: true })
})

test('impossible streaks in a file are ignored', () => {
  for (const [lastDaily, streak] of [[99999, 5], [TODAY + 2, 1], [13, 14], [13, -1], [12.5, 2], ['13', 2], [13, '<b>'], [1e999, 1]])
    expect(read(wrap({ lastDaily, streak }))).toMatchObject({ lastDaily: 0, streak: 0 })
})

test('a load takes in another tab\'s newer save and leaves later saves unharmed', () => {
  const a = load(), b = load()
  wins(b, 'gali2')
  save(b)
  expect(addProgress(a, read(progressText(wins(blank(), 'gali1'))))).toBe(true)
  expect(Object.keys(a.best).sort()).toEqual(['gali1', 'gali2'])
  a.rain = true
  save(a)
  expect(load()).toEqual(a)
  expect(a.tries).toEqual({ gali1: 1, gali2: 1 })
})

test('blocked or full storage changes nothing and says so', () => {
  const book = wins(load(), 'gali2')
  save(book)
  const before = structuredClone(book), raw = store.get('jugaad.4'), file = read(progressText(wins(blank(), 'gali1')))
  full = true
  expect(addProgress(book, file)).toBe(false)
  expect(book).toEqual(before)
  // Room for the record as it is, but not for the merged one.
  full = false
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { if (v.length > raw!.length) throw Error('full'); store.set(k, v) } })
  expect(addProgress(book, file)).toBe(false)
  expect(book).toEqual(before)
  expect(store.get('jugaad.4')).toBe(raw)
})

test.each([...replaced.keys()].sort((a, b) => a - b))('a file from before revision %i migrates exactly like an old browser save', revision => {
  const old = blank()
  for (const [id, board] of replaced.get(revision)!) {
    win(old, id, score(board, board.solutions.cheap), undefined, board.solutions.cheap)
    old.tries[id] = 2
    old.builds[id] = board.solutions.obvious
  }
  store.set('jugaad.4', JSON.stringify({ ...old, revision: revision - 1 }))
  const browser = load(), file = read(wrap(old, { revision: revision - 1 }))
  expect(file).toEqual(browser)
  for (const [id, board] of replaced.get(revision)!) {
    expect(file.best[id]).toBeUndefined()
    expect(file.best[board.id]).toEqual(old.best[id])
  }
  for (const l of levels) expect(unlocked(file, l.id)).toBe(unlocked(browser, l.id))
})

test('a trimmed part leaves a file the same way it leaves an old save', () => {
  const goat = { parts: [{ id: 'p0', kind: 'goat', x: 100, y: 510, rot: 0 }, ...byId('gali1').solutions.cheap.parts], joints: [] }
  const old = { ...blank(), builds: { gali1: goat }, best: { gali1: { rupees: 60, count: 2, stars: 1, badge: true, champion: false } }, winners: { gali1: goat } }
  store.set('jugaad.4', JSON.stringify({ ...old, revision: 4 }))
  const file = read(wrap(old, { revision: 4 }))
  expect(file).toEqual(load())
  expect(file.builds.gali1.parts.map(p => p.kind)).toEqual(['plank'])
  expect(file.winners).toEqual({})
})

test('wrong, damaged and newer files are refused', () => {
  const good = progressText(wins(blank(), 'gali1'))
  for (const text of ['', 'null', '[]', '7', '"x"', '{}', good.slice(0, -9), '\u0000PNG', JSON.stringify(wins(blank(), 'gali1')),
    wrap(null), wrap([]), wrap('x'), wrap({}, { revision: undefined }), wrap({}, { revision: '7' }), wrap({}, { revision: 0 }), wrap({}, { revision: 6.5 }), wrap({}, { version: '1' }), wrap({}, { version: 0 })])
    expect(readProgress(text), text.slice(0, 60)).toBe(UNREADABLE)
  expect(readProgress(wrap({}, { version: 2 }))).toBe(NEWER)
  expect(readProgress(wrap({}, { revision: REVISION + 1 }))).toBe(NEWER)
})

test('hostile values never reach the book', () => {
  const fine = { rupees: 14, count: 1, stars: 3, badge: false, champion: false }, evil = '<img src=x onerror=alert(1)>'
  const plank = { id: 'p1', kind: 'plank', x: 597, y: 290, rot: 0 }
  const joint = { kind: 'nail', a: 'post1', ai: 2, b: 'p1', bi: 1 }
  const bad = [
    { parts: [{ ...plank, id: evil }], joints: [] }, { parts: [{ ...plank, id: 'post1' }], joints: [] }, { parts: [plank, plank], joints: [] },
    { parts: [{ ...plank, x: -5 }], joints: [] }, { parts: [{ ...plank, y: 9999 }], joints: [] }, { parts: [plank], joints: [{ ...joint, a: 'nowhere' }] },
    { parts: [plank], joints: [{ ...joint, a: 'p1' }] }, { parts: [{ ...plank, kind: evil }], joints: [] }, { parts: [{ ...plank, kind: 'engine' }], joints: [] },
    { parts: 'x', joints: [] }, null, 7,
  ]
  for (const build of bad) expect(read(wrap({ builds: { gali1: build }, winners: { gali1: build } })), JSON.stringify(build)).toEqual(blank())
  for (const s of [{ ...fine, rupees: evil }, { ...fine, rupees: 0 }, { ...fine, rupees: -4 }, { ...fine, stars: 4 }, { ...fine, stars: '3' }, { ...fine, count: evil }, { ...fine, count: null }, null, 'x', []])
    expect(read(wrap({ best: { gali1: s } })), JSON.stringify(s)).toEqual(blank())
  const mixed = `{"best":{"__proto__":${JSON.stringify(fine)},"constructor":${JSON.stringify(fine)},"${evil}":1,"day999":${JSON.stringify(fine)},"gali1":${JSON.stringify({ ...fine, note: evil })}},"tries":{"gali1":"${evil}","gali2":2,"gali3":-1},"muted":"${evil}","joinsMet":["${evil}","rope"],"rivals":{"day12":{"price":"${evil}","at":1}},"extra":"${evil}"}`
  const book = read(`{"format":"jugaad-progress","version":1,"revision":${REVISION},"save":${mixed}}`)
  expect(book).toEqual({ ...blank(), best: { gali1: fine }, tries: { gali2: 2 }, joinsMet: ['rope'] })
  expect(JSON.stringify(merge(blank(), book))).not.toContain('<')
  // Only the fields the game knows are copied, so nothing rides along on a part.
  expect(read(wrap({ builds: { gali1: { parts: [{ ...plank, note: evil }], joints: [{ ...joint, note: evil }] } } })).builds.gali1).toEqual({ parts: [plank], joints: [joint] })
})
