import { Lookahead, PREVIEW, marks, type Dot, type Path } from './preview'
import type { Build, Level, Point, Run } from './types'

// Round ten's browser glue: the debounced look ahead, the demo's word on the board and the tray
// card's pulse for the free hint. None of it reads or writes the save, the tries or the stars.

type Make = (l: Level, b: Build, wind: boolean) => Run
type Cancel = () => void
export interface Timers {
  /** Run f once ms have passed. */
  after(f: () => void, ms: number): Cancel
  /** Run f at the next idle moment, or soon if the page never idles. */
  idle(f: () => void): Cancel
  now(): number
}
type Idle = { requestIdleCallback?: (f: () => void, o: { timeout: number }) => number, cancelIdleCallback?: (id: number) => void }
export const browserTimers: Timers = {
  after: (f, ms) => { const id = window.setTimeout(f, ms); return () => window.clearTimeout(id) },
  idle: f => {
    const w = window as unknown as Idle
    if (typeof w.requestIdleCallback === 'function' && typeof w.cancelIdleCallback === 'function') {
      const id = w.requestIdleCallback(() => f(), { timeout: PREVIEW.idleTimeoutMs })
      return () => w.cancelIdleCallback!(id)
    }
    const id = window.setTimeout(f, 0)
    return () => window.clearTimeout(id)
  },
  now: () => performance.now()
}

/**
 * Runs the look ahead a moment after the last edit, in short slices, so neither a drag nor a frame
 * waits on it. Making the run is one slice; each later slice steps until PREVIEW.sliceMs have gone
 * or PREVIEW.slice steps, whichever comes first. A newer edit drops the older run and frees it.
 * The steps are the same whatever the slicing, so the line is the same on every device.
 */
export class PathPreview {
  private pending?: Cancel
  private ahead?: Lookahead
  private key = ''
  private asked?: { l: Level, b: Build, wind: boolean }
  last?: Path
  /** The dots on the board now. */
  drawn: Dot[] = []
  constructor(private make: Make, private onDraw: (dots: Dot[], path?: Path) => void, private timers: Timers = browserTimers) {}
  private draw(dots: Dot[], path?: Path) {
    // An empty result still has meaning, even if there wasn't a line to erase.
    if (!path && !dots.length && !this.drawn.length) return
    this.drawn = dots
    this.onDraw(dots, path)
  }
  private later(f: () => void, ms?: number) {
    this.pending = ms === undefined ? this.timers.idle(f) : this.timers.after(f, ms)
  }
  /** Ask for the look ahead of this build. The same build twice does nothing. */
  request(l: Level, b: Build, wind = false) {
    // The editor swaps in a new build object on every edit, so the same object means no edit.
    const a = this.asked
    if (a && a.l === l && a.b === b && a.wind === wind && this.key) return
    const key = l.id + JSON.stringify(b) + wind
    if (key === this.key) { this.asked = { l, b, wind }; return }
    this.cancel()
    this.key = key
    this.asked = { l, b, wind }
    this.draw([])
    const copy = structuredClone(b)
    this.later(() => this.start(l, copy, wind), PREVIEW.debounceMs)
  }
  // Its own slice: making the run (and reading its first frame) is the costliest single call.
  private start(l: Level, b: Build, wind: boolean) {
    this.pending = undefined
    let ahead: Lookahead
    try { ahead = new Lookahead(l, b, this.make, wind) } catch { return }
    this.ahead = ahead
    if (ahead.done) return this.finish(ahead)
    this.later(() => this.slice(ahead))
  }
  private slice(ahead: Lookahead) {
    this.pending = undefined
    if (this.ahead !== ahead) return ahead.free()
    const t0 = this.timers.now()
    let done = false
    try {
      for (let n = 0; !done && n < PREVIEW.slice; n++) {
        done = ahead.advance(1)
        if (this.timers.now() - t0 >= PREVIEW.sliceMs) break
      }
    } catch { ahead.free(); this.ahead = undefined; return }
    if (!done) return this.later(() => this.slice(ahead))
    this.finish(ahead)
  }
  private finish(ahead: Lookahead) {
    this.ahead = undefined
    this.last = ahead.path()
    this.draw(marks(this.last), this.last)
  }
  /** Drop any pending or half-run look ahead. The line stays until clear() or the next draw. */
  cancel() {
    this.pending?.(); this.pending = undefined
    this.ahead?.free(); this.ahead = undefined
    this.key = ''; this.last = undefined; this.asked = undefined
  }
  clear() { this.cancel(); this.draw([]) }
}

/** The demo's word, for a second, beside where the part landed. */
export function verbLabel(host: HTMLElement, text: string, at: Point, ms: number, radius = 18, ahead = 0) {
  host.querySelector('#demo-verb')?.remove()
  const b = document.createElement('b')
  b.id = 'demo-verb'; b.className = 'demo-verb'
  b.setAttribute('aria-hidden', 'true')
  b.textContent = text
  host.append(b)
  // The toolbar and joint price toast settle later in the same edit.
  const frame = requestAnimationFrame(() => {
    const box = host.getBoundingClientRect(), bar = host.querySelector('#handle')!.getBoundingClientRect()
    const obstacles = [bar, document.getElementById('toast')!.getBoundingClientRect()].filter(r => r.width)
    const w = b.offsetWidth, h = b.offsetHeight, gap = radius + 10
    // On the floor there's no room below. Prefer the side behind the moving part.
    const right = [at.x + gap + Math.max(0, ahead), at.y - h / 2]
    const left = [at.x - gap - w + Math.min(0, ahead), at.y - h / 2]
    const places = [
      [at.x - w / 2, at.y + gap], ...(ahead > 0 ? [left, right] : [right, left]),
      [at.x - w / 2, at.y - gap - h],
      ...obstacles.flatMap(r => [[at.x - w / 2, r.top - h - 5], [at.x - w / 2, r.bottom + 5]])
    ]
    const [x,y] = places.find(([x,y]) =>
      x >= box.left + 4 && x + w <= box.right - 4 && y >= box.top + 4 && y + h <= box.bottom - 4 &&
      obstacles.every(r => x + w <= r.left - 4 || x >= r.right + 4 || y + h <= r.top - 4 || y >= r.bottom + 4)
    ) ?? [at.x - w / 2, at.y < bar.top ? bar.top - h - 5 : bar.bottom + 5]
    b.style.left = Math.min(box.width - w - 4, Math.max(4, x - box.left)) + 'px'
    b.style.top = Math.min(box.height - h - 4, Math.max(4, y - box.top)) + 'px'
  })
  const id = window.setTimeout(() => b.remove(), ms)
  return () => { cancelAnimationFrame(frame); window.clearTimeout(id); b.remove() }
}

/** Bring a tray card wholly into view, and say whether it was out of it. */
export function showCard(tray: HTMLElement, card: HTMLElement, behavior: ScrollBehavior = 'auto') {
  const a = card.getBoundingClientRect(), b = tray.getBoundingClientRect()
  // The side tray snaps cards to its top edge (6px of padding, phone.css). Stopping anywhere else, it would slip back.
  if (a.top < b.top - 1 || a.bottom > b.bottom + 1) tray.scrollTo({ top: tray.scrollTop + a.top - b.top - 6, behavior })
  else if (a.left < b.left - 1 || a.right > b.right + 1) card.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior })
  else return false
  return true
}
/** A marigold pulse on one tray card for the free hint. */
export function pulseCard(tray: HTMLElement, kind: string, ms: number) {
  const card = tray.querySelector<HTMLElement>(kind === 'joins' ? '.joins' : `[data-kind="${kind}"]`)
  if (!card) return () => {}
  for (const c of tray.querySelectorAll('.hint-pulse')) c.classList.remove('hint-pulse')
  card.classList.add('hint-pulse')
  showCard(tray, card)
  const id = window.setTimeout(() => card.classList.remove('hint-pulse'), ms)
  return () => { window.clearTimeout(id); card.classList.remove('hint-pulse') }
}
