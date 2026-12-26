import { beforeAll, describe, expect, test } from 'vitest'
import { levels, dailies } from '../../src/levels'
import { JOINTS } from '../../src/parts'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, JointKind, Level } from '../../src/types'

// The cheap build sets the three-star price, so every join in it has to earn its rupees:
// leave one out, or swap it for any cheaper kind, and the machine must stop working.
// It also has to keep working when the whole build is placed a few pixels off.
// Gali 1 and 2 are walkthroughs that ask for every join in their builds, so they are left out.
const TUTORIALS = new Set(['gali1', 'gali2'])

// Known gaps. Each needs a different machine or new level geometry, not a smaller fix.
// The list must match exactly, so fixing one of these fails the test until it is removed.
const KNOWN: Record<string, string[]> = {
}

const kinds = Object.keys(JOINTS) as JointKind[]
// Round twelve: Shuru's first steps (tutorial) join themselves in fixed slots, so a missing or
// cheaper join and a shifted pose are not the player's to choose. They are left out too.
const puzzles = [...levels, ...dailies].filter(l => !TUTORIALS.has(l.id) && !l.tutorial)
beforeAll(initPhysics)

function wins(level: Level, build: Build) {
  const run = createRun(level, build)
  try {
    let frame = run.frame()
    while (frame.status === 'running' && frame.step < level.limit) frame = run.step()
    return frame.status === 'success'
  } finally {
    run.free()
  }
}

function slack(level: Level) {
  const cheap = level.solutions.cheap, found: string[] = []
  for (const [dx, dy] of [[5, 5], [5, -5], [-5, 5], [-5, -5]]) {
    const parts = cheap.parts.map(p => ({ ...p, x: p.x + dx, y: p.y + dy }))
    if (!wins(level, { ...cheap, parts })) found.push(`shifted ${dx},${dy}`)
  }
  cheap.joints.forEach((j, i) => {
    const name = `${j.a}-${j.b}`
    if (wins(level, { ...cheap, joints: cheap.joints.filter((_, k) => k !== i) })) found.push(`no ${j.kind} ${name}`)
    for (const kind of kinds) if (JOINTS[kind] < JOINTS[j.kind]) {
      const joints = cheap.joints.map((x, k) => k === i ? { ...x, kind } : x)
      if (wins(level, { ...cheap, joints })) found.push(`${j.kind} as ${kind} ${name}`)
    }
  })
  return found
}

test('the known gaps name real puzzles', () => {
  for (const id of Object.keys(KNOWN)) expect(puzzles.some(l => l.id === id), id).toBe(true)
})

describe.each(puzzles)('$id cheap build', level => {
  test('wins, needs every join at its kind, and survives five-pixel shifts', () => {
    expect(wins(level, level.solutions.cheap)).toBe(true)
    expect(slack(level)).toEqual(KNOWN[level.id] ?? [])
  })
})
