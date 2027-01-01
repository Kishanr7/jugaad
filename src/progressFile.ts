// The player's whole record as one file, so clearing the browser or changing phones need not lose it.
// A file is untrusted: it goes through the same migration as an old browser save, and then only
// known puzzles with well-formed values are copied out of it. It has no player details to leak.
import { dailies, levels } from './levels'
import { archivedById, REVISION } from './levels/replaced'
import { legal, safeId } from './links'
import { cost } from './parts'
import { adopt, blank, dailyFor, dayNumber, migrate, sandbox, save, win, type RecordBook, type Score } from './progress'
import { mergeRivals } from './rival'
import type { Build, Kind, Level } from './types'

const FORMAT = 'jugaad-progress', VERSION = 1
/** What a browser allows localStorage, so every real save fits and nothing bigger could be stored. */
export const MAX_BYTES = 5_242_880
export const UNREADABLE = 'This is not a Jugaad progress file, or it is damaged.'
export const NEWER = 'This file comes from a newer version of Jugaad. Reload the game, then try again.'
const SETTINGS = ['muted', 'wind', 'rain', 'bottomTray', 'pathOff'] as const

export const progressText = (book: RecordBook) => JSON.stringify({ format: FORMAT, version: VERSION, revision: REVISION, save: book })
/** Like jugaad-progress-2026-12-30.json, by the player's own calendar (Swedish dates are year-month-day). */
export const progressName = (now = new Date()) => `jugaad-progress-${now.toLocaleDateString('sv-SE')}.json`

// The board behind a record's id: a puzzle, a daily by its id or its day, the sandbox or a retired board.
const boards = new Map([...levels, ...dailies, sandbox].map(l => [l.id, l]))
function boardOf(id: string) {
  const day = /^day([1-9]\d{0,5})$/.exec(id)
  if (day) return Number(day[1]) <= dayNumber() + 1 ? dailyFor(dailies, Number(day[1])) : undefined
  return boards.get(id) ?? archivedById.get(id)
}
const whole = (n: unknown, min: number, max: number): n is number => Number.isInteger(n) && (n as number) >= min && (n as number) <= max
const fine = (s: Score) => !!s && whole(s.rupees, 1, 1e6) && whole(s.count, 0, 149) && whole(s.stars, 1, 3)
// The rules a shared link must meet. load() checks each value's shape. This also makes sure that
// opening the build can't break the board.
function playable(l: Level, b: Build) {
  const kinds = new Map<string, Kind>(l.fixtures.map(p => [p.id, p.kind]))
  return b.parts.every(p => safeId(p.id) && !kinds.has(p.id) && p.x >= 0 && p.x <= 1200 && p.y >= 0 && p.y <= 550 && kinds.set(p.id, p.kind))
    && b.joints.every(j => j.a !== j.b && [j.a, j.b].every(id => kinds.has(id) && kinds.get(id) !== 'goat'))
    && legal(l, b)
}
const copyBuild = (b: Build): Build => ({
  parts: b.parts.map(({ id, kind, x, y, rot, flip }) => ({ id, kind, x, y, rot, ...(typeof flip === 'boolean' ? { flip } : {}) })),
  joints: b.joints.map(({ a, ai, b, bi, kind }) => ({ a, ai, b, bi, kind })),
})

/** The record in a progress file, or the reason it can't be used. */
export function readProgress(text: string): RecordBook | string {
  try {
    const file = JSON.parse(text)
    if (file?.format !== FORMAT) return UNREADABLE
    if (file.version > VERSION || file.revision > REVISION) return NEWER
    if (file.version !== VERSION || !whole(file.revision, 1, REVISION) || !file.save || typeof file.save !== 'object' || Array.isArray(file.save)) return UNREADABLE
    const from: RecordBook = { ...blank(), ...file.save }
    migrate(from, file.revision)
    const book = blank()
    for (const [id, s] of Object.entries(from.best))
      if (boardOf(id) && fine(s)) book.best[id] = { rupees: s.rupees, count: s.count, stars: s.stars, badge: s.badge === true, champion: s.champion === true }
    for (const [id, n] of Object.entries(from.tries)) if (boardOf(id) && whole(n, 1, 1e6)) book.tries[id] = n
    for (const key of ['builds', 'winners'] as const)
      for (const [id, b] of Object.entries(from[key])) {
        const level = boardOf(id)
        if (level && playable(level, b)) book[key][id] = copyBuild(b)
      }
    for (const key of SETTINGS) if (from[key] === true) book[key] = true
    if (from.joinsMet) book.joinsMet = from.joinsMet
    if (from.partsMet) book.partsMet = from.partsMet
    if (from.rivals) book.rivals = from.rivals
    // Tomorrow is allowed for a clock that runs behind. A streak can't be older than Daily #1.
    if (whole(from.lastDaily, 1, dayNumber() + 1) && whole(from.streak, 1, from.lastDaily)) {
      book.lastDaily = from.lastDaily
      book.streak = from.streak
    }
    return book
  } catch { return UNREADABLE }
}

/** Add a file's record to `book`. Nothing in `book` gets worse, and adding a file twice changes nothing more. */
export function merge(book: RecordBook, file: RecordBook) {
  // Settings belong to the device, unless nobody has played on it yet.
  if (!Object.keys(book.best).length && !Object.keys(book.tries).length)
    for (const key of SETTINGS) if (file[key]) book[key] = true
  if (file.joinsMet) book.joinsMet = [...new Set([...book.joinsMet ?? [], ...file.joinsMet])]
  if (file.partsMet) book.partsMet = [...new Set([...book.partsMet ?? [], ...file.partsMet])]
  mergeRivals(book, file)
  for (const [id, b] of Object.entries(file.builds)) {
    const mine = book.builds[id]
    if (!mine?.parts.length && !mine?.joints.length) book.builds[id] = b
  }
  // Two tabs add up their tries. A file may hold tries this device already counted, so the larger count stands.
  for (const [id, n] of Object.entries(file.tries)) book.tries[id] = Math.max(book.tries[id] ?? 0, n)
  for (const [id, result] of Object.entries(file.best)) {
    const stars = Math.max(book.best[id]?.stars ?? 0, result.stars)
    const better = win(book, id, result), mine = book.winners[id], theirs = file.winners[id]
    // Either score may lack its machine, so the cheaper machine stays, whichever score won. One cheaper
    // than its own score never won it.
    if (theirs && cost(theirs) >= result.rupees && (!mine || cost(theirs) < cost(mine) || (better && cost(theirs) === cost(mine)))) book.winners[id] = theirs
    // win() lets a cheaper sketched fix replace a three-star one. A file must never cost a star.
    book.best[id].stars = stars
  }
  // The later daily stands. The longer streak stands only when the two ended on the same or
  // neighbouring days, so it never broke. The two are never added together.
  const [late, early] = book.lastDaily >= file.lastDaily ? [book, file] : [file, book]
  const streak = late.lastDaily - early.lastDaily <= 1 ? Math.max(late.streak, early.streak) : late.streak
  book.lastDaily = late.lastDaily
  book.streak = streak
  return book
}

/** Merge a file into this tab's book and the browser's storage. False, with nothing changed, if it can't be stored. */
export function addProgress(book: RecordBook, file: RecordBook) {
  // Take in what other tabs saved first, so the merge starts from the newest record.
  return save(book) && adopt(book, merge(structuredClone(book), file))
}

const many = (n: number, one: string, more = one + 's') => `${n} ${n === 1 ? one : more}`
/** "41 stars, 18 puzzles, 5 dailies", counting stars as the level picker does. */
export function tally(book: RecordBook) {
  const solved = levels.filter(l => book.best[l.id])
  const days = Object.keys(book.best).filter(id => /^day\d/.test(id)).length
  return [many(solved.reduce((n, l) => n + book.best[l.id].stars, 0), 'star'), many(solved.length, 'puzzle'), days && many(days, 'daily', 'dailies')].filter(Boolean).join(', ')
}
