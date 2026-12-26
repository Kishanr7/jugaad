import { anchor, PARTS } from './parts'
import { legal } from './links'
import type { Anchor, Build, Joint, Kind, Level, Part, Point, Slot } from './types'

// Round twelve: slot play. A level with `slots` is built only by filling fixed spots. Each slot
// holds one part at the slot's own pose, with id = slot id, and the slot's joints are made as soon
// as both of their ends exist. Everything here is plain data in and out: the editor commits what
// these functions return, so undo, saves, share links, the sim and the tests see an ordinary Build.

export const slotted = (l: Pick<Level, 'slots'>) => !!l.slots?.length
export const slotOf = (l: Pick<Level, 'slots'>, id: string) => l.slots?.find(s => s.id === id)
/** The part a slot holds when it is filled with `kind`. */
export function slotPart(s: Slot, kind: Kind): Part {
  const p: Part = { id: s.id, kind, x: s.x, y: s.y, rot: s.rot }
  if (s.flip) p.flip = true
  return p
}
const key = (j: Joint) => j.a < j.b || j.a === j.b && j.ai <= j.bi
  ? `${j.a}.${j.ai}-${j.b}.${j.bi}-${j.kind}` : `${j.b}.${j.bi}-${j.a}.${j.ai}-${j.kind}`
const ends = (j: Joint) => [j.a, j.b].sort().join('|') + `|${j.kind}`
/**
 * Every joint the level's slots ask for whose two ends exist: fixtures always, slots when filled.
 * A pair named from both sides is made once, in slot order.
 */
export function slotJoints(l: Pick<Level, 'slots' | 'fixtures'>, filled: ReadonlySet<string>): Joint[] {
  const fixtures = new Set(l.fixtures.map(f => f.id))
  const out: Joint[] = [], seen = new Set<string>()
  for (const s of l.slots ?? []) {
    if (!filled.has(s.id)) continue
    for (const sj of s.joints ?? []) {
      if (!fixtures.has(sj.to) && !filled.has(sj.to) || sj.to === s.id) continue
      const j: Joint = { a: s.id, ai: sj.dot as Anchor, b: sj.to, bi: sj.toDot as Anchor, kind: sj.kind }
      // A pair of parts takes one joint of a kind, whichever slot names it.
      const k = ends(j)
      if (seen.has(k)) continue
      seen.add(k); out.push(j)
    }
  }
  return out
}
const filledIds = (b: Build) => new Set(b.parts.map(p => p.id))
/** The build with its joints remade from its filled slots. Parts keep their order. */
export function rejoin(l: Pick<Level, 'slots' | 'fixtures'>, parts: Part[]): Build {
  return { parts, joints: slotJoints(l, new Set(parts.map(p => p.id))) }
}

export type Refusal = 'no slot' | 'wrong part' | 'Out of stock' | 'Over budget!'
/**
 * Fill `slotId` with `kind`. A slot already holding another part swaps it. Returns the new build,
 * or why not. The stock and budget rules are the editor's own (src/links.ts legal).
 */
export function place(l: Level, b: Build, slotId: string, kind: Kind): Build | Refusal {
  const s = slotOf(l, slotId)
  if (!s) return 'no slot'
  if (!s.kinds.includes(kind)) return 'wrong part'
  const parts = b.parts.filter(p => p.id !== s.id)
  if (parts.filter(p => p.kind === kind).length >= (l.stock[kind] ?? 0)) return 'Out of stock'
  // A filled slot keeps its place in the list, so undo and the drawing order stay steady.
  const at = b.parts.findIndex(p => p.id === s.id)
  const next = [...parts]
  next.splice(at < 0 ? next.length : at, 0, slotPart(s, kind))
  const built = rejoin(l, next)
  return legal(l, built) ? built : 'Over budget!'
}
/** Empty a slot: its part goes, and every joint that held it. */
export function empty(l: Pick<Level, 'slots' | 'fixtures'>, b: Build, slotId: string): Build {
  return rejoin(l, b.parts.filter(p => p.id !== slotId))
}
type Box = { l: number; r: number; t: number; b: number }
/**
 * Where a spot's label goes on the canvas: under the spot, or above it or beside it when that hides
 * less of the fixtures (Shuru 3's post sits under its beam and its tiffin above it).
 */
export function labelAt(at: Point, half: { w: number; h: number }, size: { w: number; h: number }, canvas: { w: number; h: number }, fixtures: Box[]): Point {
  const x = Math.max(2, Math.min(canvas.w - size.w - 2, at.x - size.w / 2)), above = at.y - half.h - 8 - size.h
  const under = { x, y: at.y + half.h + 8 }, over = { x, y: above }, beside = { x: at.x + half.w + 8, y: at.y - size.h / 2 }
  const covered = (p: Point) => fixtures.reduce((sum, f) =>
    sum + Math.max(0, Math.min(f.r, p.x + size.w) - Math.max(f.l, p.x)) * Math.max(0, Math.min(f.b, p.y + size.h) - Math.max(f.t, p.y)), 0)
  const spots = [under, over, beside].filter(p => p.y > 2 && p.y + size.h + 4 < canvas.h && p.x + size.w + 2 <= canvas.w)
  return spots.reduce((best, p) => covered(p) < covered(best) ? p : best, spots[0] ?? over)
}
/** Is this build one a player could make by filling slots? Exact parts, poses and joints. */
export function fits(l: Level, b: Build) {
  if (!slotted(l)) return true
  const ids = filledIds(b)
  if (ids.size !== b.parts.length) return false
  for (const p of b.parts) {
    const s = slotOf(l, p.id)
    if (!s || !s.kinds.includes(p.kind) || p.x !== s.x || p.y !== s.y || p.rot !== s.rot || !!p.flip !== !!s.flip) return false
  }
  const want = slotJoints(l, ids).map(key).sort(), have = b.joints.map(key).sort()
  return want.length === have.length && want.every((k, i) => k === have[i])
}
/** What the slots can still hold of a stored or shared build: parts that sit in a slot, joints remade. */
export function fitTo(l: Level, b: Build): Build {
  if (!slotted(l) || fits(l, b)) return b
  const kept: Part[] = []
  for (const p of b.parts) {
    const s = slotOf(l, p.id)
    if (s && s.kinds.includes(p.kind) && !kept.some(q => q.id === s.id)) kept.push(slotPart(s, p.kind))
  }
  const built = rejoin(l, kept)
  return legal(l, built) ? built : { parts: [], joints: [] }
}
/** Slots that would take `kind` now: empty ones first, then ones holding another kind, in level order. */
export function accepting(l: Level, b: Build, kind: Kind) {
  const held = new Map(b.parts.map(p => [p.id, p.kind]))
  const list = (l.slots ?? []).filter(s => s.kinds.includes(kind) && held.get(s.id) !== kind && typeof place(l, b, s.id, kind) !== 'string')
  return [...list.filter(s => !held.has(s.id)), ...list.filter(s => held.has(s.id))]
}
/** The kind a tap on an empty slot fills it with: the first of its kinds the tray can give. */
export function tapKind(l: Level, b: Build, slotId: string): Kind | undefined {
  const s = slotOf(l, slotId)
  if (!s || b.parts.some(p => p.id === s.id)) return
  return s.kinds.find(k => typeof place(l, b, s.id, k) !== 'string')
}
/** The kind a slot is drawn as while empty: the first kind the tray stocks, or its first kind. */
export const outlineKind = (l: Pick<Level, 'stock'>, s: Slot) => s.kinds.find(k => (l.stock[k] ?? 0) > 0) ?? s.kinds[0]
/**
 * How far a drop may land from a slot's centre and still snap, in stage px: half the part's long
 * side, at least 48, and at least 40 screen px however small the board is drawn (`factor` is the
 * stage's screen px per stage px), so a finger on a phone still reaches it.
 */
export const reach = (s: Slot, kind: Kind, factor = 1) =>
  Math.max(48, Math.max(PARTS[kind].w, PARTS[kind].h) / 2, 40 / Math.max(factor, .05))
/** The slot nearest to a stage point that is within snapping reach, from a list. */
export function nearest(list: Slot[], pt: Point, kind: Kind, factor = 1) {
  let best: Slot | undefined, score = Infinity
  for (const s of list) {
    const d = Math.hypot(s.x - pt.x, s.y - pt.y)
    if (d <= reach(s, kind, factor) && d < score) { score = d; best = s }
  }
  return best
}
/** The slot whose outline or part covers a stage point, padded by `pad` px. */
export function slotAt(l: Pick<Level, 'slots' | 'stock'>, b: Build, pt: Point, pad = 0) {
  const held = new Map(b.parts.map(p => [p.id, p.kind]))
  let best: Slot | undefined, score = Infinity
  for (const s of l.slots ?? []) {
    const { w, h } = PARTS[held.get(s.id) ?? outlineKind(l, s)]
    const a = s.rot * Math.PI / 12, dx = pt.x - s.x, dy = pt.y - s.y
    const u = Math.abs(dx * Math.cos(a) + dy * Math.sin(a)), v = Math.abs(dy * Math.cos(a) - dx * Math.sin(a))
    if (u > w / 2 + pad || v > h / 2 + pad) continue
    const d = Math.hypot(dx, dy)
    if (d < score) { score = d; best = s }
  }
  return best
}
/** Where a slot's joints sit on the board, for drawing their marks before the slot is filled. */
export function jointSpots(l: Pick<Level, 'slots' | 'fixtures' | 'stock'>, s: Slot, kind = outlineKind(l, s)) {
  const p = slotPart(s, kind)
  return (s.joints ?? []).map(j => ({ ...anchor(p, j.dot as Anchor), kind: j.kind }))
}
/**
 * A filled slot that holds `kind` and could give it up to `slotId`: with the tray out of that kind,
 * a tap on another spot moves the part there. Undefined when there is none.
 */
export function movable(l: Level, b: Build, slotId: string, kind: Kind) {
  const s = slotOf(l, slotId)
  if (!s || !s.kinds.includes(kind) || b.parts.some(p => p.id === slotId)) return
  if (place(l, b, slotId, kind) !== 'Out of stock') return
  return b.parts.find(p => p.kind === kind && p.id !== slotId && typeof place(l, empty(l, b, p.id), slotId, kind) !== 'string')?.id
}
/** The word a slot's join mark carries on the board, so a new player can read the dot. */
export const joinWord: Record<Joint['kind'], string> = { hinge: 'turns', rope: 'tied', nail: 'fixed', band: 'pulls' }
/** The slot's small label: its own hint, or what the part does. */
export function slotLabel(s: Slot, verb: (k: Kind) => string, stock: Level['stock']) {
  if (s.hint) return s.hint
  const kinds = s.kinds.filter(k => (stock[k] ?? 0) > 0)
  const list = kinds.length ? kinds : s.kinds
  return list.length === 1 ? verb(list[0]) : list.map(k => PARTS[k].name.toLowerCase()).join(' or ')
}
