import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { levels } from '../../src/levels'
import { boardAt, REVISION } from '../../src/levels/replaced'
import { legal } from '../../src/links'
import { reaction } from '../../src/neighbours'
import { load, save, score } from '../../src/progress'
import type { Build } from '../../src/types'

// Round eleven review fixes: the new-join line and a starting run, a tab still on the live build
// saving after migration, the win reaction while reviewing, See miss, and the street lines.
const src = (f: string) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
const byId = (id: string) => levels.find(l => l.id === id)!
const main = src('main.ts')
const part = (from: string, to: string) => main.slice(main.indexOf(from), main.indexOf(to))

describe('the "New join" line waits while a run starts', () => {
  test('Chalo! folds the goal card away without meeting the joins', () => {
    const chalo = part('async function chalo(', 'function payoff(')
    expect(chalo).toMatch(/hideGoal\(false\)/)
    expect(chalo).not.toMatch(/hideGoal\(\)/)
    // hideGoal runs before `run` is set, so it alone can't tell a run is starting.
    expect(chalo.indexOf('hideGoal(false)')).toBeLessThan(chalo.indexOf('run=createRun'))
    expect(main).toMatch(/function hideGoal\(meet=true\)\{[\s\S]*?if\(meet\)meetJoins\(\)\n\}/)
  })
  test('it shows the next time the board is idle: Tweak or Reset, or a tap on the board', () => {
    const reset = part('function reset(){', 'function timer(')
    expect(reset).toMatch(/stop\(\);panel\.close\(\)[\s\S]*if\(replay\) replayMenu\(\)\n\s*else meetJoins\(\)/)
    expect(main).toMatch(/addEventListener\('pointerdown',\(\)=>hideGoal\(\),/)
    // meetJoins itself still refuses a running board, a replay, an intro or an open dialog.
    expect(main).toMatch(/function meetJoins\(\)\{\n\s*if\(!showing\|\|run\|\|replay\|\|intro\|\|introPending\|\|panel\.open\|\|!level\.goal\)return/)
  })
})

describe('a tab still on an older build saves after this one migrated', () => {
  let store: Map<string, string>
  const stub = () => {
    store = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    })
  }
  afterEach(() => vi.unstubAllGlobals())
  const gali1 = byId('gali1'), gali4 = byId('gali4'), old = boardAt('gali4', 4)!
  // The cart Gali 2 teaches, which wins only on the new doorway.
  const taught: Build = {
    parts: [
      { id: 'p', kind: 'bamboo', x: 350, y: 507, rot: 0 }, { id: 'w1', kind: 'wheel', x: 242, y: 507, rot: 0 },
      { id: 'w2', kind: 'wheel', x: 458, y: 507, rot: 0 }, { id: 'g', kind: 'goat', x: 95, y: 510, rot: 0 },
    ],
    joints: [
      { kind: 'nail', a: 'cargo', ai: 4, b: 'p', bi: 3 },
      { kind: 'hinge', a: 'p', ai: 1, b: 'w1', bi: 0 }, { kind: 'hinge', a: 'p', ai: 2, b: 'w2', bi: 0 },
    ],
  }
  const goatDraft: Build = { parts: [{ id: 'g', kind: 'goat', x: 100, y: 510, rot: 0 }], joints: [] }
  const oldWin = old.solutions.cheap, oldScore = score(old, oldWin)

  function newTab() {
    stub()
    const book = load()
    book.best.gali4 = score(gali4, taught)
    book.winners.gali4 = structuredClone(taught)
    book.builds.gali4 = structuredClone(taught)
    book.tries.gali4 = 2
    expect(save(book)).toBe(true)
    return book
  }
  // What the revision-four code writes: the whole book it holds, stamped with its own revision.
  function oldTabWrites(edit: (records: Record<string, any>) => void) {
    const cur = JSON.parse(store.get('jugaad.4')!)
    edit(cur)
    store.set('jugaad.4', JSON.stringify({ ...cur, revision: 4 }))
  }

  test('its illegal Gali 1 goat draft and old-board Gali 4 best are migrated, not merged in as they are', () => {
    const book = newTab()
    oldTabWrites(cur => {
      cur.builds.gali1 = goatDraft
      cur.best.gali4 = oldScore
      cur.winners.gali4 = oldWin
      cur.builds.gali4 = oldWin
      cur.tries.gali4 = 5
    })
    book.tries.gali5 = 1
    expect(save(book)).toBe(true)
    const after = JSON.parse(store.get('jugaad.4')!)
    expect(after.revision).toBe(REVISION)
    // The goat left Gali 1's tray, so the draft keeps only what still fits.
    if (after.builds.gali1) {
      expect(after.builds.gali1.parts.some((p: { kind: string }) => p.kind === 'goat')).toBe(false)
      expect(legal(gali1, after.builds.gali1)).toBe(true)
    }
    // The old doorway's record goes to the archived board; this tab's new-board record stays.
    expect(after.best['gali4-v4']).toEqual(oldScore)
    expect(after.winners['gali4-v4']).toEqual(oldWin)
    expect(after.builds['gali4-v4']).toEqual(oldWin)
    expect(after.best.gali4).toEqual(score(gali4, taught))
    expect(after.winners.gali4).toEqual(taught)
    expect(after.builds.gali4).toEqual(taught)
    // Only the three tries the old tab added were on the old board.
    expect(after.tries.gali4).toBe(2)
    expect(after.tries['gali4-v4']).toBe(3)
    expect(after.tries.gali5).toBe(1)
    // The book in memory follows the merged save, and a fresh load changes nothing more.
    expect(book.builds.gali1?.parts.some(p => p.kind === 'goat') ?? false).toBe(false)
    expect(book.best['gali4-v4']).toEqual(oldScore)
    expect(load()).toEqual(book)
  })
  test('what it only carried over from the current save stays on the current boards', () => {
    const book = newTab()
    oldTabWrites(cur => { cur.muted = true })
    book.tries.gali5 = 1
    expect(save(book)).toBe(true)
    const after = JSON.parse(store.get('jugaad.4')!)
    expect(after.revision).toBe(REVISION)
    expect(after.muted).toBe(true)
    for (const field of ['builds', 'winners', 'best', 'tries'] as const) expect(after[field]['gali4-v4'], field).toBeUndefined()
    expect(after.best.gali4).toEqual(score(gali4, taught))
    expect(after.winners.gali4).toEqual(taught)
    expect(after.tries.gali4).toBe(2)
  })
  test('an old-board win beside an older archived one keeps the better of the two', () => {
    const book = newTab()
    book.best['gali4-v4'] = { ...oldScore, rupees: oldScore.rupees + 40, stars: 1 }
    expect(save(book)).toBe(true)
    oldTabWrites(cur => { cur.best.gali4 = oldScore; cur.winners.gali4 = oldWin })
    book.tries.gali5 = 1
    expect(save(book)).toBe(true)
    const after = JSON.parse(store.get('jugaad.4')!)
    expect(after.best['gali4-v4'].rupees).toBe(oldScore.rupees)
    expect(after.winners['gali4-v4']).toEqual(oldWin)
    expect(after.best.gali4).toEqual(score(gali4, taught))
  })
})

describe('reviewing a won run', () => {
  test('the destination is at rest before the winning frame and still-reacted on it', () => {
    const seek = part('function seek(', 'root.addEventListener(\'input\'')
    expect(seek).toMatch(/winPose\(f\)/)
    const pose = part('function winPose(', 'root.addEventListener(\'input\'')
    expect(pose).toMatch(/if\(!finished\|\|cutaway\)return/)
    expect(pose).toMatch(/if\(f\.status==='success'&&f\.step>=tape!\.latest\)stage\.react\(1,true\)\n\s*else stage\.react\(\)/)
    // Playing on to the end after a rewind brings the reaction back.
    expect(main).toMatch(/if\(!finished\)finish\(f\)\n\s*else winPose\(f\)/)
  })
})

describe('See miss', () => {
  test('goes to the near-miss frame the board froze on, else to the closest moment', () => {
    const miss = part("case 'miss':{", "case 'rewind':")
    expect(miss).toMatch(/const moment=lastMiss\?\.step\?\?tape\.highlight\(level\.goal\)\.step/)
    expect(miss).toMatch(/seek\(moment-75,false\)/)
  })
})

describe('the neighbours speak to English-only players too', () => {
  // Plain English words; every line has some after its Hinglish opening.
  const english = /\b(the|a|an|is|it|in|on|to|of|and|not|one|more|go|again|try|we|you|your|yours|her|up|on|us|with|at|what|even|now|time|for|out|still|first|right|same|tomorrow|nothing|come|whistle|bell|drop|cat|lunch|tank|mangoes|chai|ladoo|ladoos|pigeons|sun|spoons|plank|wheel|shop|flick|counter)\b/i
  const lines = (tries: number) => [...levels.map(l => reaction(l, false, tries)), ...levels.map(l => reaction(l, true, tries))]
  test('each cheer and retry line ends in plain English', () => {
    const all = new Set([1, 2, 3].flatMap(lines))
    all.add(reaction(levels.find(l => l.id.startsWith('daily')) ?? { ...byId('gali1'), id: 'daily1' }, true, 1))
    all.add(reaction({ ...byId('gali1'), id: 'gali99' }, true, 1))
    for (const line of all) {
      const rest = line.replace(/^[^!?.]*[!?.]\s*/, '')
      expect(rest, line).toMatch(english)
      expect(rest.split(/\s+/).length, line).toBeGreaterThanOrEqual(3)
    }
  })
  test('Gali no longer offers rope, so its retry lines never ask for more', () => {
    for (const tries of [1, 2, 3]) expect(reaction(byId('gali1'), false, tries)).not.toMatch(/rassi|rope|string/i)
    expect(reaction(byId('gali1'), false, 2)).toMatch(/plank|wheel/)
  })
  test('a few lines read as a Hindi exclamation and then English', () => {
    expect(reaction(byId('gali2'), true, 1)).toBe('Shabaash! Not a drop spilled.')
    expect(reaction({ ...byId('gali1'), id: 'daily3' }, true, 1)).toBe('Kal phir? Same time tomorrow. Samosas on us.')
  })
})
