// Round eleven: after a win, the last moments again at 0.4x under a flat "ACTION REPLAY" band,
// TV cricket style, before the JUGAAD! stamp lands. It only draws recorded frames: the stars,
// the tries, the save and the run itself are never touched. Any tap or key skips to the stamp.
export const ACTION_REPLAY = {
  /** How much of the run comes back, in seconds of game time. */
  seconds: .7,
  /** Playback speed. */
  rate: .4,
  /** A beat on the finished board, with its confetti, before the cut. */
  lead: 260,
  /** The last frame stays up this long so the destination's reaction can land. */
  hold: 420,
  /** The reaction starts this far through the replay. */
  reactFrom: .55
}

/** The recorded steps to replay: the last ~0.7 s, or the whole run if it was shorter. */
export function replayWindow(earliest: number, latest: number) {
  return { from: Math.max(earliest, latest - Math.round(ACTION_REPLAY.seconds * 60)), to: latest }
}

export interface ReplayState {
  /** The recorded step to draw now. */
  step: number
  /** The band is up and the frames are rolling (false during the opening beat). */
  rolling: boolean
  /** The destination's reaction, 0 to 1. */
  reaction: number
  done: boolean
}

export class ActionReplay {
  elapsed = 0
  constructor(readonly from: number, readonly to: number) {}
  /** Real milliseconds the frames take to roll at 0.4x. */
  get rollMs() { return (this.to - this.from) / 60 / ACTION_REPLAY.rate * 1000 }
  get totalMs() { return ACTION_REPLAY.lead + this.rollMs + ACTION_REPLAY.hold }
  advance(ms: number) { this.elapsed += Math.max(0, ms); return this.state }
  get state(): ReplayState {
    const { lead, hold, reactFrom } = ACTION_REPLAY
    const t = this.elapsed - lead, roll = this.rollMs
    const rolling = t >= 0
    const step = !rolling ? this.to : Math.min(this.to, this.from + Math.floor(t / 1000 * 60 * ACTION_REPLAY.rate))
    const start = roll * reactFrom
    const reaction = !rolling ? 0 : Math.max(0, Math.min(1, (t - start) / Math.max(1, roll - start + hold * .6)))
    return { step, rolling, reaction, done: this.elapsed >= this.totalMs }
  }
}

/** The flat band across the board, at the bottom (`low`) when the destination is high up, so it never hides the win. It never takes input: a tap anywhere skips. */
export function actionBand(host: HTMLElement, low = false) {
  const band = document.createElement('div')
  band.id = 'action-replay'
  band.setAttribute('role', 'status')
  band.hidden = true
  if (low) band.classList.add('low')
  const title = document.createElement('b')
  title.textContent = 'Action replay'
  const speed = document.createElement('i')
  speed.textContent = `${ACTION_REPLAY.rate}×`
  const skip = document.createElement('small')
  skip.textContent = 'Tap to skip'
  band.append(title, speed, skip)
  host.append(band)
  return {
    show() { if (band.hidden) { band.hidden = false; band.classList.add('in') } },
    remove() { band.remove() }
  }
}

/**
 * While the replay runs, a tap or a key only skips it. The click that follows is swallowed too,
 * so a skip never also presses whatever was under the finger or had focus. Browser shortcuts, Tab and bare
 * modifier keys pass straight through.
 */
export function skipOnInput(active: () => boolean, skip: () => void, target: Window = window) {
  let swallowClick = 0
  const take = (ev: Event) => {
    swallowClick = performance.now() + 700
    skip()
    ev.preventDefault(); ev.stopPropagation()
  }
  target.addEventListener('pointerdown', ev => { if (active()) take(ev) }, { capture: true })
  target.addEventListener('click', ev => {
    if (performance.now() > swallowClick) return
    swallowClick = 0
    ev.preventDefault(); ev.stopPropagation()
  }, { capture: true })
  target.addEventListener('keydown', ev => {
    const k = ev as KeyboardEvent
    if (!active() || k.ctrlKey || k.metaKey || k.altKey || ['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(k.key)) return
    take(ev)
  }, { capture: true })
}
