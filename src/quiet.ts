// Round nine: while the player builds, the painted set steps back to a flat, light, low-contrast
// sheet so the platforms, fixtures, cargo, goal and parts carry the picture. Chalo!, replays and
// results bring the full scene back. A flat tone only, as round seven's look rules ask.
export const QUIET = {
  // A lighter cousin of the round-seven haze (0x9c8b78): warm paper rather than dusk.
  tone: 0xdccfb7,
  // How much of the sheet covers the painted set once fully quiet.
  veil: .62,
  // How far the perched birds on the Chhat roofs fade with it.
  flock: .75,
  // Time for the scene to come back on Chalo! (and to recede again on Reset).
  ms: 300
} as const

/** The board is quiet only in the editor: never while a run plays, never on a shared replay. */
export const quietWanted = (s: { running: boolean, replay: boolean }) => !s.running && !s.replay

/** Linear progress from the scene (0) to quiet (1), so a turn half way through eases back from where it is. */
export function stepQuiet(now: number, target: number, ms: number, reduced: boolean) {
  if (reduced) return target
  const d = Math.max(0, ms) / QUIET.ms
  return target > now ? Math.min(target, now + d) : Math.max(target, now - d)
}
export const ease = (t: number) => t * t * (3 - 2 * t)
/** The quiet layer's alpha and the flock's alpha for a given progress. */
export function quietLook(t: number) {
  const e = ease(Math.max(0, Math.min(1, t)))
  return { layer: e, veil: QUIET.veil * e, flock: 1 - QUIET.flock * e }
}
