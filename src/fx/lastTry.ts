import { Container, Graphics, Sprite } from 'pixi.js'
import { HEIGHT, PARTS, WIDTH } from '../parts'
import type { Track } from '../review'
import type { Part, Pose, WorldName } from '../types'
import { chalkRing, copyOf, noteScale, slate } from './miss'

// The cargo of the last try runs again beside the new one, so the player sees what the tweak changed.
// Runs repeat exactly, so the two move as one until the tweak matters. Then the faint one peels away.
// It only draws: the run, the build and the save never see it.

// The two count as apart from here, in stage pixels.
const APART = 4
// Steps the name stays by it once it can be made out, and steps a fade takes.
const NAMED = 90, FADE = 18
const onBoard = (at: number, size: number, board: number) => Math.max(size / 2 + 6, Math.min(board - size / 2 - 6, at))

export class LastTry {
  readonly layer = new Container()
  /** Its name goes over the live pieces, which could cover it for as long as it showed. */
  readonly label = new Sprite()
  private readonly ring = new Graphics()
  private ghost?: Sprite
  private size = 40
  private reach = 40
  private track?: Track
  // The first step the two were clearly apart.
  private clear = Infinity
  constructor() {
    this.layer.eventMode = this.label.eventMode = 'none'
    this.label.anchor.set(.5)
    this.layer.addChild(this.ring)
  }
  get racing() { return !!this.track }
  /** What the board shows of the last try now, if anything. */
  get drawn() {
    const { layer, ghost, label } = this
    return (layer.visible || label.visible) && ghost ? { x: ghost.x, y: ghost.y, alpha: layer.alpha, named: label.alpha } : undefined
  }
  mount(cargo: Pick<Part, 'kind' | 'flip'> | undefined, world: WorldName) {
    this.show()
    this.ghost?.destroy(); this.ghost = undefined
    if (!cargo) return
    this.ghost = this.layer.addChildAt(copyOf(cargo.kind, world, cargo.flip), 0)
    this.ghost.alpha = .6
    chalkRing(this.ring.clear(), cargo.kind)
    const { w, h } = PARTS[cargo.kind]
    this.size = Math.min(w, h); this.reach = Math.hypot(w, h) / 2 + 12
  }
  /** Race this track from the next step on. Undefined ends the race. */
  show(track?: Track) {
    this.track = track; this.clear = Infinity
    this.layer.visible = this.label.visible = false
  }
  /** Put it where the last try was at this step of the new run. It shows only while the two are apart. */
  sync(step: number, live: Pose | undefined, factor: number) {
    this.layer.visible = this.label.visible = this.place(step, live, factor)
  }
  private place(step: number, live: Pose | undefined, factor: number) {
    const { track, ghost, ring, label } = this
    if (!track || !ghost || !live) return false
    // A try that ended stays where it ended. One that was cut short fades out there.
    const left = track.ended ? FADE : track.poses.length - step
    const p = left > 0 ? track.poses[Math.min(step, track.poses.length - 1)] : undefined
    if (!p) return false
    const dx = p.x - live.x, dy = p.y - live.y
    // Position only: a marble that merely rolled further is still in the same place.
    const gap = Math.hypot(dx, dy)
    if (gap < APART) return false
    if (gap > this.size / 2) this.clear = Math.min(this.clear, step)
    this.layer.alpha = Math.min(1, gap / this.size, left / FADE)
    ghost.position.copyFrom(p); ring.position.copyFrom(p)
    ghost.rotation = ring.rotation = p.angle
    const since = step - this.clear, note = slate('last try'), k = noteScale(factor), w = note.w * k, h = note.h * k
    label.alpha = Math.max(0, Math.min(1, since / FADE, (NAMED - since) / FADE, left / FADE, gap / this.size * 2))
    label.texture = note.texture; label.width = w; label.height = h
    // The name stays outside the ring, on the far side from the live cargo, and slides round as they move.
    const far = this.reach + (Math.abs(dx) * w + Math.abs(dy) * h) / 2 / gap
    label.position.set(onBoard(p.x + dx / gap * far, w, WIDTH), onBoard(p.y + dy / gap * far, h, HEIGHT))
    return true
  }
}
