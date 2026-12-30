import { Container, Graphics, Sprite, Texture } from 'pixi.js'
import { partArt } from '../art'
import { PARTS } from '../parts'
import type { Kind, Part, Pose, WorldName } from '../types'
import { notePosition } from './goalBadge'
import { bake } from './paper'

// Round eleven: after a miss, a faint ghost of the cargo on the frame the board froze on and a
// short chalk note saying why. Flat and calm: a see-through copy, a dashed chalk ring and a slate label.
// No blur, no glow. It only draws: the run, the build and the save never see it.
export interface MissShow { kind: Kind, pose: Pose, flip?: boolean, world: WorldName, note: string, avoid?: Part[] }

const CHALK = 0xfff3cf, SLATE = '#133639', IVORY = '#fff2d3'
const FONT = '600 17px "Segoe UI Variable","Segoe UI",system-ui,sans-serif'
// Baked labels by text, least recently used first. Notes carry numbers ("2 cm short"), so a long
// session could bake many: past NOTE_CACHE the oldest label's texture is destroyed. The note on
// the board is always the newest entry, so it is never the one evicted.
export const NOTE_CACHE = 32
const notes = new Map<string, { texture: Texture, w: number, h: number }>()
/** How many labels are baked now. */
export const notesBaked = () => notes.size

export function slate(text: string) {
  const cached = notes.get(text)
  if (cached) {
    notes.delete(text); notes.set(text, cached)
    return cached
  }
  const probe = document.createElement('canvas').getContext('2d')!
  probe.font = FONT
  const w = Math.ceil(probe.measureText(text).width) + 26, h = 32
  const texture = bake(w, h, c => {
    const edge = new Path2D(`M6 1H${w - 6}Q${w - 1} 1 ${w - 1} 6V${h - 6}Q${w - 1} ${h - 1} ${w - 6} ${h - 1}H6Q1 ${h - 1} 1 ${h - 6}V6Q1 1 6 1Z`)
    c.fillStyle = SLATE; c.fill(edge)
    c.strokeStyle = IVORY; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.stroke(edge); c.setLineDash([])
    c.font = FONT; c.fillStyle = IVORY; c.textBaseline = 'middle'; c.textAlign = 'center'
    c.fillText(text, w / 2, h / 2 + 1)
  })
  const made = { texture, w, h }
  notes.set(text, made)
  for (const [old, entry] of notes) {
    if (notes.size <= NOTE_CACHE) break
    notes.delete(old)
    entry.texture.destroy(true)
  }
  return made
}

/** A see-through copy of a piece. */
export function copyOf(kind: Kind, world: WorldName, flip?: boolean) {
  const s = new Sprite(Texture.from(partArt(kind, 0, false, world)))
  s.anchor.set(.5); s.width = PARTS[kind].w + 20; s.height = PARTS[kind].h + 20
  if (flip) s.scale.x *= -1
  return s
}
/** A dashed chalk ring round a piece. */
export function chalkRing(g: Graphics, kind: Kind, { x, y } = { x: 0, y: 0 }) {
  const r = Math.hypot(PARTS[kind].w, PARTS[kind].h) / 2 + 6
  for (let i = 0; i < 18; i++) {
    const from = i / 18 * Math.PI * 2, to = from + Math.PI / 18
    g.moveTo(x + Math.cos(from) * r, y + Math.sin(from) * r)
      .arc(x, y, r, from, to).stroke({ color: CHALK, width: 2.5, cap: 'round' })
  }
}
/** How much bigger a note is drawn, to stay readable on a small board. */
export const noteScale = (factor: number) => Math.max(1, Math.min(2.4, .8 / Math.max(.05, factor)))

export class MissMark {
  readonly layer = new Container()
  private ghost?: Sprite
  private label?: Sprite
  private ring = new Graphics()
  private shown?: MissShow
  private fade = 1
  private factor = 1
  constructor() {
    this.layer.addChild(this.ring)
    this.layer.eventMode = 'none'
  }
  /** What the note says now, or '' when there is none. */
  get note() { return this.shown?.note ?? '' }
  show(m: MissShow | undefined, still: boolean) {
    this.ghost?.destroy(); this.label?.destroy()
    this.ghost = this.label = undefined
    this.ring.clear()
    this.shown = m
    if (!m) return
    this.ghost = copyOf(m.kind, m.world, m.flip)
    this.ghost.position.set(m.pose.x, m.pose.y); this.ghost.rotation = m.pose.angle
    this.ghost.alpha = .42
    chalkRing(this.ring, m.kind, m.pose)
    const note = slate(m.note)
    this.label = new Sprite(note.texture)
    this.label.anchor.set(.5); this.label.width = note.w; this.label.height = note.h
    this.layer.addChildAt(this.ghost, 0)
    this.layer.addChild(this.label)
    this.fade = still ? 1 : 0
    this.place()
  }
  /** Keep the note readable on a small or zoomed board. */
  fit(factor: number) {
    if (Math.abs(factor - this.factor) < .01) return false
    this.factor = factor
    this.place()
    return !!this.shown
  }
  private place() {
    const m = this.shown, label = this.label
    if (!m || !label) return
    const note = slate(m.note), k = noteScale(this.factor)
    label.width = note.w * k; label.height = note.h * k
    const a = PARTS[m.kind], r = Math.hypot(a.w, a.h) / 2 + 12
    const hw = label.width / 2, hh = label.height / 2
    const at = notePosition(m.pose, r, hw, hh, m.avoid)
    label.position.set(at.x, at.y)
    this.layer.alpha = this.fade
  }
  /** Fade the mark in. True while it needs a redraw. */
  paint(ms: number, still: boolean) {
    if (!this.shown || this.fade >= 1) return false
    this.fade = still ? 1 : Math.min(1, this.fade + Math.max(0, ms) / 220)
    this.layer.alpha = this.fade
    return true
  }
}
