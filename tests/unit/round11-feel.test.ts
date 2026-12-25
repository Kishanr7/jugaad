import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test } from 'vitest'
import { dailies, levels } from '../../src/levels'
import { nearMiss, type NearMiss } from '../../src/nearMiss'
import { notePosition } from '../../src/fx/goalBadge'
import { ACTION_REPLAY, ActionReplay, actionBand, replayWindow, skipOnInput } from '../../src/replayWin'
import { REACTS, reaction, reacts } from '../../src/art/reactions'
import { doorSize, PLACES, spotFor } from '../../src/art/places'
import { Review } from '../../src/review'
import { createRun, initPhysics } from '../../src/sim'
import { HEIGHT, PARTS, WIDTH } from '../../src/parts'
import { missLine } from '../../src/verdict'
import type { Build, Frame, Goal, Level, Part } from '../../src/types'

// Round eleven: the near miss on the board, and the win's action replay.
const src = (f: string) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
const all = [...levels, ...dailies].filter(l => l.goal)
beforeAll(initPhysics)

// A door on a 100 x 80 spot at the middle of the board, and a ladoo (44 x 44) that starts far left.
const door: Goal = { kind: 'deliver', target: 'c', x: 600, y: 300, w: 100, h: 80, place: 'doorway' }
const board = (goal: Goal = door) => ({ goal, fixtures: [{ id: 'c', kind: 'ladoo' as const, x: 100, y: 300, rot: 0 }] })
type Step = [number, number, number?, number?]
// Frames from a path of [x, y, angle°, held] points, ending as a timed-out (or given) failure.
function frames(path: Step[], reason = 'Time’s up. One more tweak?'): Frame[] {
  return path.map(([x, y, a = 0, held = 0], step) => ({
    step, held, impacts: [], poses: { c: { x, y, angle: a * Math.PI / 180 } },
    status: step === path.length - 1 ? 'failure' : 'running',
    reason: step === path.length - 1 ? reason : undefined
  }))
}
const line = (from: [number, number], to: [number, number], n: number): Step[] =>
  Array.from({ length: n + 1 }, (_, i) => [from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n])
const still = (at: [number, number], n: number): Step[] => Array.from({ length: n }, () => [at[0], at[1]])
const why = (path: Step[], goal = door, reason?: string) => nearMiss(board(goal), frames(path, reason), 'ladoo')!

describe('a miss says why, from the recorded frames', () => {
  test('just above the goal box is a finger too high, frozen on that closest frame', () => {
    const path = [...line([100, 150], [600, 232], 40), ...line([600, 232], [420, 232], 20).slice(1), ...still([420, 232], 30)]
    const m = why(path)
    expect(m.why).toBe('high')
    expect(m.note).toBe('a finger too high')
    expect(m.line).toBe('So close! The ladoo was a finger too high.')
    expect(m.step).toBe(40)
    expect(m.pose).toMatchObject({ x: 600, y: 232 })
  })
  test('just under it is a finger too low', () => {
    expect(why([...line([100, 300], [600, 370], 40), ...still([600, 370], 30)]).note).toBe('a finger too low')
  })
  test('crossing the door\'s columns without ever being inside is rolling past it', () => {
    const m = why([...line([100, 400], [900, 400], 60), ...still([900, 400], 30)])
    expect(m.note).toBe('rolled past the door')
    expect(m.line).toBe('The ladoo rolled past the door.')
    // The overshoot no longer reads as "got 87% of the way".
    expect(m.line).not.toMatch(/% of the way/)
  })
  test('crossing far below or high above says under or over', () => {
    expect(why([...line([100, 500], [900, 500], 60), ...still([900, 500], 30)]).note).toBe('rolled under the door')
    expect(why([...line([100, 120], [900, 120], 60), ...still([900, 120], 30)]).note).toBe('flew over the door')
  })
  test('stopping within a finger on either side', () => {
    expect(why([...line([100, 300], [520, 300], 40), ...still([520, 300], 30)]).note).toBe('a finger short of the door')
    const over = [...line([100, 230], [700, 200], 20), ...line([700, 200], [670, 300], 10).slice(1), ...still([670, 300], 30)]
    expect(why(over).note).toBe('a finger past the door')
  })
  test('tipping breaks the carry rule at the angle it reached', () => {
    const carry: Goal = { ...door, kind: 'carry', place: 'stall' }
    const m = why([[100, 300, 0], [120, 300, 20], [140, 300, 41]], carry, 'Chai tipped past 35°. Try a steadier ride!')
    expect(m.note).toBe('tipped at 41°')
    expect(m.line).toBe('The ladoo tipped at 41°. Try a steadier ride!')
    expect(m.step).toBe(2)
  })
  test('stopping well short is falling short, with how far it got', () => {
    const m = why([...line([100, 300], [350, 300], 30), ...still([350, 300], 40)])
    expect(m.note).toBe('fell short')
    expect(m.line).toBe('The ladoo fell short, 56% of the way there.')
  })
  test('still on its way when the clock stops is time running out', () => {
    const m = why(line([100, 300], [450, 300], 60))
    expect(m.note).toBe('time ran out')
    expect(m.line).toBe('Time ran out with the ladoo 78% of the way there.')
  })
  test('a hold that never filled did not stay long enough', () => {
    const hold: Goal = { ...door, holdSteps: 60 }
    const path: Step[] = [...line([100, 300], [600, 300], 20).map(([x, y]) => [x, y] as Step),
      ...Array.from({ length: 30 }, (_, i): Step => [600, 300, 0, i + 1]), ...line([600, 300], [600, 500], 10).slice(1), ...still([600, 500], 20)]
    const m = why(path, hold)
    expect(m.note).toBe("didn't stay long enough")
    expect(m.line).toBe("The ladoo didn't stay long enough. Held for 0.5 s, aim for 1 s.")
    expect(m.step).toBe(50)
  })
  test('barely moving keeps the old words, says which way to push, and freezes where the machine ended up', () => {
    const m = why(still([100, 300], 60))
    expect(m.note).toBe('hardly moved')
    expect(m.line).toBe('The ladoo hardly moved toward the goal. It needs a push right.')
    expect(m.step).toBe(59)
    const way = (path: Step[]) => why(path).line.replace(/.*It needs a /, '')
    expect(way([...line([100, 300], [130, 300], 10), ...still([130, 300], 30)])).toBe('harder push right.')
    expect(way(still([1000, 500], 30))).toBe('push up and left.')
    expect(way(still([600, 560], 30))).toBe('push up.')
    expect(way(still([600, 20], 30))).toBe('push down.')
    // Rolling off the board the wrong way freezes on the last frame with the ladoo still in view.
    const off = why(line([100, 300], [-200, 300], 30))
    expect(off.pose.x).toBe(0)
    expect(off.line).toBe('The ladoo went left. It needs a push right.')
  })
  test('a cargo that travelled says where it went, never "hardly moved", and pushes from where it ended up', () => {
    const fell = why(line([100, 150], [100, 560], 40))
    expect(fell.note).toBe('fell down')
    // It fell from above the door's height, so it needs only a push right, not up as well.
    expect(fell.line).toBe('The ladoo fell down. It needs a push right.')
    // It started below the door and floated above it, so it no longer needs a push up.
    const high = why(line([200, 500], [200, 200], 40))
    expect(high.note).toBe('went too high')
    expect(high.line).toBe('The ladoo went too high. It needs a push right.')
    const far = why(line([100, 300], [220, 300], 40), { ...door, x: 1100 })
    expect(far.line).toBe('The ladoo fell short, 13% of the way there. It needs a harder push right.')
  })
  test('a goal without a drawn place falls back to "the goal", and a win has no miss', () => {
    expect(why([...line([100, 400], [900, 400], 60)], { ...door, place: undefined }).note).toBe('rolled past the goal')
    const won = frames(line([100, 300], [600, 300], 10)); won.at(-1)!.status = 'success'
    expect(nearMiss(board(), won)).toBeUndefined()
    expect(nearMiss({ goal: null, fixtures: [] }, won)).toBeUndefined()
  })
  test('the card\'s sentence always carries the board\'s note', () => {
    const cases: NearMiss[] = []
    for (const l of all.slice(0, 12)) cases.push(...builds(l).map(b => run(l, b).miss).filter((m): m is NearMiss => !!m))
    expect(cases.length).toBeGreaterThan(10)
    for (const m of cases) expect(m.line.toLowerCase()).toContain(m.note.toLowerCase())
  })
})

function builds(l: Level): Build[] {
  const s = l.solutions.cheap
  return [{ parts: [], joints: [] }, { parts: s.parts.map(p => ({ ...p, x: p.x + 60 })), joints: s.joints }, { parts: s.parts, joints: s.joints.slice(1) }]
}
function run(l: Level, b: Build) {
  const r = createRun(l, b), tape = new Review(r)
  let f = r.frame()
  while (f.status === 'running') f = tape.next()
  const cargo = PARTS[l.fixtures.find(p => p.id === l.goal!.target)!.kind].name.toLowerCase()
  const out = { status: f.status, tape, miss: nearMiss(l, tape.all(), cargo) }
  r.free()
  return out
}

describe('real runs, read back from the tape without running the sim again', () => {
  const level = (id: string) => all.find(l => l.id === id)!
  test('an empty Gali 1 drops the ladoo to the street and it rolls on under the thali', () => {
    const l = level('gali1'), { miss, tape } = run(l, { parts: [], joints: [] })
    expect(miss?.note).toBe('rolled under the thali')
    expect(tape.at(miss!.step).poses[l.goal!.target]).toEqual(miss!.pose)
  })
  test('the Chhat 1 brick on an empty board still hardly moved toward the goal', () => {
    const l = level('chhat1'), { miss, tape } = run(l, { parts: [], joints: [] })
    expect(miss?.line).toBe('The brick hardly moved toward the goal. It needs a push up.')
    expect(miss?.line).toContain(missLine(tape.progress(l.goal!), 'brick'))
    expect(miss?.step).toBe(tape.latest)
  })
  test('on real broken builds, "hardly moved" is only pinned to a cargo that stayed near its start', () => {
    const notes = new Set<string>()
    for (const id of ['daily1', 'daily2', 'gali6', 'chhat4']) {
      const l = level(id), start = l.fixtures.find(p => p.id === l.goal!.target)!
      const s = l.solutions.cheap
      for (const b of [...builds(l), ...s.parts.map(d => ({ parts: s.parts.filter(p => p !== d), joints: s.joints.filter(j => j.a !== d.id && j.b !== d.id) }))]) {
        const { miss } = run(l, b)
        if (!miss) continue
        notes.add(miss.note)
        if (miss.why === 'hardly') expect(Math.hypot(miss.pose.x - start.x, miss.pose.y - start.y), id).toBeLessThan(80)
      }
    }
    expect(notes).toContain('hardly moved')
    expect(notes).toContain('fell down')
  })
  test('the Daily 8 tumbler shoved hard tips past the carry rule', () => {
    const l = level('daily8'), s = l.solutions.obvious
    const { miss } = run(l, { parts: s.parts.map(p => ({ ...p, x: p.x - 60 })), joints: s.joints })
    expect(miss?.why).toBe('tipped')
    expect(miss?.note).toMatch(/^tipped at (3[6-9]|[4-9]\d)°$/)
  })
  test('Review.at reads a frame without moving the cursor, and Review.all keeps every frame in order', () => {
    const { tape } = run(level('gali1'), { parts: [], joints: [] })
    const cursor = tape.cursor, every = tape.all()
    expect(tape.at(10).step).toBe(10)
    expect(tape.cursor).toBe(cursor)
    expect(every.map(f => f.step)).toEqual(Array.from({ length: tape.latest - tape.earliest + 1 }, (_, i) => tape.earliest + i))
  })
  test('the analysis never imports the simulation', () => {
    expect(src('nearMiss.ts')).not.toMatch(/from '\.\/sim'/)
    expect(src('fx/miss.ts')).not.toMatch(/sim'/)
  })
})

describe('the board shows the near miss and the card matches it', () => {
  const main = src('main.ts'), stage = src('stage.ts')
  test('the card uses the same reading as the note, after a failed run only', () => {
    expect(main).toMatch(/lastMiss=!ok&&tape\?nearMiss\(level,tape\.all\(\),cargoName\(\)\):undefined/)
    expect(main).toMatch(/const miss=lastMiss\?\.line\?\?/)
    expect(main).toMatch(/if\(!ok&&lastMiss&&!missShown\)showMiss\(lastMiss\)/)
  })
  test('the board freezes on the closest frame and draws the ghost and the note there', () => {
    const show = main.slice(main.indexOf('function showMiss('), main.indexOf('function popStars('))
    expect(show).toMatch(/seek\(m\.step\)/)
    expect(show).toMatch(/stage\.showMiss\(\{kind:cargo\.kind,pose:m\.pose/)
    expect(stage).toMatch(/showMiss\(m\?:MissShow\)\{this\.missMark\.show\(m,reduced\.matches\)/)
  })
  test('the note sits beside the ghost, off the pieces and the outlines', () => {
    const plank = (x: number, y: number): Part => ({ id: 'p', kind: 'plank', x, y, rot: 0 })
    const { w, h } = PARTS.plank, r = 43, hw = 95, hh = 16
    expect(notePosition({ x: 600, y: 300 }, r, hw, hh)).toEqual({ x: 600, y: 300 - r - hh })
    // Gali 1: the ladoo passes just under the plank's outline.
    const at = notePosition({ x: 600, y: 300 }, r, hw, hh, [plank(600, 245)])
    expect(at.x - hw > 600 + w / 2 || Math.abs(at.y - 245) >= hh + h / 2 + 8).toBe(true)
    // At every edge, and with nowhere clear, it stays on the board.
    for (const x of [-20, 20, 600, WIDTH]) for (const y of [-20, 10, 300, HEIGHT]) for (const avoid of [[], [plank(x, y), plank(x, y - 60), plank(x, y + 60)]]) {
      const p = notePosition({ x, y }, r, hw, hh, avoid)
      expect(p.x - hw >= 0 && p.x + hw <= WIDTH && p.y - hh >= 0 && p.y + hh <= HEIGHT, `${x},${y}`).toBe(true)
    }
    expect(main).toMatch(/guided\(level\)\|\|stage\.tracing\?level\.solutions\.cheap\.parts:\[\]/)
  })
  test('the next edit or the next run clears it', () => {
    expect(main).toMatch(/if\(what!=='view' && !replay\)\{\n\s*stage\.showMiss\(\)/)
    const chalo = main.slice(main.indexOf('async function chalo('), main.indexOf('function payoff('))
    expect(chalo).toMatch(/stage\.showMiss\(\)\n\s*run=createRun/)
  })
  test('calm and flat: no blur, glow or shadow, and no inline style attributes', () => {
    for (const f of ['fx/miss.ts', 'fx/reaction.ts', 'art/reactions.ts', 'replayWin.ts', 'nearMiss.ts', 'feel.css']) {
      const code = src(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
      expect(code, f).not.toMatch(/blur|glow|shadow|\.filters\b|filter\s*:|style=/i)
    }
  })
})

describe('the action replay after a win', () => {
  const main = src('main.ts')
  test('it replays the last 0.7 s at 0.4×, or the whole run when it was shorter', () => {
    expect(ACTION_REPLAY).toMatchObject({ seconds: .7, rate: .4 })
    expect(replayWindow(0, 300)).toEqual({ from: 258, to: 300 })
    expect(replayWindow(270, 300)).toEqual({ from: 270, to: 300 })
  })
  test('a beat on the finished board, then the recorded frames at 0.4×, then a hold for the reaction', () => {
    const r = new ActionReplay(258, 300)
    expect(r.rollMs).toBeCloseTo(1750)
    expect(r.state).toMatchObject({ step: 300, rolling: false, reaction: 0, done: false })
    expect(r.advance(ACTION_REPLAY.lead)).toMatchObject({ step: 258, rolling: true, reaction: 0 })
    // One real second at 0.4× is 24 sim steps.
    expect(r.advance(1000).step).toBe(282)
    let last = 0
    for (let t = 0; t < 2000; t += 50) {
      const s = r.advance(50)
      expect(s.reaction).toBeGreaterThanOrEqual(last)
      last = s.reaction
    }
    expect(r.state).toMatchObject({ step: 300, reaction: 1, done: true })
  })
  test('it starts only on a win, never under reduced motion, and the e2e build needs ?actionreplay=1', () => {
    expect(main).toMatch(/const actionReplayAllowed=import\.meta\.env\.MODE!=='e2e'\|\|new URLSearchParams\(location\.search\)\.get\('actionreplay'\)==='1'/)
    expect(main).toMatch(/if\(ok&&tape&&actionReplayAllowed&&!motion\.matches\)\{/)
    // While it plays, the stamp waits; its end or a skip brings the stamp on.
    expect(main).toMatch(/cutaway=\{play:new ActionReplay\(from,to\),band:actionBand\(el\('stage'\),level\.goal!\.y<HEIGHT\/2\)\};resultAt=Infinity/)
    expect(main).toMatch(/skipOnInput\(\(\)=>!!cutaway,\(\)=>endCutaway\(true\)\)/)
  })
  test('it only draws: no stars, tries, saves or run changes while it plays', () => {
    const roll = main.slice(main.indexOf('function rollCutaway('), main.indexOf('skipOnInput('))
    expect(roll).not.toMatch(/persist|book\.|win\(|score\(|tape\.next|tape\.seek|seek\(|run\.step/)
    expect(roll).toMatch(/stage\.sync\(editor,tape\.at\(s\.step\)\)/)
  })
  test('a tap or a key skips it, swallowing the tap\'s click; Tab and shortcuts pass', () => {
    const target = new EventTarget() as unknown as Window
    let active = true, skips = 0
    skipOnInput(() => active, () => { skips++; active = false }, target)
    const tap = new Event('pointerdown', { cancelable: true })
    target.dispatchEvent(tap)
    expect(skips).toBe(1)
    expect(tap.defaultPrevented).toBe(true)
    const click = new Event('click', { cancelable: true })
    target.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
    active = true
    const tab = Object.assign(new Event('keydown', { cancelable: true }), { key: 'Tab' })
    target.dispatchEvent(tab)
    expect(skips).toBe(1)
    const reload = Object.assign(new Event('keydown', { cancelable: true }), { key: 'r', ctrlKey: true })
    target.dispatchEvent(reload)
    expect(skips).toBe(1)
    const space = Object.assign(new Event('keydown', { cancelable: true }), { key: ' ' })
    target.dispatchEvent(space)
    expect(skips).toBe(2)
    expect(space.defaultPrevented).toBe(true)
    // Idle, nothing is taken.
    const later = new Event('pointerdown', { cancelable: true })
    target.dispatchEvent(later)
    expect(later.defaultPrevented).toBe(false)
  })
  test('the band is a flat status line that waits hidden until the frames roll', () => {
    type Node = { id?: string, hidden?: boolean, textContent?: string, children: Node[], attrs: Record<string, string>, classes: Set<string> }
    const make = (): Node & Record<string, unknown> => {
      const n: Node & Record<string, unknown> = { children: [], attrs: {}, classes: new Set() }
      n.setAttribute = (k: string, v: string) => { n.attrs[k] = v }
      n.append = (...c: Node[]) => { n.children.push(...c) }
      n.remove = () => { n.removed = true }
      n.classList = { add: (c: string) => n.classes.add(c) }
      return n
    }
    const g = globalThis as Record<string, unknown>, before = g.document
    g.document = { createElement: make }
    try {
      const host = make()
      const band = actionBand(host as unknown as HTMLElement)
      const el = host.children[0] as Node & Record<string, unknown>
      expect(el.id).toBe('action-replay')
      expect(el.attrs.role).toBe('status')
      expect(el.hidden).toBe(true)
      expect(el.children.map(c => c.textContent)).toEqual(['Action replay', '0.4×', 'Tap to skip'])
      band.show()
      expect(el.hidden).toBe(false)
      expect(el.classes.has('in')).toBe(true)
      expect(el.classes.has('low')).toBe(false)
      actionBand(host as unknown as HTMLElement, true)
      expect(host.children[1].classes.has('low')).toBe(true)
      band.remove()
      expect(el.removed).toBe(true)
    } finally { g.document = before }
    const css = src('feel.css')
    expect(css).toMatch(/#action-replay\{position:absolute/)
    expect(css).toMatch(/prefers-reduced-motion:reduce\)\{#action-replay\.in\{animation:none\}/)
  })
})

describe('the destination reacts during the replay', () => {
  test('a simple reaction for the door, the hand, the bell, the hoop, the switch, the tempo and the stall; none for the rest', () => {
    expect(new Set(REACTS)).toEqual(new Set(['doorway', 'hand', 'bell', 'hoop', 'switch', 'tempo', 'stall']))
    for (const p of PLACES) expect(reacts(p)).toBe(REACTS.includes(p))
    expect(reacts(undefined)).toBe(false)
    const spot = spotFor(door, 44)
    for (const p of ['thali', 'window', 'stumps', 'cat', 'bed'] as const) expect(reaction(p, spot, 1)).toEqual([])
  })
  test('the door swings shut across its opening and stays shut', () => {
    const spot = spotFor(door, 44), { w } = doorSize(spot)
    expect(reaction('doorway', spot, 0)).toEqual([])
    const shut = reaction('doorway', spot, 1)[0]
    expect(shut.d).toBe('poly')
    const xs = (shut as { pts: number[] }).pts.filter((_, i) => i % 2 === 0)
    expect(Math.min(...xs)).toBeCloseTo(-w / 2 + 3)
    expect(Math.max(...xs)).toBeCloseTo(w / 2 - 4)
    // A left-facing door hinges on the other side.
    const left = reaction('doorway', { ...spot, side: 'left' }, 1)[0] as { pts: number[] }
    expect(Math.max(...left.pts.filter((_, i) => i % 2 === 0))).toBeCloseTo(w / 2 - 3)
  })
  test('the door waits open while the cargo is still outside it', () => {
    const shuts = (id: string) => {
      const l = all.find(l => l.id === id)!, g = l.goal!, r = createRun(l, l.solutions.cheap)
      let f = r.frame()
      while (f.status === 'running') f = r.step()
      r.free()
      const spot = spotFor(g, PARTS[l.fixtures.find(p => p.id === g.target)!.kind].h)
      return reaction('doorway', spot, 1, true, f.poses[g.target].x - g.x - spot.shift).length > 0
    }
    expect(shuts('chhat2')).toBe(false)
    expect(shuts('gali4')).toBe(true)
    expect(src('main.ts')).toMatch(/if\(ok\)\{stage\.landed\(f\.poses\[level\.goal!\.target\]\.x\)/)
  })
  test('the hand beckons and opens again, so it never closes on nothing', () => {
    const spot = spotFor(door, 44)
    const tip = (t: number) => { const f = reaction('hand', spot, t)[1] as { pts: number[] }; return f.pts.at(-1)! }
    for (const t of [0, .5, 1]) expect(reaction('hand', spot, t)).toEqual([])
    expect(tip(.25)).toBeLessThan(tip(.1))
    expect(tip(.75)).toBeCloseTo(tip(.25))
  })
  test('every drawn destination in the game gives finite marks at any moment, and a still pose for reduced motion', () => {
    for (const l of all) {
      const g = l.goal!
      if (!reacts(g.place)) continue
      const spot = spotFor(g, PARTS[l.fixtures.find(p => p.id === g.target)!.kind].h)
      for (const t of [0, .25, .5, .75, 1]) for (const m of reaction(g.place, spot, t)) {
        expect(Object.values(m).filter(v => typeof v === 'number').every(Number.isFinite), l.id).toBe(true)
        if ('pts' in m) expect(m.pts.every(Number.isFinite), l.id).toBe(true)
      }
      expect(reaction(g.place, spot, .1, true).length, l.id).toBeGreaterThan(0)
      expect(reaction(g.place, spot, .1, true)).toEqual(reaction(g.place, spot, .9, true))
    }
  })
  test('without the replay (reduced motion, or the e2e build) a win shows the still reaction at once', () => {
    expect(src('main.ts')).toMatch(/if\(ok&&!cutaway\)stage\.react\(1,true\)/)
  })
})
