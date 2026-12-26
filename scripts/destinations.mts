// Renders every goal destination to PNGs under docs/round-nine/, without a browser.
// No canvas package ships in node_modules, so this uses the small Canvas2D stand-in in
// scripts/raster.mts. Usage: npx tsx scripts/destinations.mts
//   docs/round-nine/places/<place>.png  each drawing on a sample spot
//   docs/round-nine/<world>.png         every board as a plain sketch: platforms, pieces,
//                                       the destination, the spot and where the cheap
//                                       build's cargo is when it wins (dashed outline)
import { mkdirSync, writeFileSync } from 'node:fs'
import { Path2DShim, Raster } from './raster.mts'
;(globalThis as any).Path2D = Path2DShim
const { PLACES, drawPlace, drawSpot, placeBounds, spotFor } = await import('../src/art/places.ts')
const { levels, dailies } = await import('../src/levels/index.ts')
const { PARTS, SIN } = await import('../src/parts.ts')
const { createRun, initPhysics } = await import('../src/sim/index.ts')
import type { Level, Part, Platform } from '../src/types.ts'

const out = 'docs/round-nine'
mkdirSync(out + '/places', { recursive: true })

// 1. Each drawing on a sample spot.
const samples: Record<string, { w: number, h: number, ground?: number, side?: 'left' | 'right' | 'top' | 'bottom' }> = {
  thali: { w: 140, h: 90 }, stall: { w: 150, h: 120 }, hand: { w: 90, h: 70 }, doorway: { w: 84, h: 45, ground: 100 },
  bell: { w: 58, h: 50 }, window: { w: 120, h: 80 }, tempo: { w: 140, h: 110 }, switch: { w: 52, h: 60 },
  stumps: { w: 170, h: 80 }, hoop: { w: 96, h: 80 }, cat: { w: 200, h: 90, ground: 140 }, bed: { w: 176, h: 58, ground: 80 }
}
for (const place of PLACES) {
  const g = samples[place], spot = spotFor({ x: 0, y: 200, w: g.w, h: g.h, ground: g.ground !== undefined ? 200 + g.ground : undefined, side: g.side }, 148)
  const b = placeBounds(place, spot), pad = 16
  const l = Math.min(b.l, -spot.hw) - pad, t = Math.min(b.t, -spot.hh) - pad
  const r = Math.max(b.r, spot.hw) + pad, bot = Math.max(b.b, spot.hh, spot.ground) + pad
  const scale = 2, c = new Raster(Math.ceil((r - l) * scale), Math.ceil((bot - t) * scale), '#fbeed0')
  c.scale(scale, scale); c.translate(-l, -t)
  c.fillStyle = '#d9b98a'; c.fillRect(l, spot.ground, r - l, bot - spot.ground)
  drawPlace(c as unknown as CanvasRenderingContext2D, place, spot)
  c.save(); c.translate(-spot.hw, -spot.hh); drawSpot(c as unknown as CanvasRenderingContext2D, g.w, g.h); c.restore()
  writeFileSync(`${out}/places/${place}.png`, c.png())
  console.log('place', place)
}

// 2. Board sketches.
await initPhysics()
function corners(p: { x: number, y: number, rot?: number }, w: number, h: number) {
  const r = p.rot ?? 0, c = SIN[(r + 6) % 24], s = SIN[r]
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [p.x + (x * w * c - y * h * s) / 2, p.y + (x * w * s + y * h * c) / 2])
}
function poly(c: Raster, pts: number[][], fill: string, stroke = '#402319', width = 2) {
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath()
  if (fill) { c.fillStyle = fill; c.fill() }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke() }
}
function finalPose(l: Level) {
  const run = createRun(l, l.solutions.cheap)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < l.limit) f = run.step()
    return f.poses[l.goal!.target]
  } finally { run.free() }
}
function board(c: Raster, l: Level) {
  c.fillStyle = '#fbeed0'; c.fillRect(0, 0, 1200, 600)
  c.fillStyle = '#d9b98a'; c.fillRect(0, 550, 1200, 50)
  const g = l.goal!, cargo = l.fixtures.find(f => f.id === g.target)!
  if (g.place) {
    const spot = spotFor(g, PARTS[cargo.kind].h)
    c.save(); c.translate(g.x, g.y); drawPlace(c as unknown as CanvasRenderingContext2D, g.place, spot); c.restore()
  }
  for (const p of l.platforms as Platform[]) poly(c, corners(p, p.w, p.h), '#a8724a')
  c.save(); c.translate(g.x - g.w / 2, g.y - g.h / 2); drawSpot(c as unknown as CanvasRenderingContext2D, g.w, g.h); c.restore()
  for (const f of l.fixtures as (Part & { fixed?: boolean })[]) {
    const { w, h } = PARTS[f.kind]
    poly(c, corners(f, w, h), f.id === g.target ? '#ffb347' : f.fixed ? '#9b9b9b' : '#e9e2d0')
  }
  const end = finalPose(l), { w, h } = PARTS[cargo.kind]
  c.save(); c.translate(end.x, end.y); c.rotate(end.angle); c.setLineDash([6, 5])
  poly(c, corners({ x: 0, y: 0 }, w, h), '', '#c0392b', 3)
  c.restore()
}
const sheets: [string, Level[]][] = [
  ...(['Shuru', 'Gali', 'Chhat', 'Rasoi'] as const).map(w => [w.toLowerCase(), levels.filter(l => l.world === w)] as [string, Level[]]),
  ['daily', dailies]
]
for (const [name, pool] of sheets) {
  const cols = 2, rows = Math.ceil(pool.length / cols), k = .5
  const c = new Raster(1200 * k * cols + 10 * (cols - 1), 600 * k * rows + 10 * (rows - 1), '#402319')
  pool.forEach((l, i) => {
    const x = (i % cols) * (600 + 10), y = Math.floor(i / cols) * (300 + 10)
    c.clip = [x, y, x + 600, y + 300]
    c.save(); c.translate(x, y); c.scale(k, k)
    board(c, l); c.restore()
  })
  writeFileSync(`${out}/${name}.png`, c.png())
  console.log('sheet', name)
}
