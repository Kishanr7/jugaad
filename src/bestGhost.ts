import { Container, Graphics } from 'pixi.js'
import { partArt } from './art'
import { anchor, PARTS } from './parts'
import type { Build, Level } from './types'
import { bake, cream, sticker } from './fx/paper'

// Round thirteen: the best machine as a flat paper ghost, so a solved puzzle shows what to beat.
// Plain ivory silhouettes with a brown rim and dotted joins. Unlike the sketch's teal stripes it
// is the player's own work, so it neither caps stars nor reads as a hint.
const rim = '#7a4a2a'
export function makeBestGhost(l: Level, b: Build) {
  const layer = new Container()
  for (const p of b.parts) {
    const art = partArt(p.kind, 0, false, l.world), w = PARTS[p.kind].w + 20, h = PARTS[p.kind].h + 20
    // A cream cut-out of the part, laid on a slightly larger brown one for the rim.
    const flat = document.createElement('canvas')
    flat.width = Math.ceil(w); flat.height = Math.ceil(h)
    const f = flat.getContext('2d')!
    f.drawImage(art, 0, 0, w, h)
    f.globalCompositeOperation = 'source-in'
    f.fillStyle = cream; f.fillRect(0, 0, w, h)
    const texture = bake(w, h, c => {
      for (let i = 0; i < 8; i++) c.drawImage(art, 3 * Math.cos(i * Math.PI / 4), 3 * Math.sin(i * Math.PI / 4), w, h)
      c.globalCompositeOperation = 'source-in'
      c.fillStyle = rim; c.fillRect(0, 0, w, h)
      c.globalCompositeOperation = 'source-over'
      c.drawImage(flat, 0, 0, w, h)
    })
    const s = sticker(layer, texture, w, h, p.x, p.y)
    if (p.flip) s.scale.x *= -1
    s.rotation = p.rot * Math.PI / 12
  }
  const parts = new Map([...l.fixtures, ...b.parts].map(p => [p.id, p]))
  const links = layer.addChild(new Graphics())
  for (const j of b.joints) {
    const pa = parts.get(j.a), pz = parts.get(j.b)
    if (!pa || !pz) continue
    const a = anchor(pa, j.ai), z = anchor(pz, j.bi)
    const dx = z.x - a.x, dy = z.y - a.y, len = Math.hypot(dx, dy)
    for (let d = 8; d < len - 8; d += 16) links.circle(a.x + dx * d / len, a.y + dy * d / len, 2.5)
    links.circle(a.x, a.y, 6)
    if (len > 10) links.circle(z.x, z.y, 6)
    links.fill({ color: rim, alpha: .8 })
  }
  // On a slot board the spot's own dashed outline and label sit on the same place, so the ghost
  // stays fainter there and the label reads first.
  layer.alpha = l.slots?.length ? .26 : .38
  return layer
}
