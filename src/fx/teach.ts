import { Container, Graphics, Sprite, Texture } from 'pixi.js'
import { partArt } from '../art'
import { PARTS } from '../parts'
import { DEMO, demoPose, type Arrow, type Demo } from '../demo'
import { HINT_FOCUS } from '../hintFocus'
import type { Dot } from '../preview'
import type { Part, Point, WorldName } from '../types'

// Round ten's three teaching marks on the board: the look-ahead path, the first-use demo and the
// free hint's ring. Flat colours and crisp edges only (no blur, no glow), and all of them sit
// on their own layer: none reads or changes the build.
const INK = 0x402319, MARIGOLD = 0xffbb36, CREAM = 0xfff3cf, PATH = 0x0b5f59
const rad = Math.PI / 12

export class Teach {
  readonly layer = new Container()
  private line = new Graphics()
  private marks = new Graphics()
  private ghost?: Sprite
  private demo?: { d: Demo, part: Pick<Part, 'kind' | 'rot' | 'flip'> & Point, angle: number, t: number, still: boolean, steady: boolean }
  private ring?: { at: Point, radius: number, t: number, still: boolean }
  constructor() {
    this.layer.addChild(this.line, this.marks)
    this.layer.eventMode = 'none'
  }
  /** The dotted look ahead. An empty list clears it. Each dot's alpha fades the line's end out. */
  path(dots: Dot[]) {
    const g = this.line.clear()
    for (let i = 0; i < dots.length; i++) {
      // A little bolder towards the end, so the direction reads at a glance, then faded by the dot.
      const f = dots.length > 1 ? i / (dots.length - 1) : 1, a = dots[i].alpha
      g.circle(dots[i].x, dots[i].y, 2.6 + f * 1.2).fill({ color: PATH, alpha: (.5 + f * .35) * a }).stroke({ color: CREAM, width: 1.4, alpha: (.55 + f * .3) * a })
    }
  }
  showPath(on: boolean) { this.line.visible = on }
  get active() { return !!this.demo || !!this.ring }
  get ringing() { return !!this.ring }
  /**
   * A one-second faint copy of a part's action where it sits. `angle` turns a joint's demo along it.
   * `still` marks stay put; `steady` (reduced motion) also skips the fade.
   */
  play(d: Demo, part: Pick<Part, 'kind' | 'rot' | 'flip'> & Point, still: boolean, angle = 0, world?: WorldName, steady = still) {
    this.stop()
    this.demo = { d, part, angle, t: 0, still, steady }
    if (demoPose(d, part, .5, still, steady).ghost) {
      const a = PARTS[part.kind]
      this.ghost = new Sprite(Texture.from(partArt(part.kind, 0, false, world)))
      this.ghost.anchor.set(.5); this.ghost.width = a.w + 20; this.ghost.height = a.h + 20
      if (part.flip) this.ghost.scale.x *= -1
      this.layer.addChildAt(this.ghost, 0)
    }
    this.draw()
  }
  /** The free hint's ring on the board spot that matters most. */
  point(at: Point, radius: number, still: boolean) {
    this.ring = { at, radius, t: 0, still }
    this.draw()
  }
  /** Any input ends the demo and the ring at once. */
  stop() {
    this.ghost?.destroy(); this.ghost = undefined
    this.demo = undefined; this.ring = undefined
    this.marks.clear()
  }
  /** Moves the marks on. True while something needs a redraw. */
  paint(ms: number) {
    if (!this.active) return false
    if (this.demo) {
      this.demo.t += Math.max(0, ms) / DEMO.ms
      if (this.demo.t >= 1) { this.ghost?.destroy(); this.ghost = undefined; this.demo = undefined }
    }
    if (this.ring) {
      this.ring.t += Math.max(0, ms) / HINT_FOCUS.ms
      if (this.ring.t >= 1) this.ring = undefined
    }
    this.draw()
    return true
  }
  private arrow(g: Graphics, o: Point, a: Arrow, turn: number) {
    const c = Math.cos(turn), s = Math.sin(turn)
    const at = (x: number, y: number) => ({ x: o.x + x * c - y * s, y: o.y + x * s + y * c })
    const from = at(a.x, a.y), to = at(a.x + a.dx, a.y + a.dy)
    const len = Math.hypot(to.x - from.x, to.y - from.y) || 1
    const ux = (to.x - from.x) / len, uy = (to.y - from.y) / len
    const head = [to.x + ux * 9, to.y + uy * 9, to.x - uy * 8, to.y + ux * 8, to.x + uy * 8, to.y - ux * 8]
    for (const [width, color] of [[8, INK], [4, MARIGOLD]] as const) {
      g.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width, color, alpha: a.alpha, cap: 'round' })
    }
    g.poly(head).fill({ color: MARIGOLD, alpha: a.alpha }).stroke({ color: INK, width: 2.5, alpha: a.alpha, join: 'round' })
  }
  private draw() {
    const g = this.marks.clear()
    if (this.demo) {
      const { d, part, t, still, steady, angle } = this.demo
      const pose = demoPose(d, part, t, still, steady)
      if (this.ghost) {
        this.ghost.visible = !!pose.ghost
        if (pose.ghost) {
          this.ghost.position.set(part.x + pose.ghost.dx, part.y + pose.ghost.dy)
          this.ghost.rotation = part.rot * rad + pose.ghost.angle
          this.ghost.alpha = pose.ghost.alpha
        }
      }
      for (const p of pose.puffs ?? []) if (p.r > 0) {
        g.circle(part.x + p.x, part.y + p.y, p.r).fill({ color: CREAM, alpha: p.alpha }).stroke({ color: INK, width: 2, alpha: p.alpha })
      }
      for (const a of pose.arrows) this.arrow(g, part, a, angle)
      if (pose.arc) {
        const { r, from, sweep, alpha } = pose.arc
        const end = from + sweep
        for (const [width, color] of [[8, INK], [4, MARIGOLD]] as const) {
          g.arc(part.x, part.y, r, Math.min(from, end), Math.max(from, end)).stroke({ width, color, alpha, cap: 'round' })
        }
        const tip = { x: part.x + Math.cos(end) * r, y: part.y + Math.sin(end) * r }
        const dir = Math.sign(sweep) || 1, tx = -Math.sin(end) * dir, ty = Math.cos(end) * dir
        this.arrow(g, tip, { x: -tx * 2, y: -ty * 2, dx: tx * 2, dy: ty * 2, alpha }, 0)
      }
    }
    if (this.ring) {
      const { at, radius, t, still } = this.ring
      // Three calm pulses, then a quick fade.
      const alpha = still ? 1 : Math.min(1, (1 - t) * 6)
      const r = radius * (still ? 1 : 1 + .1 * Math.sin(t * Math.PI * 6))
      for (const [width, color] of [[10, INK], [5, MARIGOLD]] as const) g.circle(at.x, at.y, r).stroke({ width, color, alpha })
    }
  }
}
