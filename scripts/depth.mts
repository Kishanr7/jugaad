// Depth check: fails any puzzle that can be won with one part (plus at most one
// nail or hinge to a fixture), or with a single rope or band and no part.
// It brute-forces those builds in the game's own simulation. It is a floor,
// not a proof that a level is good.
// Usage: npm run test:depth            (campaign and daily pool)
//        npm run test:depth -- gali4   (only the named ids)
import { levels, dailies } from '../src/levels/index.ts'
import { anchor, cost, FLOOR, PARTS, SIN, WIDTH } from '../src/parts.ts'
import { createRun, initPhysics } from '../src/sim/index.ts'
import type { Anchor, Build, JointKind, Kind, Level, Part } from '../src/types.ts'
import { place } from '../src/slots.ts'

// Puzzles that are allowed to be solved with one part. Gali 1 and 2 are tutorials.
// Round fourteen: Gali 7's intended answer is one plank nailed to the wall peg as a shelf.
export const EXEMPT = new Set(['gali1', 'gali2', 'gali7'])

const ANCH: Anchor[] = [0, 1, 2, 3, 4]
const LONG = new Set<Kind>(['plank', 'bamboo', 'roller', 'charpai', 'blade', 'mattress', 'umbrella'])
let runs = 0
function wins(level: Level, b: Build) {
  if (cost(b) > level.budget) return false
  runs++
  const run = createRun(level, b)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < level.limit) f = run.step()
    return f.status === 'success'
  } catch { return false } finally { run.free() }
}
function box(p: { kind: Kind; x: number; y: number; rot: number }) {
  const { w, h } = PARTS[p.kind]
  const c = Math.abs(SIN[(p.rot + 6) % 24]), s = Math.abs(SIN[p.rot])
  const hw = (c * w + s * h) / 2, hh = (s * w + c * h) / 2
  return { l: p.x - hw, r: p.x + hw, t: p.y - hh, b: p.y + hh, hw, hh }
}
const inBounds = (p: Part) => { const { hw, hh } = box(p); return Math.min(p.x, WIDTH - p.x) >= hw && Math.min(p.y, FLOOR - p.y) >= hh }
function clear(level: Level, p: Part) {
  const a = box(p)
  const others = [...level.platforms.map(q => ({ l: q.x - q.w / 2, r: q.x + q.w / 2, t: q.y - q.h / 2, b: q.y + q.h / 2 })),
    ...level.fixtures.map(f => box(f))]
  return others.every(o => a.r <= o.l + 2 || a.l >= o.r - 2 || a.b <= o.t + 2 || a.t >= o.b - 2)
}
const rots = (k: Kind) => LONG.has(k) ? [0, 2, 4, 20, 22] : [0]

export function shortcut(level: Level): string | null {
  // Round twelve: a slot board is built only by filling slots, so its floor is one filled slot.
  if (level.slots?.length) {
    for (const slot of level.slots) for (const kind of slot.kinds) {
      const b = place(level, { parts: [], joints: [] }, slot.id, kind)
      if (typeof b !== 'string' && wins(level, b)) return `one ${kind} in slot ${slot.id}`
    }
    return null
  }
  const fx = level.fixtures.filter(f => f.kind !== 'goat')
  // A) one rope or band between two fixtures, no parts
  for (let i = 0; i < fx.length; i++) for (let j = i + 1; j < fx.length; j++)
    for (const ai of ANCH) for (const bi of ANCH) for (const kind of ['rope', 'band'] as JointKind[]) {
      if (wins(level, { parts: [], joints: [{ a: fx[i].id, ai, b: fx[j].id, bi, kind }] }))
        return `no part, one ${kind} ${fx[i].id}.${ai} to ${fx[j].id}.${bi}`
    }
  const kinds = (Object.keys(level.stock) as Kind[]).filter(k => (level.stock[k] ?? 0) > 0)
  // B) one free-standing part on a 30 x 25 px grid
  for (const kind of kinds) for (const rot of rots(kind))
    for (let y = 30; y <= 530; y += 25) for (let x = 30; x <= 1170; x += 30) {
      const p: Part = { id: 'p1', kind, x, y, rot }
      if (inBounds(p) && clear(level, p) && wins(level, { parts: [p], joints: [] })) return `one ${kind} at ${x},${y} rot ${rot}`
    }
  // C) one part pinned to a fixture dot with a nail or hinge
  for (const kind of kinds) if (kind !== 'goat') for (const rot of rots(kind)) for (const f of fx) for (const fa of ANCH) for (const pa of ANCH) {
    const target = anchor(f, fa), probe: Part = { id: 'p1', kind, x: 0, y: 0, rot }
    const off = anchor(probe, pa), p: Part = { ...probe, x: target.x - off.x, y: target.y - off.y }
    if (!inBounds(p)) continue
    for (const jk of ['nail', 'hinge'] as JointKind[])
      if (wins(level, { parts: [p], joints: [{ a: f.id, ai: fa, b: 'p1', bi: pa, kind: jk }] }))
        return `one ${kind} with a ${jk} ${f.id}.${fa} to p1.${pa} at ${p.x.toFixed(0)},${p.y.toFixed(0)} rot ${rot}`
  }
  return null
}

await initPhysics()
const only = process.argv.slice(2)
let failed = 0
for (const level of [...levels, ...dailies].filter(l => !only.length || only.includes(l.id))) {
  const t = Date.now(); runs = 0
  const s = shortcut(level)
  // Round twelve: Shuru's first-steps puzzles (tutorial: true) are meant to take one or two parts.
  const bad = s && !EXEMPT.has(level.id) && !level.tutorial
  if (bad) failed++
  console.log(`${level.id.padEnd(9)} ${s ? (bad ? 'TOO EASY: ' : 'exempt: ') + s : 'ok, no one-part win'}  (${runs} runs, ${((Date.now() - t) / 1000).toFixed(1)}s)`)
}
if (failed) { console.error(`${failed} puzzle(s) can be won with one part or one joint.`); process.exit(1) }
