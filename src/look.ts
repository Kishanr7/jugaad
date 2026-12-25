import type { ArtWorld, WorldName } from './types'

// Round twelve: Shuru, the first-steps world, is set on Gali's street. Every drawing,
// set and light reads its world through here, so Shuru never needs art of its own.
export const look = (world: WorldName): ArtWorld => world === 'Shuru' ? 'Gali' : world
