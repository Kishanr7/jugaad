import { Container, Graphics } from 'pixi.js'
import type { Mark } from '../art/reactions'
import type { Frame, Level, Part } from '../types'
import { windMarks } from './wind'
import { tiltMarks, tiltState, type TiltLevel } from './tilt'
import { holdMarks, holds, HoldTracker } from './hold'

// Round thirteen: the forces made readable while a run plays. The fan's push sits under the
// parts; the tilt gauge and the hold ring sit over them. Flat strokes only: no blur, no glow.
// Everything here is drawn from frames the run already made; nothing reaches the simulation.
export class Forces {
  /** Under the pieces: the fan's streaks. */
  readonly under = new Container()
  /** Over the pieces: the tilt gauge and the hold ring. */
  readonly over = new Container()
  private wind = new Graphics()
  private marks = new Graphics()
  private hold = new HoldTracker()
  /** What is drawn now, for checks. */
  state: { streaks: number; tilt?: TiltLevel; hold?: number } = { streaks: 0 }
  constructor() {
    this.under.addChild(this.wind)
    this.over.addChild(this.marks)
    this.under.eventMode = this.over.eventMode = 'none'
  }
  mount() { this.hold.reset(); this.wind.clear(); this.marks.clear(); this.state = { streaks: 0 } }
  sync(level: Level, parts: readonly Part[], frame: Frame | undefined, reduced: boolean, low: boolean) {
    const air = windMarks(level, parts, frame, reduced, low)
    paint(this.wind.clear(), air)
    const g = this.marks.clear()
    this.state = { streaks: air.filter(m => m.d === 'line').length / 2 }
    const goal = level.goal
    const cargo = goal && parts.find(p => p.id === goal.target)
    const pose = goal && frame?.poses[goal.target]
    if (!goal || !cargo || !frame || !pose) { if (!frame) this.hold.reset(); return }
    if (holds(goal)) {
      const view = this.hold.update(frame.step, frame.held, goal.holdSteps)
      paint(g, holdMarks(cargo.kind, pose, view))
      this.state.hold = view.share
    }
    if (goal.kind === 'carry') {
      paint(g, tiltMarks(cargo.kind, pose, frame.step, reduced, holds(goal)))
      this.state.tilt = tiltState(pose.angle).level
    }
  }
}

const hex = (c: string) => parseInt(c.slice(1), 16)
function paint(g: Graphics, marks: Mark[]) {
  for (const m of marks) {
    const alpha = m.alpha ?? 1
    if (m.d === 'line') {
      g.moveTo(m.pts[0], m.pts[1])
      for (let i = 2; i < m.pts.length; i += 2) g.lineTo(m.pts[i], m.pts[i + 1])
      g.stroke({ color: hex(m.stroke), width: m.width, alpha, cap: 'round', join: 'round' })
    } else if (m.d === 'oval') {
      g.ellipse(m.x, m.y, m.rx, m.ry).fill({ color: hex(m.fill), alpha })
      if (m.stroke) g.stroke({ color: hex(m.stroke), width: m.width ?? 1, alpha })
    } else if (m.d === 'arc') {
      g.moveTo(m.x + Math.cos(m.from) * m.r, m.y + Math.sin(m.from) * m.r)
      g.arc(m.x, m.y, m.r, m.from, m.to).stroke({ color: hex(m.stroke), width: m.width, alpha, cap: 'round' })
    } else {
      g.poly(m.pts).fill({ color: hex(m.fill), alpha })
      if (m.stroke) g.stroke({ color: hex(m.stroke), width: m.width ?? 2, alpha, join: 'round' })
    }
  }
}
