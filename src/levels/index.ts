import type { Level } from '../types'
import shuru from './shuru.json' with { type: 'json' }
import gali from './gali.json' with { type: 'json' }
import chhat from './chhat.json' with { type: 'json' }
import rasoi from './rasoi.json' with { type: 'json' }
import daily from './daily.json' with { type: 'json' }

// Tests validate every entry against level.schema.json before release.
// Round twelve: Shuru, six one-idea puzzles with slots, comes first. Next level after Shuru 6 is Gali 1.
export const levels = [...shuru, ...gali, ...chhat, ...rasoi] as Level[]
export const dailies = daily as Level[]
