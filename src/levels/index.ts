import type { Level } from '../types'
import gali from './gali.json' with { type: 'json' }
import chhat from './chhat.json' with { type: 'json' }
import rasoi from './rasoi.json' with { type: 'json' }
import daily from './daily.json' with { type: 'json' }

// Tests validate every entry against level.schema.json before release.
export const levels = [...gali, ...chhat, ...rasoi] as Level[]
export const dailies = daily as Level[]
