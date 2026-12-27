// Round thirteen: a friend's daily price to beat, with no server. Opening a friend's daily link
// (the round-eleven "Beat ₹X" watch link) keeps that price for that day in this browser, once
// the machine is proven to win. The link carries no name, so the game says "your friend".
// Only the day and the price are kept, for the last month.
import { cost } from './parts'
import type { Build, Level, Run } from './types'

export interface Rival { price: number; at: number }
export type Rivals = Record<string, Rival>
/** Days of friend prices kept, counting today. */
export const RIVAL_DAYS = 30

const dayOf = (key: string) => {
  const m = /^day([1-9]\d{0,5})$/.exec(key)
  return m ? Number(m[1]) : 0
}
const fine = (r: unknown): r is Rival => !!r && typeof r === 'object' &&
  Number.isSafeInteger((r as Rival).price) && (r as Rival).price > 0 && (r as Rival).price <= 1e6 &&
  Number.isFinite((r as Rival).at) && (r as Rival).at >= 0

/** The entries worth keeping: a daily key from the last RIVAL_DAYS days (or tomorrow, for a skewed
 * clock) with a whole positive price. Anything else goes. Undefined when nothing is left. */
export function cleanRivals(table: unknown, today: number): Rivals | undefined {
  if (!table || typeof table !== 'object' || Array.isArray(table)) return
  const kept: Rivals = {}
  for (const [key, r] of Object.entries(table)) {
    const n = dayOf(key)
    if (!n || n > today + 1 || n <= today - RIVAL_DAYS || !fine(r)) continue
    kept[key] = { price: r.price, at: r.at }
  }
  return Object.keys(kept).length ? kept : undefined
}

/** Keep a friend's price for a day. Several links for one day keep the cheapest. True if it changed. */
export function noteRival(book: { rivals?: Rivals }, key: string, price: number, now = Date.now()) {
  if (!dayOf(key) || !fine({ price, at: now })) return false
  const old = book.rivals?.[key]
  if (old && old.price <= price) return false
  book.rivals = { ...book.rivals, [key]: { price, at: now } }
  return true
}

/** Two tabs' friend prices together: the cheaper one for each day. */
export function mergeRivals(into: { rivals?: Rivals }, from: { rivals?: Rivals }) {
  for (const [key, r] of Object.entries(from.rivals ?? {})) {
    if (fine(r)) noteRival(into, key, r.price, r.at)
  }
}

/** The goal card's line on a daily with a friend's price. */
export const rivalGoal = (r?: Rival) => r ? `Friend's best: ₹${r.price}` : ''

/** The result card's comparison after a daily win. */
export function rivalLine(you: number, r?: Rival) {
  if (!r) return ''
  const verdict = you < r.price ? 'you win!' : you === r.price ? 'a tie!' : `₹${you - r.price} to beat`
  return `You ₹${you} · your friend ₹${r.price} — ${verdict}`
}

/** The shared score with one short line passing the challenge on, just above the link. */
export function rivalShare(text: string, you: number, r?: Rival) {
  if (!r) return text
  const at = text.lastIndexOf('\n')
  return at < 0 ? `${text}\nBeat my ₹${you}` : `${text.slice(0, at)}\nBeat my ₹${you}${text.slice(at)}`
}

const shape = (b: Build) => JSON.stringify([b.parts.map(p => [p.kind, p.x, p.y, p.rot, !!p.flip]), b.joints.map(j => [j.a, j.ai, j.b, j.bi, j.kind])])
/** The same machine, ignoring how an unset flip was written. */
export const sameBuild = (a?: Build, b?: Build) => !!a && !!b && shape(a) === shape(b)

/** Wait for the browser to be idle (or a moment, where it has no idle callback). */
export const idle = () => new Promise<unknown>(resolve => {
  // Called on globalThis itself: a detached requestIdleCallback throws "Illegal invocation".
  const g = globalThis as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
  if (typeof g.requestIdleCallback === 'function') g.requestIdleCallback(() => resolve(undefined), { timeout: 50 })
  else setTimeout(resolve, 0)
})
/** Run the machine to the end in slices of about `budget` ms each, so a phone stays responsive
 * while the shared replay plays. Each slice takes at least one step. True only for a win. */
export async function provenWin(level: Level, build: Build, wind: boolean, create: (l: Level, b: Build, w: boolean) => Run,
  pause: () => Promise<unknown> = idle, budget = 4, now: () => number = () => performance.now()) {
  const run = create(level, build, wind)
  try {
    let f = run.frame(), steps = 0
    const cap = level.limit + 600
    while (f.status === 'running' && steps < cap) {
      const end = now() + budget
      do { f = run.step(); steps++ } while (f.status === 'running' && steps < cap && now() < end)
      if (f.status === 'running') await pause()
    }
    return f.status === 'success'
  } finally { run.free() }
}

/** A friend's link for today's daily: keep its price once it is proven to win. Not one of the
 * player's own machines for that day (the winner or the draft kept in this browser), which would
 * make them their own rival. Resolves true when the save changed. */
export async function befriend(book: { rivals?: Rivals, winners: Record<string, Build>, builds?: Record<string, Build> }, key: string, level: Level,
  build: Build, wind: boolean, create: (l: Level, b: Build, w: boolean) => Run, ready: () => Promise<unknown>) {
  if (!dayOf(key) || !level.goal || !build.parts.length || sameBuild(book.winners[key], build) || sameBuild(book.builds?.[key], build)) return false
  const price = cost(build)
  if (book.rivals?.[key] && book.rivals[key].price <= price) return false
  await ready()
  if (!await provenWin(level, build, wind, create)) return false
  return noteRival(book, key, price)
}
