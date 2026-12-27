import { beforeAll, describe, expect, test, vi, afterEach } from 'vitest'
import { levels, dailies } from '../../src/levels'
import { clue, first } from '../../src/clues'
import { starNote } from '../../src/coach'
import { fixtureName, objective, pieceTip } from '../../src/guide'
import { INTRO, introSteps, startIntro } from '../../src/intro'
import { look } from '../../src/look'
import { pathCue } from '../../src/pathCue'
import { PARTS } from '../../src/parts'
import { load, score, unlocked } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import { empty, joinWord, jointSpots, movable, nearest, place, reach, slotLabel } from '../../src/slots'
import { verbFor } from '../../src/verbs'
import { winLine } from '../../src/verdict'
import type { Build, Kind, Level } from '../../src/types'

// Round twelve, after review and fresh-player tests: Shuru told the answer in every spot, left the
// goal rule unsaid, called the post and the tray's brick by one name and spoke of controls a slot
// board has none of. These tests pin what the board now says and does.
const shuru = levels.filter(l => l.world === 'Shuru')
const byId = (id: string) => levels.find(l => l.id === id)!
const nothing = (): Build => ({ parts: [], joints: [] })
const built = (b: Build | string) => { expect(typeof b).not.toBe('string'); return b as Build }
beforeAll(initPhysics)
afterEach(() => vi.unstubAllGlobals())

function frames(l: Level, b: Build, steps = l.limit) {
  const run = createRun(l, b), out = [run.frame()]
  try { while (out.at(-1)!.status === 'running' && out.at(-1)!.step < steps) out.push(run.step()) } finally { run.free() }
  return out
}

test('Shuru reads its art, set and street touches through look(), as Gali', () => {
  for (const l of shuru) expect(look(l.world)).toBe('Gali')
  for (const w of ['Gali', 'Chhat', 'Rasoi'] as const) expect(look(w)).toBe(w)
})

describe('the goal rule in plain words', () => {
  test('every goal says whether the cargo has to stay or only arrive', () => {
    for (const l of [...levels, ...dailies]) {
      const g = l.goal!, text = objective(l)
      if (g.kind === 'bell' || g.kind === 'switch') expect(text, l.id).toContain('once with any part')
      else if ((g.holdSteps ?? 1) > 1) expect(text, l.id).toMatch(/until the gold bar fills; if it leaves, the bar resets/)
      else expect(text, l.id).toContain('; just passing through counts.')
    }
  })
  test.each(shuru)('$id: the words are true: the run ends the moment the cargo arrives, so passing through wins', l => {
    const run = frames(l, l.solutions.cheap), end = run.at(-1)!, g = l.goal!
    expect(end.status).toBe('success')
    // One step inside the spot is enough, and that step ends the run: the cargo never rolls past.
    const p = end.poses[g.target]
    expect(Math.abs(p.x - g.x) <= g.w / 2 && Math.abs(p.y - g.y) <= g.h / 2).toBe(true)
    expect(run.slice(0, -1).every(f => f.held === 0)).toBe(true)
  })
})

describe('first-steps stars', () => {
  test('hints and the sketch cap nothing, and the win card says so', () => {
    for (const l of shuru) {
      expect(score(l, l.solutions.cheap, true).stars, l.id).toBe(3)
      expect(winLine(score(l, l.solutions.cheap, true), 0, '', false, true)).not.toMatch(/₹|Hint used|Best price/)
    }
    // Every other puzzle keeps the cap.
    expect(score(byId('gali3'), byId('gali3').solutions.cheap, true).stars).toBe(2)
  })
})

describe('slot spots say where, not what', () => {
  test('labels fit, and name no part the player chooses between', () => {
    // Round thirteen: every Shuru spot says where, never what, since each puzzle is a choice.
    for (const l of shuru) for (const s of l.slots!) {
      const text = slotLabel(s, k => verbFor(k, l), l.stock)
      expect(text.length, s.id).toBeLessThanOrEqual(24)
      // The plank of Shuru 3 may be named: its own spot takes nothing else, so it isn't the choice.
      for (const k of Object.keys(l.stock) as Kind[]) if (l.id !== 'shuru3' || k !== 'plank') expect(text.toLowerCase(), `${l.id} ${s.id}`).not.toContain(PARTS[k].name.toLowerCase())
    }
    expect(byId('shuru6').slots!.find(s => s.id === 'hub')!.hint).toBe('On the chai')
    expect(byId('shuru1').slots![0].hint).toBe('On the chai')
    // Shuru 3 offers two drop spots, one over each end of the seesaw.
    expect(byId('shuru3').slots!.map(s => s.hint)).toEqual(['On the post', 'Plank’s left end', 'Plank’s right end'])
  })
  test('tasks from Shuru 3 on give the goal, not the part; first and next hints still help', () => {
    for (const l of shuru.slice(2)) {
      for (const k of Object.keys(l.stock) as Kind[]) if (k !== l.fixtures.find(f => f.id === l.goal!.target)!.kind)
        expect(l.task.toLowerCase(), `${l.id} ${k}`).not.toContain(PARTS[k].name.toLowerCase())
      const answer = l.solutions.cheap.parts.map(p => PARTS[p.kind].name.toLowerCase())
      expect(answer.some(n => (first(l) + clue(l)).toLowerCase().includes(n.split(' ').at(-1)!)), l.id).toBe(true)
    }
    expect(first(byId('shuru1'))).toContain('dashed spot')
  })
  test('each join mark carries a word: turns, tied or fixed', () => {
    expect(joinWord).toEqual({ hinge: 'turns', rope: 'tied', nail: 'fixed', band: 'pulls' })
    const kinds = shuru.flatMap(l => l.slots!.flatMap(s => jointSpots(l, s).map(j => j.kind)))
    expect(new Set(kinds)).toEqual(new Set(['hinge', 'rope']))
  })
})

test('Gali 1, the first puzzle priced for stars, says so once the plank is joined, and only there', () => {
  const g1 = byId('gali1')
  expect(starNote(g1, nothing())).toBe('')
  expect(starNote(g1, g1.solutions.cheap)).toBe('\n₹14 or less wins ★★★')
  for (const l of [...levels, ...dailies]) if (l.id !== 'gali1') expect(starNote(l, l.solutions.cheap), l.id).toBe('')
})

describe('notes on a slot board', () => {
  const controls = /\bflip|\brotat|\bturn it|\bsnap|\bnail\b|\bdrag|\bstove\b|\bbeam end|\bcart\b/i
  test('part notes name no control and no part the board lacks', () => {
    for (const l of shuru) {
      const kinds = new Set<Kind>([...l.fixtures.map(f => f.kind), ...Object.keys(l.stock) as Kind[]])
      for (const k of kinds) {
        const note = pieceTip(k, l)
        expect(note, `${l.id} ${k}`).not.toMatch(controls)
        for (const other of Object.keys(PARTS) as Kind[]) if (!kinds.has(other) && other !== 'plank' && other !== 'brick')
          expect(note.toLowerCase(), `${l.id} ${k} names ${other}`).not.toMatch(new RegExp(`\\b${PARTS[other].name.toLowerCase()}\\b`))
      }
    }
    // A free board keeps its full notes.
    expect(pieceTip('goat', byId('gali6'))).toMatch(/Flip/)
  })
  test('the fixed brick on a slot board is a Post; the tray brick stays a Brick', () => {
    const three = byId('shuru3'), post = three.fixtures.find(f => f.fixed)!
    expect(fixtureName(post, three)).toBe('Post')
    expect(fixtureName(three.fixtures.find(f => f.id === 'cargo')!, three)).toBe('Tiffin')
    expect(PARTS.brick.name).toBe('Brick')
    // Free boards keep calling theirs a brick, as their hints do.
    for (const l of levels.filter(l => !l.slots)) for (const f of l.fixtures) expect(fixtureName(f, l)).toBe(PARTS[f.kind].name)
  })
})

describe('snapping and moving', () => {
  const four = byId('shuru4')
  test('the snap reach is never under 40 screen px, however small the board', () => {
    const s = four.slots![0]
    expect(reach(s, 'goat')).toBe(48)
    expect(reach(s, 'goat', .5)).toBe(80)
    expect(reach(s, 'goat', .3) * .3).toBeCloseTo(40)
    expect(reach(s, 'goat', 2)).toBe(48)
    // 70 stage px off: out of reach on a desktop board, in reach on a small phone board.
    const at = { x: s.x + 70, y: s.y }
    expect(nearest([s], at, 'goat', 1)).toBeUndefined()
    expect(nearest([s], at, 'goat', .45)?.id).toBe(s.id)
  })
  test('with the goat in the wrong spot, the other spot can take it over', () => {
    const wrong = built(place(four, nothing(), 'ahead', 'goat'))
    expect(place(four, wrong, 'behind', 'goat')).toBe('Out of stock')
    expect(movable(four, wrong, 'behind', 'goat')).toBe('ahead')
    expect(movable(four, wrong, 'ahead', 'goat')).toBeUndefined()
    expect(built(place(four, empty(four, wrong, 'ahead'), 'behind', 'goat'))).toEqual(four.solutions.cheap)
    expect(movable(four, nothing(), 'behind', 'goat')).toBeUndefined()
  })
})

describe('miss help on a first-steps board', () => {
  test('the path cue never says the cargo barely moves', () => {
    const still = { points: [], steps: 60, stop: 'cap' as const }
    for (const l of shuru) expect(pathCue(l, still, []), l.id).not.toMatch(/barely/)
  })
  test('every Shuru board has a next hint to say after a miss', () => {
    for (const l of shuru) expect(clue(l).length, l.id).toBeGreaterThan(20)
  })
})

describe('the opening clip', () => {
  test('Shuru 2 runs long enough to show the ladoo fall into the gap; others keep 2.5 s', () => {
    const two = byId('shuru2')
    expect(introSteps(two)).toBeGreaterThan(INTRO.steps)
    expect(introSteps(byId('gali3'))).toBe(INTRO.steps)
    const run = frames(two, nothing(), introSteps(two))
    const shelf = two.platforms.find(p => p.id === 'lip')!
    // By the clip's last frame the ladoo is well below the road, in the gap.
    expect(run.at(-1)!.poses.cargo.y).toBeGreaterThan(shelf.y + 100)
    const clip = startIntro(two, createRun)
    try { expect(clip.steps).toBe(introSteps(two)) } finally { clip.free() }
  })
})

test('a build left on a campaign board marks an old save', () => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
  const b = load()
  expect(unlocked(b, 'gali1')).toBe(false)
  b.builds.gali2 = byId('gali2').solutions.cheap
  expect(unlocked(b, 'gali1')).toBe(true)
  expect(unlocked(b, 'shuru4')).toBe(true)
})
