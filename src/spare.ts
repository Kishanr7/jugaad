import { idle, provenWin } from './rival'
import type { Build, Level, Run } from './types'

// After a win the game quietly runs the machine again with one part or joint missing, each in turn.
// If one of those still wins, the card says so, but never which it was: that is the player's to find.
export const SPARE = 'One part or joint isn’t needed. Which?'

/** Every machine that is one smaller: without each part (and the joints on it), then without each joint. */
export const smaller = ({ parts, joints }: Build): Build[] => [
  ...parts.map(p => ({ parts: parts.filter(q => q !== p), joints: joints.filter(j => j.a !== p.id && j.b !== p.id) })),
  ...joints.map(j => ({ parts, joints: joints.filter(k => k !== j) })),
]

/** True once a smaller machine has won. The runs go one at a time, in short slices between frames.
 * As soon as `gone` says the player has moved on, the run in hand is freed and the answer is no. */
export async function hasSpare(level: Level, build: Build, wind: boolean, create: (l: Level, b: Build, w: boolean) => Run,
  gone: () => boolean, wait: () => Promise<unknown> = idle) {
  const pause = async () => { await wait(); if (gone()) throw new Error('The player has moved on.') }
  try {
    for (const b of smaller(build)) {
      await pause()
      if (await provenWin(level, b, wind, create, pause)) return true
    }
  } catch { /* Stopped early, so nothing is proven. */ }
  return false
}
