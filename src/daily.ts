// Round eleven: what the daily shows around the puzzle. The streak on the home button, the
// score a player shares with a watch link, and tomorrow's teaser on the result card.
// Everything here is plain strings and numbers, so it can be tested without a page.
import { placeWords } from './art/places'
import { icon } from './icons'
import { cost } from './parts'
import { dailyFor, dayNumber, site, type RecordBook } from './progress'
import type { Build, Kind, Level, Place } from './types'
import './daily.css'

export const isDaily = (l: Pick<Level, 'id'>) => /^daily\d+$/.test(l.id)

// One picture per part, in the order they were placed. A friend sees the idea, not the layout.
export const PART_ICONS: Record<Kind, string> = {
  bamboo: '🎋', plank: '🪵', brick: '🧱', crate: '📦', wheel: '🚲', tyre: '🛞', roller: '🥖', marble: '🔵',
  fan: '🌀', cooker: '🍲', balloon: '🎈', umbrella: '☂️', bucket: '🪣', mattress: '🛌', goat: '🐐', ladoo: '🟠',
  tiffin: '🍱', chai: '☕', almirah: '🗄️', charpai: '🛏️', tumbler: '🥛', engine: '⚙️', blade: '🌬️', stove: '♨️'
}
const MAX_ICONS = 8
export function partIcons(b: Build) {
  const all = b.parts.map(p => PART_ICONS[p.kind] ?? '')
  return all.length > MAX_ICONS ? all.slice(0, MAX_ICONS).join('') + '…' : all.join('')
}

/** The shared score, with a link that opens the same machine to watch. No name, no save data. */
export function dailyShare(day: number, b: Build, tries: number, fragment: string) {
  const icons = partIcons(b)
  return `Jugaad #${day} ✅ ₹${cost(b)}${icons ? ' ' + icons : ''} · ${tries} ${tries === 1 ? 'try' : 'tries'}\n${site}/${fragment}`
}

/** The line a friend sees on a shared daily: the price to beat. */
export const beatLine = (b: Build) => `Beat ₹${cost(b)}`

/** A streak worth showing: two days or more, and still alive (today's or yesterday's daily done).
 * It stays up once today's daily is done, so finishing it never reads like losing the streak. */
export function liveStreak(book: Pick<RecordBook, 'streak' | 'lastDaily'>, today = dayNumber()) {
  return book.lastDaily >= today - 1 && book.lastDaily <= today && book.streak >= 2 ? book.streak : 0
}

/** The home screen's Daily button, with the streak when there is one to keep. */
export function dailyButton(book: Pick<RecordBook, 'streak' | 'lastDaily'>, today = dayNumber()) {
  const n = liveStreak(book, today)
  const label = n ? `Daily Jugaad, ${n}-day streak` : 'Daily Jugaad'
  return `<button type="button" data-do="daily" class="cut" aria-label="${label}" title="${label}">${icon('daily')}<span>Daily Jugaad</span>${n ? `<b class="streak" aria-hidden="true">🔥 ${n}</b>` : ''}</button>`
}

// Where tomorrow's cargo is going, in a few words.
const TEASERS: Record<Place, string> = {
  thali: 'a thali', stall: 'the tea stall', hand: 'a waiting hand', doorway: 'a low door', bell: 'a bell',
  window: 'a window', tempo: 'the tempo', switch: 'a switch', stumps: 'the stumps', hoop: 'the marigold hoop',
  cat: 'the cat', bed: 'Dadaji’s bed'
}
/** Tomorrow's destination for the result card, or '' if the puzzle has none. */
export function tomorrow(pool: Level[], today: number) {
  const place = dailyFor(pool, today + 1)?.goal?.place
  return place ? `Tomorrow: ${TEASERS[place] ?? placeWords[place].noun}` : ''
}
