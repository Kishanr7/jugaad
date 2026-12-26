import { cost, JOINTS, PARTS } from './parts'
import { bands } from './progress'
import type { Build, Joint, Kind, Level } from './types'

// Only the first two puzzles walk the player through the build step by step.
// Every other puzzle with a goal opens with a short goal card instead.
export const GUIDED = ['gali1', 'gali2'] as const
export const guided = (l: Pick<Level, 'id'>) => (GUIDED as readonly string[]).includes(l.id)
export const GOAL_CARD_MS = 4000
export const goalCard = (l: Pick<Level, 'id' | 'goal'>) => !!l.goal && !guided(l)

type Words = { place: Partial<Record<Kind, string>>, join: (a: string, b: string, kind: Joint['kind']) => string }
const words: Record<string, Words> = {
  gali1: { place: { plank: 'Drag the plank here' }, join: () => 'Touch the dots to nail it' },
  gali2: {
    place: { plank: 'Drag a plank under the chai', wheel: 'Drag a wheel onto each end of the plank' },
    join: (a, b, kind) => kind === 'hinge' ? 'Touch each wheel centre to an end of the plank' : `Line up the dots to join the ${a} and the ${b}`
  }
}

// Fixtures are named by id, player parts by kind, so a join counts whichever copy of a part it uses.
const ends = (l: Level, b: Build) => {
  const kinds = new Map<string, string>([...b.parts.map(p => [p.id, p.kind] as const)])
  for (const f of l.fixtures) kinds.set(f.id, 'fixture:' + f.id)
  return (j: Joint) => [kinds.get(j.a) ?? '?', kinds.get(j.b) ?? '?'].sort().join('|') + '|' + j.kind
}
const label = (l: Level, end: string) => {
  const kind = (end.startsWith('fixture:') ? l.fixtures.find(f => 'fixture:' + f.id === end)!.kind : end) as Kind
  return PARTS[kind].name.toLowerCase()
}

// The tip for the next step of a tutorial, or '' when the puzzle has no walkthrough.
export function coach(l: Level, b: Build): string {
  const say = words[l.id]
  if (!guided(l) || !say) return ''
  const want = l.solutions.cheap
  for (const kind of [...new Set(want.parts.map(p => p.kind))]) {
    const need = want.parts.filter(p => p.kind === kind).length
    const have = b.parts.filter(p => p.kind === kind).length
    if (have < need) return have && need - have === 1 ? `Now the other ${PARTS[kind].name.toLowerCase()}` : say.place[kind] ?? `Drag the ${PARTS[kind].name.toLowerCase()} onto its outline`
  }
  // Every join in the reference build must exist between the same fixtures and kinds of part.
  const built = b.joints.map(ends(l, b))
  for (const j of want.joints) {
    const key = ends(l, want)(j), i = built.indexOf(key)
    if (i >= 0) { built.splice(i, 1); continue }
    const [a, c] = key.split('|')
    return say.join(label(l, a), label(l, c), j.kind)
  }
  if (b.parts.length === 1 && b.joints.length === 1) {
    const [p] = b.parts, [j] = b.joints
    return `Joined! Press Chalo!\n₹${PARTS[p.kind].price} ${PARTS[p.kind].name.toLowerCase()} + ₹${JOINTS[j.kind]} ${j.kind} = ₹${cost(b)}`
  }
  return `Ready! Press Chalo!\nBuilt for ₹${cost(b)}`
}

// Gali 1 is the first puzzle where the price decides the stars, so its last tip says so.
export const starNote = (l: Level, b: Build) =>
  l.id === 'gali1' && coach(l, b).includes('Chalo!') ? `\n₹${bands(l).three} or less wins ★★★` : ''
