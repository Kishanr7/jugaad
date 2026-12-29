import { beforeAll, expect, test } from 'vitest'
import { boardAt } from '../../src/levels/replaced'
import { anchor, cost } from '../../src/parts'
import { createRun, initPhysics } from '../../src/sim'
import type { Build } from '../../src/types'

beforeAll(initPhysics)

// Round fourteen replaced Rasoi 7 with a seesaw and a bucket on the sill; this pins the archived
// band-launcher board (rasoi7-v6) that old links and saves still open.
test.each([5, 6, 7])('Rasoi 7 needs the ladoo free of the ₹41 launcher at roller rotation %i', rot => {
  const level = boardAt('rasoi7', 6)!
  const { cheap } = level.solutions
  const [pivot, arm, roller] = cheap.parts
  const tip = anchor(pivot, 1)
  const end = anchor({ ...roller, rot, x: 0, y: 0 }, 2)
  const parts = [pivot, arm, { ...roller, rot, x: tip.x - end.x, y: tip.y - end.y }]
  const dots = [0, 1, 2, 3, 4] as const
  // Keeping the automatic nail and stretching hook.2 to roller.3 used to win on step 223.
  for (const ai of dots) for (const bi of dots) {
    const build: Build = {
      parts,
      joints: [
        ...cheap.joints.slice(0, 3),
        { kind: 'nail', a: arm.id, ai: 3, b: 'cargo', bi: 4 },
        { kind: 'band', a: 'hook', ai, b: roller.id, bi },
      ],
    }
    expect(cost(build)).toBe(41)
    const run = createRun(level, build)
    try {
      let frame = run.frame()
      while (frame.status === 'running') frame = run.step()
      expect(frame.status, `hook.${ai} to roller.${bi}`).toBe('failure')
    } finally { run.free() }
  }
})
