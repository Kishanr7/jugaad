import { Container, Graphics } from 'pixi.js'
import { spotFor, type Spot } from '../art/places'
import { reaction, reacts, type Mark } from '../art/reactions'
import type { Goal } from '../types'

// Round eleven: the destination's answer to a win, on its own flat layer over the place drawing.
// Crisp shapes only (no blur, no glow). It never touches the run, the stars or the save.
export class Reaction {
  readonly layer = new Container()
  private g = new Graphics()
  private goal?: Goal
  private spot?: Spot
  /** Where the reaction is now: undefined when nothing is drawn. */
  at?: number
  /** Where the winning cargo came to rest across the board. */
  cargoX?: number
  constructor() {
    this.layer.addChild(this.g)
    this.layer.eventMode = 'none'
  }
  mount(goal: Goal | null, cargoHeight: number) {
    this.cargoX = undefined
    this.goal = goal && reacts(goal.place) ? goal : undefined
    this.spot = this.goal && spotFor(this.goal, cargoHeight)
    this.draw(undefined)
  }
  /** Draw the reaction at `t` (0 to 1), or clear it with undefined. */
  draw(t: number | undefined, still = false) {
    const g = this.g.clear()
    this.at = undefined
    if (t === undefined || !this.goal || !this.spot) return
    this.at = t
    const ox = this.goal.x + this.spot.shift, oy = this.goal.y
    for (const m of reaction(this.goal.place, this.spot, t, still, (this.cargoX ?? ox) - ox)) paint(g, m, ox, oy)
  }
}

function paint(g: Graphics, m: Mark, ox: number, oy: number) {
  const alpha = m.alpha ?? 1
  const move = (pts: number[]) => pts.map((v, i) => v + (i % 2 ? oy : ox))
  if (m.d === 'poly') {
    g.poly(move(m.pts)).fill({ color: m.fill, alpha })
    if (m.stroke) g.stroke({ color: m.stroke, width: m.width ?? 2, alpha, join: 'round' })
  } else if (m.d === 'line') {
    const p = move(m.pts)
    g.moveTo(p[0], p[1])
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1])
    g.stroke({ color: m.stroke, width: m.width, alpha, cap: 'round', join: 'round' })
  } else if (m.d === 'oval') {
    g.ellipse(m.x + ox, m.y + oy, m.rx, m.ry).fill({ color: m.fill, alpha })
    if (m.stroke) g.stroke({ color: m.stroke, width: m.width ?? 2, alpha })
  } else {
    g.moveTo(m.x + ox + Math.cos(m.from) * m.r, m.y + oy + Math.sin(m.from) * m.r)
    g.arc(m.x + ox, m.y + oy, m.r, m.from, m.to).stroke({ color: m.stroke, width: m.width, alpha, cap: 'round' })
  }
}
