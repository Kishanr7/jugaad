import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test } from 'vitest'
import { coach, goalCard, GOAL_CARD_MS, GUIDED, guided } from '../../src/coach'
import { Editor } from '../../src/editor'
import { dailies, levels } from '../../src/levels'
import { cost } from '../../src/parts'
import { empty, sandbox } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Level } from '../../src/types'

const src = (f: string) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
const byId = (id: string) => levels.find(l => l.id === id)!
beforeAll(initPhysics)

function play(l: Level, b: Build) {
  const run = createRun(l, b)
  let f = run.frame()
  while (f.status === 'running' && f.step < l.limit) f = run.step()
  return f.status
}

describe('no background sound', () => {
  test('the ambient loop and its per-world switch are gone', () => {
    const audio = src('audio.ts')
    expect(audio).not.toMatch(/setInterval|ambient|\bworld\s*\(/)
    expect(src('main.ts')).not.toMatch(/audio\.world\s*\(/)
  })
  test('sounds the player causes stay', () => {
    const audio = src('audio.ts')
    for (const name of ['impact(', 'blowing(', 'mute(']) expect(audio).toContain(name)
  })
})

describe('a win reads as a win', () => {
  test('the result stamp is green for JUGAAD! and red for TRY AGAIN', () => {
    expect(src('main.ts')).toMatch(/class="stamp \$\{ok\?'won':'lost'\}"/)
    const css = ['style.css', 'design.css', 'guide.css', 'bench.css', 'hands.css'].map(src).join('\n')
    const won = css.match(/\.stamp\.won\s*\{[^}]*color:\s*#([0-9a-f]{6})/i)
    expect(won).not.toBeNull()
    const [r, g, b] = [0, 2, 4].map(i => parseInt(won![1].slice(i, i + 2), 16))
    expect(g).toBeGreaterThan(r + 40)
    expect(g).toBeGreaterThan(b + 20)
    expect(css).not.toMatch(/\.stamp\.lost\s*\{[^}]*color/)
  })
})

test('walkthrough tips move to the top of the board while the part toolbar shows, so it never covers them', () => {
  const css = ['style.css', 'design.css', 'guide.css', 'bench.css', 'hands.css'].map(src).join('\n')
  expect(css).toMatch(/#stage:has\(#handle:not\(\[hidden\]\)\)\s*\.tips\s*\{[^}]*top:\s*[0-9.]+%/)
})

describe('walkthrough on the first two puzzles only', () => {
  test('exactly Gali 1 and Gali 2 are guided', () => {
    expect([...GUIDED]).toEqual(['gali1', 'gali2'])
    for (const l of [...levels, ...dailies]) expect(guided(l)).toBe(l.id === 'gali1' || l.id === 'gali2')
  })
  test('every other puzzle with a goal opens with a goal card of about four seconds', () => {
    expect(GOAL_CARD_MS).toBeGreaterThanOrEqual(3000)
    expect(GOAL_CARD_MS).toBeLessThanOrEqual(5000)
    for (const l of [...levels, ...dailies]) expect(goalCard(l)).toBe(!!l.goal && !guided(l))
    expect(goalCard(sandbox)).toBe(false)
  })
  test('no other puzzle shows walkthrough tips', () => {
    for (const l of [...levels, ...dailies]) if (!guided(l)) expect(coach(l, empty())).toBe('')
  })
  // A player drops each part near its faint outline, a little off, in the order the tips ask.
  for (const [dx, dy] of [[0, 0], [9, -7], [-10, 6]]) {
    test(`Gali 1 tips lead to a win when parts land ${dx},${dy} px off the outline`, () => {
      const l = byId('gali1'), e = new Editor(l, empty(), () => {})
      expect(coach(l, e.build)).toBe('Drag the plank here')
      const p = l.solutions.cheap.parts[0]
      e.begin(p.kind); e.move({ x: p.x + dx, y: p.y + dy }, 18); e.drop()
      expect(coach(l, e.build)).toBe('Joined! Press Chalo!\n₹12 plank + ₹2 nail = ₹14')
      expect(cost(e.build)).toBe(cost(l.solutions.cheap))
      expect(play(l, e.build)).toBe('success')
    })
    test(`Gali 2 tips lead to a win when parts land ${dx},${dy} px off the outline`, () => {
      const l = byId('gali2'), e = new Editor(l, empty(), () => {})
      const tips = [coach(l, e.build)]
      for (const p of l.solutions.cheap.parts) {
        e.begin(p.kind); e.move({ x: p.x + dx, y: p.y + dy }, 18); e.drop()
        tips.push(coach(l, e.build))
      }
      expect(tips).toEqual([
        'Drag a plank under the chai',
        'Drag a wheel onto each end of the plank',
        'Now the other cycle wheel',
        `Ready! Press Chalo!\nBuilt for ₹${cost(l.solutions.cheap)}`
      ])
      expect(e.build.joints.map(j => j.kind).sort()).toEqual(['hinge', 'hinge', 'nail'])
      expect(play(l, e.build)).toBe('success')
    })
  }
  test('the tips check what is joined to what, not just how many joins there are', () => {
    const g1 = byId('gali1'), c1 = g1.solutions.cheap
    // The plank nailed to a crate instead of the post is not ready.
    const crate = { id: 'c9', kind: 'crate' as const, x: 800, y: 300, rot: 0 }
    const wrong1: Build = { parts: [...c1.parts, crate], joints: [{ kind: 'nail', a: c1.parts[0].id, ai: 2, b: 'c9', bi: 1 }] }
    expect(coach(g1, wrong1)).toBe('Touch the dots to nail it')
    const g2 = byId('gali2'), c2 = g2.solutions.cheap
    // Wheels hinged but the chai is not joined to the plank, with a stray rope to the goat instead.
    const hinges = c2.joints.filter(j => j.kind === 'hinge')
    const wrong2: Build = { parts: c2.parts, joints: [...hinges, { kind: 'rope', a: 'motor', ai: 0, b: c2.parts[0].id, bi: 1 }] }
    expect(coach(g2, wrong2)).toBe('Line up the dots to join the chai and the plank')
    const noHinge: Build = { parts: c2.parts, joints: c2.joints.filter(j => j.kind !== 'hinge') }
    expect(coach(g2, noHinge)).toBe('Touch each wheel centre to an end of the plank')
    expect(coach(g2, c2)).toBe(`Ready! Press Chalo!\nBuilt for ₹${cost(c2)}`)
  })
  test('a part dropped away from its outline gets the join tip, not a false Ready', () => {
    const l = byId('gali1'), e = new Editor(l, empty(), () => {})
    e.begin('plank'); e.move({ x: 760, y: 120 }, 18); e.drop()
    expect(e.build.joints).toEqual([])
    expect(coach(l, e.build)).toBe('Touch the dots to nail it')
  })
})
