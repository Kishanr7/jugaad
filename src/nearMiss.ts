import { HEIGHT, PARTS, WIDTH } from './parts'
import { placeWords } from './art/places'
import type { Frame, Level, Pose } from './types'

// Round eleven: why a run missed, read from the recorded frames and the goal's own rules.
// Nothing here runs the simulation again. The note is the short chalk line on the board and
// the line is the result card's sentence, so both always say the same thing.
export type MissWhy = 'tipped' | 'hold' | 'reached' | 'high' | 'low' | 'short-near' | 'past-near'
  | 'past' | 'over' | 'under' | 'below' | 'hardly' | 'away' | 'time' | 'short'
export interface NearMiss {
  why: MissWhy
  /** The recorded frame the board freezes on: the closest, or the last one in view for a cargo that never got nearer. */
  step: number
  /** The cargo's pose on that frame, where its ghost is drawn. */
  pose: Pose
  note: string
  line: string
}

const TILT = 35
// A cargo that ended up this far from its start did move, just not toward the goal.
const MOVED = 80
const ROUND = new Set(['marble', 'ladoo', 'wheel', 'tyre', 'roller'])
const sign = (v: number) => v < 0 ? -1 : v > 0 ? 1 : 0
const degrees = (a: number) => {
  let d = a * 180 / Math.PI % 360
  if (d > 180) d -= 360
  if (d < -180) d += 360
  return Math.abs(d)
}

export function nearMiss(level: Pick<Level, 'goal' | 'fixtures'>, frames: readonly Frame[], cargo = 'cargo'): NearMiss | undefined {
  const g = level.goal
  if (!g) return
  const recorded = frames.filter(f => f.poses[g.target])
  const last = recorded.at(-1)
  if (!last || last.status === 'success') return
  const kind = level.fixtures.find(p => p.id === g.target)?.kind
  const size = kind ? PARTS[kind] : { w: 40, h: 40 }
  const noun = g.place ? placeWords[g.place].noun : 'the goal'
  const make = (why: MissWhy, f: Frame, note: string, line: string): NearMiss =>
    ({ why, step: f.step, pose: { ...f.poses[g.target] }, note, line })

  // The carry rule: the cargo leaned past 35°.
  const tipped = g.kind === 'carry' ? recorded.find(f => degrees(f.poses[g.target].angle) > TILT) : undefined
  if (tipped || /tipped/.test(last.reason ?? '')) {
    const f = tipped ?? last, d = Math.round(degrees(f.poses[g.target].angle))
    // Round thirteen: a cargo that fell and only tipped on landing outside the box didn't fail
    // for a shaky ride, so say where it fell. The sim's own verdict is the same either way.
    const at = f.poses[g.target], inBox = (p: Pose) => Math.abs(p.x - g.x) <= g.w / 2 && Math.abs(p.y - g.y) <= g.h / 2
    if (!inBox(at)) {
      const before = recorded.filter(r => r.step < f.step)
      if (before.some(r => inBox(r.poses[g.target]))) return make('tipped', f, `fell out of ${noun}`, `The ${cargo} fell out of ${noun}.`)
      const from = recorded[0].poses[g.target]
      if (at.y > g.y + g.h / 2 && at.y - from.y >= MOVED) return make('tipped', f, `fell past ${noun}`, `The ${cargo} fell past ${noun}.`)
    }
    return make('tipped', f, `tipped at ${d}°`, `The ${cargo} tipped at ${d}°. Try a steadier ride!`)
  }

  // The hold rule: it got in but the timer never filled.
  const hold = g.holdSteps ?? 1
  let held = recorded[0]
  for (const f of recorded) if (f.held > held.held) held = f
  if (hold > 1 && held.held > 0) {
    const s = (Math.floor(held.held / 6) / 10).toFixed(1)
    return make('hold', held, "didn't stay long enough", `The ${cargo} didn't stay long enough. Held for ${s} s, aim for ${hold / 60} s.`)
  }

  // Everything else is about the gap between the cargo's centre and the goal box.
  const excess = (p: Pose) => {
    const ox = Math.abs(p.x - g.x) - g.w / 2, oy = Math.abs(p.y - g.y) - g.h / 2
    return { dx: ox > 0 ? ox * sign(p.x - g.x) : 0, dy: oy > 0 ? oy * sign(p.y - g.y) : 0 }
  }
  const gaps = recorded.map(f => { const e = excess(f.poses[g.target]); return { ...e, gap: Math.hypot(e.dx, e.dy) } })
  let best = 0
  for (let i = 1; i < gaps.length; i++) if (gaps[i].gap < gaps[best].gap) best = i
  const closest = recorded[best], { dx, dy, gap } = gaps[best], start = gaps[0]
  if (gap === 0) return make('reached', closest, "didn't stay", `The ${cargo} reached the goal but didn't stay.`)
  const share = start.gap >= 8 ? Math.max(0, Math.round(100 * (1 - gap / start.gap))) : undefined
  const away = share === undefined ? '' : `, ${share}% of the way there`

  // Within about one cargo size: "a finger" off, and which way.
  if (Math.abs(dx) < size.w && Math.abs(dy) < size.h) {
    if (Math.abs(dy) / size.h >= Math.abs(dx) / size.w) {
      const high = dy < 0
      return make(high ? 'high' : 'low', closest, `a finger too ${high ? 'high' : 'low'}`, `So close! The ${cargo} was a finger too ${high ? 'high' : 'low'}.`)
    }
    const past = start.dx !== 0 && sign(dx) === -sign(start.dx)
    return past
      ? make('past-near', closest, `a finger past ${noun}`, `So close! The ${cargo} stopped a finger past ${noun}.`)
      : make('short-near', closest, `a finger short of ${noun}`, `So close! The ${cargo} stopped a finger short of ${noun}.`)
  }
  if (share !== undefined && share < 15) {
    // The closest frame is the start here, so freeze where the machine ended up, while the cargo is still in view.
    const seen = recorded.filter(f => {
      const { x, y } = f.poses[g.target]
      return x >= 0 && x <= WIDTH && y >= 0 && y <= HEIGHT
    }).at(-1) ?? closest
    const from = recorded[0].poses[g.target], to = seen.poses[g.target], mx = to.x - from.x, my = to.y - from.y
    const went = Math.hypot(mx, my) < MOVED ? '' : Math.abs(my) >= Math.abs(mx) ? my > 0 ? 'down' : 'up' : mx > 0 ? 'right' : 'left'
    // Push from where it ended up. After a fall that is just the street, so push from the start instead.
    const e = excess(to), end = { ...e, gap: Math.hypot(e.dx, e.dy) }, need = went === 'down' ? start : end
    const across = Math.abs(need.dx) > need.gap / 5 ? need.dx < 0 ? 'right' : 'left' : ''
    const way = need.dy > need.gap / 5 ? across ? `up and ${across}` : 'up' : across || 'down'
    const push = `It needs a ${end.gap < start.gap * .99 ? 'harder ' : ''}push ${way}.`
    if (!went) return make('hardly', seen, 'hardly moved', `The ${cargo} hardly moved toward the goal. ${push}`)
    // The right way, but a long way to go.
    if (way.includes(went)) return make('short', closest, 'fell short', `The ${cargo} fell short${share ? away : ' of ' + noun}. ${push}`)
    const note = went === 'down' ? 'fell down' : went === 'up' && end.dy < 0 ? 'went too high' : `went ${went}`
    return make('away', seen, note, `The ${cargo} ${note}. It needs a push ${way}.`)
  }

  // It crossed the goal's columns from one side to the other without ever being inside.
  const side = sign(start.dx)
  const crossing = side ? gaps.findIndex(e => sign(e.dx) !== side) : -1
  if (crossing >= 0 && gaps.some(e => sign(e.dx) === -side)) {
    // Where it crossed says how: well above, well below, or just off the spot's height.
    const { dy: across } = gaps[crossing], over = across <= -size.h, under = across >= 2 * size.h
    const round = !!kind && ROUND.has(kind)
    const verb = over ? 'flew over' : under ? (round ? 'rolled under' : 'passed under') : round ? 'rolled past' : 'went past'
    return make(over ? 'over' : under ? 'under' : 'past', closest, `${verb} ${noun}`, `The ${cargo} ${verb} ${noun}.`)
  }
  if (dx === 0) {
    return dy < 0
      ? make('over', closest, `went over ${noun}`, `The ${cargo} went over ${noun}.`)
      : make('below', closest, `stayed below ${noun}`, `The ${cargo} stayed below ${noun}${away}.`)
  }
  // Still on its way when the clock stopped.
  const before = recorded[Math.max(0, recorded.length - 31)], tail = gaps[Math.max(0, gaps.length - 31)]
  const end = last.poses[g.target], then = before.poses[g.target]
  if (/time/i.test(last.reason ?? '') && Math.hypot(end.x - then.x, end.y - then.y) > 10 && gaps.at(-1)!.gap < tail.gap - 2) {
    return make('time', closest, 'time ran out', share === undefined
      ? `Time ran out before the ${cargo} got there.` : `Time ran out with the ${cargo} ${share}% of the way there.`)
  }
  return make('short', closest, 'fell short', `The ${cargo} fell short${away || ' of ' + noun}.`)
}
