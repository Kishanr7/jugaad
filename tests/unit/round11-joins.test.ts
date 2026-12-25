import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { dailies, levels } from '../../src/levels'
import { distance, dots, Editor } from '../../src/editor'
import { empty, load, sandbox, save } from '../../src/progress'
import { JOINTS } from '../../src/parts'
import { joints } from '../../src/guide'
import {
  helpJoins, JOIN_RULE, joinKinds, joinRows, joinSaid, joinSteps, newJoins, nextKind, NO_ROPE, ORDER, solutionJoins
} from '../../src/joins'
import type { Build, JointKind, Level } from '../../src/types'

const src = (f: string) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
const level = (id: string) => [...levels, ...dailies].find(l => l.id === id)!
const used = (l: Level) => new Set([...l.solutions.obvious.joints, ...l.solutions.cheap.joints].map(j => j.kind))

describe('a puzzle offers only the joins it needs', () => {
  test('every campaign puzzle offers every kind its solutions use, and nail and hinge', () => {
    for (const l of levels) {
      const kinds = joinKinds(l)
      for (const k of used(l)) expect(kinds, `${l.id} ${k}`).toContain(k)
      expect(kinds, l.id).toEqual(expect.arrayContaining(['nail', 'hinge']))
      // Nothing it doesn't need.
      for (const k of kinds) expect(k === 'nail' || k === 'hinge' || used(l).has(k), `${l.id} ${k}`).toBe(true)
    }
  })
  test('Gali offers nail and hinge only; rope comes in at Chhat 5 and the band at Rasoi 1', () => {
    for (const l of levels.filter(l => l.world === 'Gali')) expect(joinKinds(l), l.id).toEqual(['nail', 'hinge'])
    expect(joinKinds(level('chhat5'))).toEqual(['nail', 'hinge', 'rope'])
    expect(joinKinds(level('rasoi1'))).toEqual(['nail', 'hinge', 'rope', 'band'])
    const campaign = ['Gali', 'Chhat', 'Rasoi'].flatMap(w => levels.filter(l => l.world === w))
    expect(campaign.find(l => solutionJoins(l).includes('rope'))?.id).toBe('chhat5')
    expect(campaign.find(l => solutionJoins(l).includes('band'))?.id).toBe('rasoi1')
  })
  test('dailies and the sandbox keep all four', () => {
    for (const l of [...dailies, sandbox]) expect(joinKinds(l), l.id).toEqual([...ORDER])
  })
  test('a build from a save or a share link keeps its kinds on offer', () => {
    const g = level('gali1'), plank = g.solutions.cheap.parts[0]
    const roped: Build = { parts: [plank], joints: [{ ...g.solutions.cheap.joints[0], kind: 'rope' }] }
    expect(joinKinds(g, roped)).toEqual(['nail', 'hinge', 'rope'])
    // The editor never strips it, and the rope stays on offer after it is retied.
    const e = new Editor(g, roped, () => {})
    expect(e.build).toBe(roped)
    expect(e.kinds).toContain('rope')
    e.cycle(0)
    expect(e.build.joints[0].kind).toBe('nail')
    expect(e.kinds).toContain('rope')
  })
  test('a tap on a joint steps through the kinds on offer only', () => {
    expect(nextKind('nail', ['nail', 'hinge'])).toBe('hinge')
    expect(nextKind('hinge', ['nail', 'hinge'])).toBe('nail')
    expect(nextKind('hinge', ORDER)).toBe('rope')
    expect(nextKind('band', ORDER)).toBe('nail')
    const g = level('gali1')
    const e = new Editor(g, structuredClone(g.solutions.cheap), () => {})
    const seen: JointKind[] = []
    for (let i = 0; i < 4; i++) { e.cycle(0); seen.push(e.build.joints[0].kind) }
    expect(seen).toEqual(['hinge', 'nail', 'hinge', 'nail'])
  })
  test('the join chooser and the edit menu hide the kinds a puzzle does not offer', () => {
    const hands = src('hands.ts')
    expect(hands).toMatch(/const kinds=e\.kinds/)
    expect(hands).toMatch(/!kinds\.includes\(key as JointKind\)\)b\.hidden=true/)
  })
})

describe('no silent rope', () => {
  function apart(id: string) {
    const l = level(id), said: string[] = []
    const e = new Editor(l, empty(), t => said.push(t))
    const kind = (Object.keys(l.stock) as (keyof typeof l.stock)[]).find(k => k !== 'goat')!
    expect(e.begin(kind)).toBe(true)
    e.move({ x: 600, y: 120 }, 0)
    expect(e.drop()).toBe(true)
    const mine = dots(e.build.parts[0])[1]
    const far = e.allDots.filter(d => d.id !== mine.id).sort((a, b) => distance(b, mine) - distance(a, mine))[0]
    expect(distance(mine, far)).toBeGreaterThan(1)
    const before = e.build
    e.connect(mine)
    return { e, said, before, made: e.connect(far) }
  }
  test('Gali 1: tapping two dots that are apart makes no rope and says why', () => {
    const { e, said, before, made } = apart('gali1')
    expect(made).toBe(false)
    expect(e.build).toBe(before)
    expect(e.build.joints).toEqual([])
    expect(said).toEqual([NO_ROPE])
    expect(NO_ROPE).toBe('Make the dots touch to nail or hinge them.')
    expect(e.start).toBeUndefined()
  })
  test('where rope is offered, Auto still ties dots apart with one', () => {
    const { e, made } = apart('chhat5')
    expect(made).toBe(true)
    expect(e.build.joints.map(j => j.kind)).toEqual(['rope'])
    expect(apart('daily1').e.build.joints.map(j => j.kind)).toEqual(['rope'])
  })
  test('touching dots in Gali still nail', () => {
    const g = level('gali1'), e = new Editor(g, empty(), () => {})
    e.begin('plank'); e.move({ x: 600, y: 120 }, 0); e.drop()
    const p = e.build.parts[0]
    e.begin('plank'); e.move({ x: p.x + 180, y: p.y }, 0); e.drop()
    const [a, b] = e.build.parts
    e.connect(dots(a)[2]); e.connect(dots(b)[1])
    expect(e.build.joints.map(j => j.kind)).toEqual(['nail'])
  })
})

describe('the Joins card says each join in words', () => {
  test('mark, name, price and word for each kind on offer, and only those', () => {
    const gali = joinRows(['nail', 'hinge'])
    for (const word of ['class="nail"', 'Nail', '₹2', 'fixes', 'class="hinge"', 'Hinge', '₹4', 'turns', 'How to join'])
      expect(gali).toContain(word)
    expect(gali).not.toMatch(/Rope|Band|rope|band/)
    expect(joinRows([...ORDER])).toMatch(/class="kinds many"/)
    expect(joinSaid('rope')).toBe('rope ₹3 stops drifting apart')
    expect(joinSaid('band')).toBe('Rubber band ₹5 pulls together')
    const views = src('views.ts')
    expect(views).toMatch(/const ties=joinKinds\(l,build\)/)
    expect(views).toMatch(/\$\{joinRows\(ties\)\}/)
    expect(views).toMatch(/aria-label="Joins: \$\{ties\.map\(joinSaid\)/)
    expect(src('main.ts')).toMatch(/bench\(l,label\(l\),book,editor\.build\)/)
    expect(src('main.ts')).toMatch(/syncJoinsCard\(document\.getElementById\('tray'\),e\.kinds\)/)
  })
  test('phones keep 14 px text on the card; the side tray drops the words, not the names', () => {
    const css = src('design.css')
    const card = css.slice(css.indexOf('/* Round eleven: the Joins card'), css.indexOf('/* Round eleven: a rope or band'))
    for (const m of card.matchAll(/font-size:(\d+)px/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(14)
    expect(card).toMatch(/\.bench:not\(\.bottom\) #tray \.joins \.kinds \.v/)
    expect(card).not.toMatch(/blur|filter|shadow/)
  })
})

describe('one way to change a joint, said once', () => {
  test('the guide, help, Joins dialog and inspector all say the same sentence', () => {
    expect(JOIN_RULE).toBe('Tap a joint to change or untie it.')
    expect(src('guide.ts')).not.toMatch(/Tap once/)
    expect(Object.values(joints).join(' ')).not.toMatch(/Tap/)
    expect(src('main.ts')).not.toMatch(/cycle nail/)
    expect(src('main.ts')).toMatch(/\$\{helpJoins\(editor\.kinds\)\}/)
    expect(helpJoins(['nail', 'hinge'])).toContain(JOIN_RULE)
    expect(helpJoins(['nail', 'hinge'])).not.toMatch(/rope|band/)
    expect(helpJoins([...ORDER])).toContain('Tap two dots apart for a ₹3 rope.')
    expect(joinSteps(['nail', 'hinge']).line).toContain(JOIN_RULE)
    expect(src('inspect.ts')).toMatch(/tag:(e\.slotted\?'[^']+':)?JOIN_RULE/)
    // What a tap does in the code: it changes the joint and opens the menu with Untie.
    expect(src('input.ts')).toMatch(/if\(hit\)\{joint\(hit\.index,ev\.shiftKey\);return\}/)
    expect(src('hands.ts')).toMatch(/<button data-hand="untie">Untie<\/button>/)
  })
  test('step two of the Joins dialog lists the kinds on offer', () => {
    const gali = joinSteps(['nail', 'hinge'])
    expect(gali.step).toBe('Keep <b>Auto</b>. It picks the <b>Nail</b> or the <b>Hinge</b>.')
    expect(gali.step + gali.line).not.toMatch(/Rope|Band|a rope/)
    expect(joinSteps(['nail', 'hinge', 'rope']).step).toBe('Keep <b>Auto</b> or pick <b>Rope</b>.')
    expect(joinSteps([...ORDER]).line).toContain('Dots apart get a rope.')
  })
})

describe('a new join is introduced once per save', () => {
  test('Chhat 5 brings in the rope, Rasoi 1 the band; Gali none', () => {
    for (const l of levels.filter(l => l.world === 'Gali')) expect(newJoins(l), l.id).toEqual([])
    expect(newJoins(level('chhat5'))).toEqual(['rope'])
    expect(newJoins(level('rasoi1'))).toEqual(['rope', 'band'])
    expect(newJoins(level('rasoi1'), ['rope'])).toEqual(['band'])
    expect(newJoins(level('rasoi1'), ['rope', 'band'])).toEqual([])
    expect(newJoins(sandbox)).toEqual([])
    const main = src('main.ts')
    expect(main).toMatch(/const kinds=newJoins\(level,book\.joinsMet\)/)
    expect(main).toMatch(/book\.joinsMet=\[\.\.\.book\.joinsMet\?\?\[\],\.\.\.kinds\]/)
  })
  describe('in the save', () => {
    let store: Map<string, string>
    beforeEach(() => {
      store = new Map()
      vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
    })
    afterEach(() => vi.unstubAllGlobals())
    test('is an optional field: absent in older saves, kept across loads, cleaned when damaged', () => {
      expect(load().joinsMet).toBeUndefined()
      const book = load()
      book.joinsMet = ['rope']
      expect(save(book)).toBe(true)
      expect(load().joinsMet).toEqual(['rope'])
      store.set('jugaad.4', JSON.stringify({ ...JSON.parse(store.get('jugaad.4')!), joinsMet: ['band', 'glue', 4, 'band'] }))
      expect(load().joinsMet).toEqual(['band'])
      store.set('jugaad.4', JSON.stringify({ ...JSON.parse(store.get('jugaad.4')!), joinsMet: 'rope' }))
      expect(load().joinsMet).toBeUndefined()
    })
    test('a second tab keeps the joins the first one met', () => {
      const first = load(), second = load()
      first.joinsMet = ['rope']
      expect(save(first)).toBe(true)
      second.joinsMet = ['band']
      second.muted = true
      expect(save(second)).toBe(true)
      expect(load().joinsMet?.sort()).toEqual(['band', 'rope'])
      expect(load().muted).toBe(true)
    })
  })
})

test('the chosen dot is a white ring, so gold means a nail only', () => {
  const stage = src('stage.ts'), hands = src('hands.ts')
  expect(stage).toMatch(/chosen:'#ffffff'/)
  expect(stage).toMatch(/nail:'#ffb22e'/)
  expect(hands).not.toMatch(/#ffbe2e|#ffbd24|\bgold\b(?!.*means)/)
  expect(hands).toMatch(/ring\(a,12,ivory\)/)
  expect(JOINTS).toEqual({ nail: 2, hinge: 4, rope: 3, band: 5 })
})
