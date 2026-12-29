import type { JointKind, Kind, Level } from './types'

// Round ten: one or two words under each tray card that say what the part does on its own,
// read from its behaviour in src/sim and src/parts.ts rather than its name.
// Kept to 13 characters so it fits a 96 px phone card at 14 px.
export const verb: Record<Kind, string> = {
  bamboo: 'light beam', //   0.6 kg, 216 px: the longest, lightest box
  plank: 'spans gaps', //    1.4 kg, 180 px: a stiffer, heavier beam
  brick: 'weight', //        3.2 kg in a 66 px box, grips (.85)
  crate: 'big block', //     2 kg, 84×80 px
  wheel: 'rolls', //         ball collider, grips (.94)
  tyre: 'grippy wheel', // ball collider, friction 1, bounce .36: dropped 364 px onto the floor it hops back 9
  roller: 'short beam', //   a box collider in the sim: it slides, it does not roll
  marble: 'rolls', //        a light ball, bounce .36
  fan: 'blows', //           pushes mobile parts in a cone up to 520 px ahead
  cooker: 'kicks', //        a thrust towards its lid at 0.5 s, then every 3 s
  balloon: 'floats up', //   lifts 2 kg against gravity
  umbrella: 'slows falls', // strong air drag (2.4)
  bucket: 'catches', //      an open three-wall box
  mattress: 'big bounce', // bounce .98, and it always wins the bounce
  goat: 'walks, pushes', // drives along the floor at a steady speed
  ladoo: 'rolls', //         ball collider, bounce .18
  tiffin: 'lunch box', //    1.2 kg box
  chai: 'keep it level', // carry goals fail past 35°
  almirah: 'very heavy', //  15 kg
  charpai: 'bounces', //     bounce .68
  tumbler: 'slides', //      low friction (.31)
  engine: 'turns a wheel', // a motor on a hinged wheel or tyre
  blade: 'spins in wind', // turns when the fan's air hits it
  stove: 'balloon boost' // a balloon above it lifts 3.5 kg instead of 2
}
export const jointVerb: Record<JointKind, string> = {
  nail: 'fixes',
  hinge: 'turns',
  rope: 'stops drifting apart',
  band: 'pulls together'
}
// The card's line for this puzzle. A fan with no power only weighs something, and so does a stove
// with no balloon to warm (Rasoi 3's seesaw).
export function verbFor(kind: Kind, l: Pick<Level, 'power' | 'powerAfter'> & Partial<Pick<Level, 'stock'>>) {
  if (kind === 'fan' && !l.power) return l.powerAfter ? 'blows later' : 'no power'
  if (kind === 'stove' && l.stock && !l.stock.balloon) return 'heavy'
  return verb[kind]
}
