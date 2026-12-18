import { createRun } from './index'
import type { Build, Level, Part, Pose } from '../types'

// Keep these mechanisms independent of puzzle edits. They exercise contact,
// constrained rotation, custom forces, and every type of joint.
const empty = { parts: [], joints: [] }
const workshop: Level = {
  id: 'workshop', title: '', task: '', world: 'Gali', budget: 999, stock: {}, silly: 'goat',
  goal: null, limit: 600, power: true, fixtures: [], platforms: [],
  solutions: { obvious: empty, cheap: empty },
}
function p(id: string, kind: Part['kind'], x: number, y: number, rot = 0): Part {
  return { id, kind, x, y, rot }
}
const trials: [Level, Build][] = [
  [
    { ...workshop, fixtures: [{ ...p('blower', 'fan', 90, 470), fixed: true }] },
    {
      parts: [
        p('deck', 'plank', 300, 507), p('left', 'wheel', 210, 507),
        p('right', 'wheel', 390, 507), p('load', 'crate', 300, 456),
      ],
      joints: [
        { a: 'deck', ai: 1, b: 'left', bi: 0, kind: 'hinge' },
        { a: 'deck', ai: 2, b: 'right', bi: 0, kind: 'hinge' },
        { a: 'deck', ai: 3, b: 'load', bi: 4, kind: 'nail' },
      ],
    },
  ],
  [
    { ...workshop, fixtures: [{ ...p('post', 'brick', 370, 520), fixed: true }] },
    {
      parts: [p('lift', 'balloon', 430, 180), p('lunch', 'tiffin', 390, 340)],
      joints: [
        { a: 'lift', ai: 4, b: 'lunch', bi: 3, kind: 'rope' },
        { a: 'post', ai: 3, b: 'lunch', bi: 4, kind: 'band' },
      ],
    },
  ],
  [
    workshop,
    {
      parts: [
        p('goat', 'goat', 80, 510), p('steam', 'cooker', 260, 518),
        p('ball', 'marble', 550, 70), p('mat', 'mattress', 500, 527),
        p('parasol', 'umbrella', 740, 180, 2),
      ],
      joints: [],
    },
  ],
]

// FNV-1a over the unrounded, little-endian IEEE 754 pose of every rigid
// body, starting with the static scenery body, then parts ordered by ID.
function hash(poses: Record<string, Pose>) {
  const bytes = new Uint8Array(24)
  const view = new DataView(bytes.buffer)
  let digest = 0xcbf29ce484222325n
  function add(x: number, y: number, angle: number) {
    view.setFloat64(0, x, true)
    view.setFloat64(8, y, true)
    view.setFloat64(16, angle, true)
    for (const byte of bytes) digest = BigInt.asUintN(64, (digest ^ BigInt(byte)) * 0x100000001b3n)
  }
  add(0, 0, 0)
  for (const id of Object.keys(poses).sort()) {
    const { x, y, angle } = poses[id]
    add(x, y, angle)
  }
  return digest.toString(16).padStart(16, '0')
}

export function checkHashes(): string[] {
  return trials.map(([level, build]) => {
    const run = createRun(level, build)
    try {
      for (let i = 0; i < 600; i++) run.step()
      return hash(run.frame().poses)
    } finally {
      run.free()
    }
  })
}

export const GOLDEN: string[] = ['22e48ccc33b37c2f', '26c1dd39402e1de4', '4ceadf88025c882f']
