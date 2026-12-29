import type { Joint, Kind, Level, Part } from '../types'
import boards from './replaced.json' with { type: 'json' }

// Boards a later round replaced, kept outside the picker for old saves and replay links.
// Each key is the revision that retired them: the share VERSION and save revision of
// that round. Links written before it open the old board watch-only, and saves written
// before it move that puzzle's records to the old board's id. Separate ids keep their
// scenery cache and archived scores apart from the new puzzles.
// Round seven (3) replaced Rasoi 1 and 5 from e74e39b. Round eight (4) replaced Gali 7,
// Chhat 5 and Rasoi 7, unchanged from e74e39b to 502303d. Round eleven (5) replaced the
// Gali 4 goal released in c876c76 (archived as gali4-v4). Only the doorway's goal box changed,
// from 45 to 70 px tall. On the old box, the wheeled cart that Gali 2 teaches carried the
// almirah 2 px too high to count as in the door; on the taller box it counts.
// Round thirteen (6) replaced the boards released through f4db415 (archived as <id>-v5) where a
// build that looked right missed by a pixel or a notch: Gali 7 and Dailies 7, 16 and 21.
// It also gave Shuru 1, 2, 3, 5 and 6 a real choice of part, spot or count.
// Round fourteen (7) replaced the boards released through 1d87772 (archived as <id>-v6) whose cheap
// answer was a contraption nobody would think of first: Gali 7, Chhat 5, Rasoi 3, 5 and 7 and
// Daily 9. Each new board's cheap answer is the plain first idea its scene suggests.
// Dailies keep their ids and order, so each day still plays the same puzzle.
export const replaced = new Map<number, Map<string, Level>>(
  Object.entries(boards as Record<string, Level[]>).map(([revision, list]) =>
    [Number(revision), new Map(list.map(l => [l.id.replace(/-v\d+$/, ''), l]))])
)
export const REVISION = Math.max(...replaced.keys())
// Version 1 links predate these archives. Their boards were rewritten wholesale.
const FIRST = 2

// The released board a link of this version shows for a puzzle id, if a later round replaced it.
export function boardAt(id: string, version: number) {
  if (version < FIRST) return undefined
  for (const revision of [...replaced.keys()].sort((a, b) => a - b))
    if (version < revision && replaced.get(revision)!.has(id)) return replaced.get(revision)!.get(id)
  return undefined
}
// The revision that archived a board.
const revisionOf = (old: Level) => [...replaced].find(([, m]) => [...m.values()].includes(old))![0]
// The archived board a link of this version opens for this machine. An early round-seven
// preview also wrote v2: its machine needs a part or fixture the v2 board lacked, so it belongs
// to the board that came next, which a later round may have archived too (Rasoi 5 in round fourteen).
export function boardFor(id: string, version: number, parts: Pick<Part,'id'|'kind'>[], joints: Pick<Joint,'a'|'b'>[]) {
  for (let old = boardAt(id, version); old; old = boardAt(id, revisionOf(old)))
    if (!usesPreviewLayout(old, parts, joints)) return old
  return undefined
}
// An archived board by its own id, like rasoi3-v6.
export const archivedById = new Map([...replaced.values()].flatMap(m => [...m.values()]).map(l => [l.id, l]))
// Every archived board of a puzzle, oldest first.
export function archivedBoards(id: string) {
  return [...replaced.keys()].sort((a, b) => a - b).flatMap(r => replaced.get(r)!.get(id) ?? [])
}

// Early round-seven previews also wrote v2. Prefer the release unless a
// part or fixture in this machine was unavailable on the released board.
export function usesPreviewLayout(old:Level, parts:Pick<Part,'id'|'kind'>[], joints:Pick<Joint,'a'|'b'>[]){
  const stock=stockBefore(old)
  if(parts.some(p=>!stock[p.kind]))return true
  const ids=new Set([...old.fixtures,...parts].map(p=>p.id))
  return joints.some(j=>!ids.has(j.a)||!ids.has(j.b))
}

// Round ten took decoy parts out of early trays without touching the boards, goals or
// machines, so no board was archived and VERSION stayed put. These are the parts each tray
// lost. A saved draft or best machine that needs one is dropped on load, keeping the score.
// A link that needs one still opens on the same board, watch-only.
// Round eleven took the ✦ goat out of Gali 1 to 3 the same way: it could never help a bridge,
// and in Gali 2 it sat in the tray beside the free goat already on the board.
// Round fourteen replaced Rasoi 3, so its trimmed stove belongs to the archived board, rasoi3-v6.
export const trimmed: Record<string, Partial<Record<Kind, number>>> = {
  'rasoi3-v6': { stove: 1 },
  gali1: { goat: 1 }, gali2: { goat: 1 }, gali3: { goat: 1 },
}
// The tray a puzzle had before round ten.
export function stockBefore(l: Pick<Level, 'id' | 'stock'>): Level['stock'] {
  const before = { ...l.stock }
  for (const [k, n] of Object.entries(trimmed[l.id] ?? {}) as [Kind, number][]) before[k] = (before[k] ?? 0) + n
  return before
}
