import type { Level } from './types'

// Short screen lines that depend on the puzzle. Kept out of main.ts so the wording can change
// without touching the game loop.

/** The fan note in the puzzle's options. Power only moves fans, so it says nothing without one. */
export function powerNote(l: Pick<Level, 'power' | 'powerAfter' | 'stock' | 'fixtures'>) {
  const fan = (l.stock.fan ?? 0) > 0 || l.fixtures.some(f => f.kind === 'fan')
  if (!fan) return ''
  // Round eleven: testers read "Fan power on" as nothing. Say what the fans do.
  return l.power ? 'Fans blow from the start' : l.powerAfter ? `Fans start after ${l.powerAfter / 60} s` : 'Fans stay off'
}
