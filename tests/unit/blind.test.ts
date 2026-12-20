import { existsSync, readFileSync } from 'node:fs'
import { beforeAll, expect, test } from 'vitest'
import { levels, dailies } from '../../src/levels'
import { legal } from '../../src/links'
import { anchor, FLOOR, PARTS, SIN, WIDTH } from '../../src/parts'
import { score } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Level, Part } from '../../src/types'

// First builds written by testers who never saw the solutions or hints beyond the first one.
const file = 'docs/round-two/blind.json'
const blind: Record<string, Build> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
beforeAll(initPhysics)
function wins(level: Level, b: Build) {
  const run = createRun(level, b)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < level.limit) f = run.step()
    return f.status === 'success'
  } finally { run.free() }
}
// A build a real player could make in the editor: known ids, on the board, and every
// nail or hinge joining two dots that touch.
function buildable(level: Level, b: Build) {
  const pieces = new Map<string, Part>([...level.fixtures, ...b.parts].map(p => [p.id, p]))
  if (pieces.size !== level.fixtures.length + b.parts.length) return 'duplicate id'
  for (const p of b.parts) {
    if (!(p.kind in PARTS)) return `${p.id} unknown kind`
    const { w, h } = PARTS[p.kind], c = Math.abs(SIN[(p.rot + 6) % 24]), s = Math.abs(SIN[p.rot])
    if (Math.min(p.x, WIDTH - p.x) < (c * w + s * h) / 2 || Math.min(p.y, FLOOR - p.y) < (s * w + c * h) / 2) return `${p.id} off the board`
  }
  for (const j of b.joints) {
    const a = pieces.get(j.a), z = pieces.get(j.b)
    if (!a || !z || a === z) return `joint ${j.a}-${j.b} names a missing piece`
    if (j.kind === 'nail' || j.kind === 'hinge') {
      const p = anchor(a, j.ai), q = anchor(z, j.bi)
      if (Math.hypot(p.x - q.x, p.y - q.y) > 1) return `${j.kind} ${j.a}-${j.b} joins dots that don't touch`
    }
  }
  return ''
}
const pools: [string, Level[]][] = [
  ...(['Gali', 'Chhat', 'Rasoi'] as const).map(w => [w, levels.filter(l => l.world === w && Number(l.id.slice(w.length)) >= 3)] as [string, Level[]]),
  ['Daily', dailies],
]
test.each(pools)('%s: every puzzle has a buildable blind first build, and at most a quarter give three stars at once', (_, pool) => {
  let easy = 0
  for (const level of pool) {
    const b = blind[level.id]
    expect(b, `${level.id} has no blind first build`).toBeTruthy()
    expect(legal(level, b), `${level.id} blind build is over budget or out of stock`).toBe(true)
    expect(buildable(level, b), `${level.id} blind build`).toBe('')
    if (wins(level, b) && score(level, b).stars === 3) easy++
  }
  expect(easy, 'three stars on the first blind try').toBeLessThanOrEqual(Math.floor(pool.length / 4))
})
