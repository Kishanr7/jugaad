import { JOINTS } from './parts'
import { jointVerb } from './verbs'
import type { Build, JointKind, Kind, Level } from './types'

// Round eleven: offer only the joins a puzzle needs, name them on the tray, and say one thing
// about changing a joint everywhere. Nothing here touches the sim, the parts or the levels.

export const ORDER: readonly JointKind[] = ['nail', 'hinge', 'rope', 'band']
// Auto and the drop snap make these two, so every puzzle that can pay for them offers them.
const BASE: readonly JointKind[] = ['nail', 'hinge']
// The joins a player meets for the first time in some puzzle, with a one-time line.
export const NEW_KINDS: readonly JointKind[] = ['rope', 'band']
export const JOIN_RULE = 'Tap a joint to change or untie it.'
export const NO_ROPE = 'Make the dots touch to nail or hinge them.'
export const joinLabel = (k: JointKind) => k === 'band' ? 'Rubber band' : k[0].toUpperCase() + k.slice(1)
// The tray card's own short word. The full verb (src/verbs.ts) is in its accessible name,
// the inspector and the Joins dialog.
export const cardVerb: Record<JointKind, string> = { nail: 'fixes', hinge: 'turns', rope: 'ties', band: 'pulls' }

type Puzzle = Pick<Level, 'id' | 'goal' | 'budget' | 'solutions'>
/** Joint kinds the puzzle's own solutions use. */
export function solutionJoins(l: Pick<Level, 'solutions'>) {
  const used = new Set([...l.solutions.obvious.joints, ...l.solutions.cheap.joints].map(j => j.kind))
  return ORDER.filter(k => used.has(k))
}
/** Dailies and the sandbox keep every kind. */
export const offersAll = (l: Pick<Level, 'id' | 'goal'>) => !l.goal || l.id.startsWith('daily')
/**
 * The kinds this puzzle offers: nail and hinge, the kinds its solutions use (or every kind on a
 * daily and in the sandbox) that the budget can pay for, and whatever the build already holds.
 * A build from a save or a share link keeps every joint it has: its kinds stay on offer.
 */
export function joinKinds(l: Puzzle, build?: Pick<Build, 'joints'>) {
  const held = new Set(build?.joints.map(j => j.kind))
  const want = offersAll(l) ? ORDER : [...BASE, ...solutionJoins(l)]
  return ORDER.filter(k => held.has(k) || want.includes(k) && JOINTS[k] <= l.budget)
}
// Round eleven: long parts that a player lays across a fixed piece to make a seesaw or a lever.
export const BEAMS: readonly Kind[] = ['bamboo', 'plank', 'roller', 'blade']
/** One end of a join Auto is about to make: the part's kind, whether it is a fixed board piece, and the dot. */
export interface AutoEnd { kind?: Kind; fixed?: boolean; i: number }
const spins = (e: AutoEnd) => e.i === 0 && (e.kind === 'wheel' || e.kind === 'tyre')
const pivots = (beam: AutoEnd, post: AutoEnd) => beam.i === 0 && !beam.fixed && !!beam.kind && BEAMS.includes(beam.kind) && !!post.fixed
/**
 * What Auto makes of two touching dots: a hinge at a wheel or tyre centre, as before; a hinge where a
 * beam's middle dot meets a fixed piece's dot (a pivot), if this puzzle offers the hinge; else a nail.
 */
export function autoKind(a: AutoEnd, b: AutoEnd, kinds: readonly JointKind[]): JointKind {
  if (spins(a) || spins(b)) return 'hinge'
  if (kinds.includes('hinge') && (pivots(a, b) || pivots(b, a))) return 'hinge'
  return 'nail'
}
/** The next kind a tap on a joint turns it into, among the kinds on offer. */
export function nextKind(kind: JointKind, kinds: readonly JointKind[]) {
  const list = ORDER.filter(k => k === kind || kinds.includes(k))
  return list[(list.indexOf(kind) + 1) % list.length]
}
/** Rope or band this puzzle's solutions bring in that the save hasn't met yet. */
export function newJoins(l: Pick<Level, 'goal' | 'solutions'>, met: readonly JointKind[] = []) {
  if (!l.goal) return []
  return solutionJoins(l).filter(k => NEW_KINDS.includes(k) && !met.includes(k))
}

/** How the tray card and its accessible name say one join. Keeps the lowercase "rope ₹3" earlier rounds read. */
export const joinSaid = (k: JointKind) => `${k === 'band' ? 'Rubber band' : k} ₹${JOINTS[k]} ${jointVerb[k]}`
/** The tray card's face: each join on offer as its mark, name, price and word, then "How to join". */
export function joinRows(kinds: readonly JointKind[]) {
  return `<span class="title">Joins</span>
    <span class="kinds${kinds.length > 2 ? ' many' : ''}" aria-hidden="true">${kinds.map(k => `<b class="${k}"><em></em><span class="n">${k === 'band' ? 'Band' : joinLabel(k)}</span><span class="p"> ₹${JOINTS[k]}</span><span class="v"> ${cardVerb[k]}</span></b>`).join('')}</span>
    <small>How to join</small>`
}
/** Refresh the tray card when the kinds on offer change, as after Restore best. */
export function syncJoinsCard(tray: HTMLElement | null, kinds: readonly JointKind[]) {
  const card = tray?.querySelector<HTMLElement>('.joins')
  if (!card || !kinds.length || card.dataset.kinds === kinds.join(' ')) return
  card.dataset.kinds = kinds.join(' ')
  card.setAttribute('aria-label', `Joins: ${kinds.map(joinSaid).join(', ')}. How to join two parts`)
  card.innerHTML = joinRows(kinds)
}

/** Step two of the Joins dialog, and the line under the steps, for the kinds on offer. */
export function joinSteps(kinds: readonly JointKind[]) {
  const extra = kinds.filter(k => NEW_KINDS.includes(k)).map(k => `<b>${k === 'band' ? 'Band' : joinLabel(k)}</b>`)
  const auto = ['nail', 'hinge'].filter(k => kinds.includes(k as JointKind)).map(k => `<b>${joinLabel(k as JointKind)}</b>`)
  const step = extra.length ? `Keep <b>Auto</b> or pick ${extra.join(' or ')}.`
    : `Keep <b>Auto</b>. It picks the ${auto.join(' or the ')}.`
  const apart = kinds.includes('rope') ? ' Dots apart get a rope.' : ' Dots apart are not joined: make them touch.'
  return { step, line: `Auto: touching dots get a nail. A wheel's centre, or a beam's middle on a fixed piece, gets a hinge.${apart} ${JOIN_RULE}` }
}
/** The joining lines of How to play. */
export function helpJoins(kinds: readonly JointKind[]) {
  const apart = kinds.includes('rope') ? ` Tap two dots apart for a ₹${JOINTS.rope} rope.` : ' Dots must touch to join.'
  const pick = kinds.filter(k => NEW_KINDS.includes(k)).map(k => k === 'band' ? 'band' : k)
  return `<p>Match two dots for a ₹${JOINTS.nail} nail. Wheel and tyre centres, and a beam's middle on a fixed piece, snap with a ₹${JOINTS.hinge} hinge so they turn.${apart}</p>
    <p>${JOIN_RULE} Drag to move a build. ${pick.length ? `Use Join to pick a ${pick.join(' or ')}.` : 'Use Join to connect dots.'} Pinch to zoom and pan.</p>`
}

/** The one-time line that names a join a puzzle brings in for the first time. */
export function joinNews(kinds: readonly JointKind[]) {
  const how: Partial<Record<JointKind, string>> = { rope: 'Tap two dots that are apart to tie one.', band: 'Pick Band, then tap two dots.' }
  return kinds.map(k => `<p class="${k}"><em aria-hidden="true"></em><span><b>New join: ${joinLabel(k)} ₹${JOINTS[k]}</b> ${jointVerb[k]}. ${how[k] ?? ''}</span></p>`).join('')
}
export const NEWS_MS = 7000
/**
 * Show the line on the board for a few seconds and pulse the tray's Joins card where the join lives.
 * The card is not scrolled into view: the press that hid the goal may be a drag out of the tray.
 */
export function announceJoins(host: HTMLElement, tray: HTMLElement | null, kinds: readonly JointKind[], ms = NEWS_MS) {
  host.querySelector('#join-new')?.remove()
  const line = document.createElement('div')
  line.id = 'join-new'
  line.setAttribute('role', 'status')
  line.innerHTML = joinNews(kinds)
  host.append(line)
  const card = tray?.querySelector('.joins')
  card?.classList.add('hint-pulse')
  const id = window.setTimeout(() => { line.remove(); card?.classList.remove('hint-pulse') }, ms)
  return () => { window.clearTimeout(id); line.remove(); card?.classList.remove('hint-pulse') }
}
