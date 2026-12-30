// Round thirteen: a solved puzzle reopens as a challenge. The board comes back clean (a slot
// board, with empty slots) and the best machine shows as a faint outline to beat, with the price
// it scored and the price for the next star. "Load my best" puts the winner back in the editor.
// A draft that differs from the winner is unfinished tinkering and opens as before. Nothing here
// writes the best score or its machine.
import { bands, type RecordBook, type Score } from './progress'
import { cost, PARTS } from './parts'
import { rivalGoal, sameBuild, type Rival } from './rival'
import { btn } from './icons'
import type { Build, Level } from './types'
import './rematch.css'

export interface Rematch { best: Score; winner?: Build }

/** A clean board to beat the best on, or undefined to open the saved draft as before. */
export function rematchFor(book: Pick<RecordBook, 'best' | 'builds' | 'winners'>, key: string, level: Level): Rematch | undefined {
  const best = book.best[key]
  if (!best || !level.goal) return
  const draft = book.builds[key], winner = book.winners[key]
  if (draft && (draft.parts.length || draft.joints.length) && !sameBuild(draft, winner)) return
  return { best, winner }
}

/** What a button calls the saved machine. A progress file can bring a better score without its
 * machine, and then the machine kept here is dearer than the best, so it goes by its own price. */
export const machineName = (winner: Build, best?: Score) => cost(winner) === best?.rupees ? 'best' : `₹${cost(winner)} build`

const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n)

/** "Your best ₹72 ★★☆ · ★★★ at ₹48 or less", or what a three-star best can still go for. */
export function bestLine(level: Level, best: Score) {
  const head = `Your best ₹${best.rupees} ${starText(best.stars)}`
  const three = bands(level).three
  // Under the price but capped by the sketch or the next hint: the third star needs a solo win.
  if (best.stars < 3) return best.rupees <= three ? `${head} · solve it alone for ★★★` : `${head} · ★★★ at ₹${three} or less`
  // A first-steps puzzle can't be a champion (its slots hold the cheapest fix already), so a
  // three-star best there has nothing left to chase.
  if (level.tutorial) return head
  if (best.champion) return `${head} · Jugaad champion`
  // Below our price without the champion mark: a sketched win. There is nothing of ours left to beat.
  return best.rupees < three ? head : `${head} · under ₹${three} beats our fix`
}

/** The ✦ challenge while the best win has not used the puzzle's silly part. Dailies have none. */
export function sillyLine(level: Level, best: Score, daily: boolean) {
  if (daily || level.tutorial || !level.silly || best.badge) return ''
  return `✦ Win with the ${PARTS[level.silly].name.toLowerCase()} for Pure Jugaad`
}

/** Rupees still to save for three stars, or 0. */
export function starGap(level: Level, best?: Score) {
  if (!best || best.stars >= 3) return 0
  return Math.max(0, best.rupees - bands(level).three)
}

/** The goal card's lines below the task: best, ✦ and a friend's daily price. */
export function goalLines(level: Level, best: Score | undefined, daily: boolean, rival?: Rival) {
  return [best ? bestLine(level, best) : '', best ? sillyLine(level, best, daily) : '', daily ? rivalGoal(rival) : ''].filter(Boolean)
}

/** Put the lines on the goal card, in place of any it already shows. A best line takes the place
 * of the plain star target. */
export function decorateGoal(card: HTMLElement | null, lines: string[], hasBest: boolean) {
  if (!card) return
  for (const old of card.querySelectorAll('em.best-line')) old.remove()
  if (!lines.length) return
  const target = card.querySelector('em')
  if (hasBest && target) target.remove()
  for (const text of lines) {
    const em = document.createElement('em')
    em.className = 'best-line'
    em.textContent = text
    card.append(em)
  }
}

/** The bar's Load my best button and, on boards with no goal card, the best line on the board. */
export function mountRematch(hud: HTMLElement, stageHost: HTMLElement, level: Level, r: Rematch, note: boolean) {
  unmountRematch()
  if (r.winner) {
    const wrap = document.createElement('div')
    wrap.id = 'rematch'
    const name = machineName(r.winner, r.best), best = name === 'best'
    wrap.innerHTML = btn('load-best', best ? 'Load my best' : `Load ${name}`, 'rewind', 'yellow')
    if (best) {
      const button = wrap.querySelector('button')!
      const said = `Load my best build, ₹${r.best.rupees}, ${r.best.stars} of 3 stars`
      button.setAttribute('aria-label', said)
      button.title = said
    }
    const after = hud.querySelector('#tracing') ?? hud.querySelector('.ideas')
    if (after) after.after(wrap)
    else hud.append(wrap)
  }
  if (note) {
    const line = document.createElement('div')
    line.id = 'best-note'
    line.setAttribute('role', 'status')
    line.textContent = [bestLine(level, r.best), sillyLine(level, r.best, false)].filter(Boolean).join('\n')
    stageHost.append(line)
  }
}
export function unmountRematch() {
  document.getElementById('rematch')?.remove()
  document.getElementById('best-note')?.remove()
}
/** The board line folds away once building starts; the button stays until it is used. */
export function syncRematch(building: boolean, running: boolean) {
  const note = document.getElementById('best-note')
  if (note) note.hidden = building || running
}
