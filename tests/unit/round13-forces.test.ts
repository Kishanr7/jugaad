import { readFileSync } from 'node:fs'
import { afterEach, beforeAll, describe, expect, test } from 'vitest'
import { createRun, initPhysics } from '../../src/sim'
import { dailies, levels } from '../../src/levels'
import { PARTS } from '../../src/parts'
import { Review } from '../../src/review'
import { score } from '../../src/progress'
import { blowing, falloff, FAN, fanZone, halfWidth, pushAt, streaks, STREAKS, windMarks } from '../../src/fx/wind'
import { TILT, TILT_COLOURS, tiltMarks, tiltState } from '../../src/fx/tilt'
import { HOLD, holdClock, holdMarks, holds, holdShare, HoldTracker } from '../../src/fx/hold'
import { goalGap, keepOutcome, SETTLE, SettleBeat, SlowMo } from '../../src/settle'
import type { Mark } from '../../src/art/reactions'
import type { Build, Fixture, Frame, Goal, Level, Part, Run } from '../../src/types'

// Round thirteen: the physics made readable while it runs. Everything here is drawing; these
// tests pin the drawing to the simulation and prove the simulation never notices it.
const src = (f: string) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
const empty: Build = { parts: [], joints: [] }
const board: Level = {
  id: 'r13', title: '', task: '', world: 'Gali', budget: 999, stock: {}, goal: null, limit: 600,
  power: true, fixtures: [], platforms: [], solutions: { obvious: empty, cheap: empty },
}
const open: Run[] = []
const run = (l: Level, b: Build = empty) => { const r = createRun(l, b); open.push(r); return r }
beforeAll(initPhysics)
afterEach(() => { for (const r of open.splice(0)) r.free() })
const NOTCH = Math.PI / 12
const lines = (m: Mark[]) => m.filter((x): x is Extract<Mark, { d: 'line' }> => x.d === 'line')

describe('wind streaks sit in the fan\'s real push zone', () => {
  test('the drawn zone uses blow()\'s own numbers', () => {
    const sim = src('sim/index.ts')
    const blow = sim.slice(sim.indexOf('function blow('), sim.indexOf('function updateForces('))
    expect(FAN).toEqual({ reach: 520, halfWidth: 46, spread: .35 })
    expect(blow).toMatch(/const halfWidth = 46 \+ \.35 \* reach/)
    expect(blow).toMatch(/reach <= 0 \|\| reach >= 520 \|\| side < -halfWidth \|\| side > halfWidth/)
    expect(blow).toMatch(/24 \* \(1 - reach \/ 520\)/)
  })

  // One step with the fan on against one with it off: the difference is the fan's push alone.
  function push(fan: Fixture, at: { x: number, y: number }) {
    const marble: Fixture = { id: 'm', kind: 'marble', x: at.x, y: at.y, rot: 0 }
    const one = (power: boolean) => run({ ...board, power, fixtures: [fan, marble] }).step().poses.m
    const on = one(true), off = one(false)
    return { x: on.x - off.x, y: on.y - off.y }
  }
  const full = 24 / 60 / PARTS.marble.mass / 60 * 60 // px moved in one step at full push
  const fans: Fixture[] = [
    { id: 'f', kind: 'fan', x: 200, y: 260, rot: 0, fixed: true },
    { id: 'f', kind: 'fan', x: 1000, y: 260, rot: 0, fixed: true, flip: true },
    { id: 'f', kind: 'fan', x: 200, y: 80, rot: 3, fixed: true },
    { id: 'f', kind: 'fan', x: 600, y: 20, rot: 6, fixed: true },
    { id: 'f', kind: 'fan', x: 1000, y: 120, rot: 21, fixed: true, flip: true },
  ]
  test.each(fans.map(f => [`rot ${f.rot}${f.flip ? ' flipped' : ''}`, f] as const))('%s: pushed exactly where the streaks say, by the falloff', (_, fan) => {
    const z = fanZone({ x: fan.x, y: fan.y, angle: fan.rot * NOTCH }, fan.flip)
    for (const reach of [70, 200, 380, 505, 535]) for (const across of [0, .6, .92, 1.1]) {
      const side = across * halfWidth(reach)
      const at = { x: z.x + z.dx * reach + z.nx * side, y: z.y + z.dy * reach + z.ny * side }
      if (at.x < 30 || at.x > 1170 || at.y < 30 || at.y > 520) continue
      const d = push(fan, at), drawn = pushAt(z, at)
      const label = `reach ${reach}, across ${across}`
      if (!drawn) { expect(Math.hypot(d.x, d.y), label).toBeLessThan(1e-6); continue }
      // Along the drawn push direction, scaled by the drawn falloff.
      expect((d.x * z.dx + d.y * z.dy) / full, label).toBeCloseTo(drawn, 3)
      expect(Math.abs(d.x * z.nx + d.y * z.ny) / full, label).toBeLessThan(1e-3)
    }
  })

  const z = fanZone({ x: 200, y: 260, angle: 0 })
  const moving = { step: 40, running: true, reduced: false, low: false }
  test('every streak lies inside the zone and stops at the cutoff', () => {
    for (const step of [0, 13, 40, 77, 129, 400]) for (const low of [false, true]) {
      const marks = streaks(z, { ...moving, step, low })
      for (const m of lines(marks)) for (let i = 0; i < m.pts.length; i += 2) {
        const p = { x: m.pts[i], y: m.pts[i + 1] }, reach = p.x - z.x
        expect(reach).toBeGreaterThan(0)
        expect(reach).toBeLessThanOrEqual(FAN.reach)
        expect(Math.abs(p.y - z.y)).toBeLessThanOrEqual(halfWidth(reach) + 1e-9)
      }
      // The far edge is marked with dots at the real cutoff, across the real width there.
      const dots = marks.filter(m => m.d === 'oval') as Extract<Mark, { d: 'oval' }>[]
      expect(dots.length).toBe(low ? 7 : 13)
      for (const d of dots) expect(d.x - z.x).toBeCloseTo(FAN.reach)
      expect(Math.max(...dots.map(d => d.y)) - z.y).toBeCloseTo(halfWidth(FAN.reach))
    }
  })
  test('streaks fade with the falloff and keep a faint floor right to the end', () => {
    const marks = lines(streaks(z, moving)).filter(m => m.width < 3)
    const byReach = marks.map(m => ({ head: m.pts[2] - z.x, alpha: m.alpha! })).filter(s => s.head > STREAKS.start + 40).sort((a, b) => a.head - b.head)
    expect(byReach.length).toBeGreaterThan(4)
    for (let i = 1; i < byReach.length; i++) expect(byReach[i].alpha).toBeLessThanOrEqual(byReach[i - 1].alpha + 1e-9)
    for (const s of byReach) expect(s.alpha).toBeCloseTo(STREAKS.floor + STREAKS.strong * falloff(s.head))
    expect(falloff(0)).toBe(0); expect(falloff(1)).toBeCloseTo(1, 2); expect(falloff(FAN.reach)).toBe(0)
  })
  test('they travel in the push direction while running, and stand still under reduced motion and while building', () => {
    const heads = (step: number, o = moving) => lines(streaks(z, { ...o, step })).filter(m => m.width < 3).map(m => m.pts[2])
    const a = heads(40), b = heads(42)
    expect(a.length).toBe(b.length)
    expect(b.filter((x, i) => x > a[i]).length).toBeGreaterThan(b.length * .7)
    // Flipped, they travel the other way.
    const f = fanZone({ x: 1000, y: 260, angle: 0 }, true)
    const l = lines(streaks(f, moving)).filter(m => m.width < 3)
    expect(l.every(m => m.pts[2] < m.pts[0])).toBe(true)
    for (const o of [{ ...moving, reduced: true }, { ...moving, running: false }]) expect(heads(0, o)).toEqual(heads(90, o))
    const built = lines(streaks(z, { ...moving, running: false })).map(m => m.alpha!)
    expect(Math.max(...built)).toBeLessThanOrEqual(STREAKS.building * (STREAKS.floor + STREAKS.strong) + 1e-9)
  })
  test('only active fans blow: always on, after powerAfter while running, faintly while building', () => {
    const fan: Part = { id: 'f', kind: 'fan', x: 200, y: 260, rot: 0 }
    const frame = (step: number): Frame => ({ step, poses: { f: { x: 200, y: 260, angle: 0 } }, status: 'running', held: 0, impacts: [] })
    expect(windMarks({ ...board, power: false }, [fan], frame(10), false, false)).toEqual([])
    expect(windMarks({ ...board, power: false }, [fan], undefined, false, false)).toEqual([])
    const later = { ...board, power: false, powerAfter: 60 }
    expect(windMarks(later, [fan], frame(59), false, false)).toEqual([])
    expect(windMarks(later, [fan], frame(60), false, false).length).toBeGreaterThan(0)
    expect(windMarks(later, [fan], undefined, false, false).length).toBeGreaterThan(0)
    expect(blowing(board, 0, true)).toBe(true)
    expect(windMarks(board, [{ ...fan, kind: 'brick' }], frame(10), false, false)).toEqual([])
    // A fan that turns with its cart draws from its pose, snapped the way the sim reads it.
    const turned = windMarks(board, [fan], { ...frame(10), poses: { f: { x: 200, y: 260, angle: Math.PI / 2 - .1 } } }, true, false)
    const dots = turned.filter(m => m.d === 'oval') as Extract<Mark, { d: 'oval' }>[]
    for (const d of dots) expect(d.y - 260).toBeCloseTo(FAN.reach)
  })
  test('the stage draws the push under the parts and the gauge and ring over them, and the old sketch is gone', () => {
    const stage = src('stage.ts')
    expect(stage).toMatch(/this\.forces\.under,this\.motion\.layer,this\.props,this\.reaction\.layer,this\.forces\.over/)
    expect(stage).toMatch(/this\.forces\.sync\(e\.level,list,frame,reduced\.matches,this\.low\)/)
    expect(src('fx/motion.ts')).not.toMatch(/this\.line\('breeze',s\.x/)
  })
})

describe('the tilt gauge on carry cargo', () => {
  test('amber from 25°, red from 31°, failure past the sim\'s 35°', () => {
    expect(src('sim/index.ts')).toMatch(/const MAX_TILT = TURN \* 35 \/ 360/)
    expect(TILT).toMatchObject({ limit: 35, amber: 25, red: 31 })
    const at = (deg: number) => tiltState(deg * Math.PI / 180)
    expect(at(0).level).toBe('steady')
    expect(at(24.9).level).toBe('steady')
    expect(at(25).level).toBe('amber')
    expect(at(-30.9).level).toBe('amber')
    expect(at(31).level).toBe('red')
    expect(at(-35).level).toBe('red')
    expect(at(35).over).toBe(false)
    expect(at(35.1).over).toBe(true)
    expect(at(17.5).share).toBeCloseTo(.5)
  })
  test('the limit it draws is the one the run fails at', () => {
    const goal: Goal = { kind: 'carry', target: 'c', x: 1000, y: 300, w: 100, h: 80 }
    const tipped = (rot: number) => run({ ...board, power: false, goal, fixtures: [{ id: 'c', kind: 'chai', x: 300, y: 200, rot }] }).step()
    expect(tipped(2).status).toBe('running') // 30°: amber on the gauge, still alive
    expect(tiltState(2 * NOTCH).level).toBe('amber')
    expect(tipped(3).status).toBe('failure') // 45°: past the limit
    expect(tiltState(3 * NOTCH).over).toBe(true)
  })
  test('the needle takes the warning colour; chai sloshes at the low lip, a brick does not', () => {
    const pose = (deg: number) => ({ x: 400, y: 300, angle: deg * Math.PI / 180 })
    const needle = (m: Mark[]) => lines(m).at(-1)!.stroke
    expect(needle(tiltMarks('chai', pose(5), 0, false))).toBe(TILT_COLOURS.steady)
    expect(needle(tiltMarks('chai', pose(27), 0, false))).toBe(TILT_COLOURS.amber)
    expect(needle(tiltMarks('chai', pose(-33), 0, false))).toBe(TILT_COLOURS.red)
    const drops = (kind: Part['kind'], deg: number) => tiltMarks(kind, pose(deg), 4, false).filter(m => m.d === 'oval').length - 1
    expect(drops('chai', 5)).toBe(0)
    expect(drops('chai', 27)).toBe(1)
    expect(drops('chai', 33)).toBe(2)
    expect(drops('brick', 33)).toBe(0)
    // Leaning right, the tea spills on the right.
    const right = tiltMarks('chai', pose(30), 4, false).filter(m => m.d === 'oval').slice(1) as Extract<Mark, { d: 'oval' }>[]
    expect(right.every(d => d.x > 400)).toBe(true)
    // The gauge sits above the cargo, clear of it at any angle.
    const { w, h } = PARTS.chai
    for (const deg of [0, 30, -34]) {
      const arcs = tiltMarks('chai', pose(deg), 0, false).filter(m => m.d === 'arc') as Extract<Mark, { d: 'arc' }>[]
      for (const a of arcs) expect(a.y + a.r).toBeLessThanOrEqual(300 - Math.hypot(w, h) / 2 + TILT.radius)
      expect(arcs[0].y).toBeLessThan(300 - Math.hypot(w, h) / 2)
    }
    // Too near the top of the board, it hangs below the cargo instead, still clear of it.
    const low = (tiltMarks('chai', { x: 400, y: 30, angle: 0 }, 0, false).filter(m => m.d === 'arc') as Extract<Mark, { d: 'arc' }>[])[0]
    expect(low.y - low.r).toBeGreaterThanOrEqual(30 + Math.hypot(w, h) / 2)
    // With a hold ring round the cargo, the gauge's pivot stays clear outside the ring.
    const ring = (holdMarks('chai', pose(0), { share: .5 })[0] as Extract<Mark, { d: 'arc' }>)
    const pivot = (tiltMarks('chai', pose(0), 0, false, true).filter(m => m.d === 'oval')[0] as Extract<Mark, { d: 'oval' }>)
    expect(ring.y - pivot.y - pivot.ry).toBeGreaterThan(ring.r + ring.width / 2)
    expect(tiltMarks('chai', pose(10), 0, true)).toEqual(tiltMarks('chai', pose(10), 99, true))
  })
})

describe('the hold ring', () => {
  const goal: Goal = { kind: 'hold', target: 'c', x: 600, y: 300, w: 120, h: 90, holdSteps: 60 }
  test('fills from frame.held over holdSteps, the same share as the badge bar', () => {
    expect(holds(goal)).toBe(true)
    expect(holds({ ...goal, holdSteps: 1 })).toBe(false)
    expect(holds({ ...goal, holdSteps: undefined })).toBe(false)
    expect(holdShare(0, 60)).toBe(0)
    expect(holdShare(15, 60)).toBe(.25)
    expect(holdShare(90, 60)).toBe(1)
    expect(src('fx/goal.ts')).toMatch(/this\.fill\.width=72\*holdShare\(frame\?\.held\|\|0,this\.g\.holdSteps\)/)
    const pose = { x: 600, y: 300, angle: 0 }
    expect(holdMarks('tiffin', pose, { share: 0 })).toEqual([])
    const fill = holdMarks('tiffin', pose, { share: .25 }).at(-1) as Extract<Mark, { d: 'arc' }>
    expect(fill.to - fill.from).toBeCloseTo(Math.PI / 2)
    expect((holdMarks('tiffin', pose, { share: 1 }).at(-1) as Extract<Mark, { d: 'arc' }>).stroke).toBe('#087269')
  })
  // Rasoi 4, 6 and 8 are won in the first step on the spot, and their clock read "Hold 0.0 / 0.016666666666666666 s".
  test('the clock counts a hold only on the puzzles that have one, in readable seconds', () => {
    const shown: Record<string, string> = {}
    for (const l of [...levels, ...dailies]) {
      const text = holdClock(l.goal, 0)
      expect(text, l.id).toMatch(/^( · Hold 0\.0 \/ \d(\.5)? s)?$/)
      expect(!!text, l.id).toBe((l.goal!.holdSteps ?? 1) > 1)
      if (text) shown[l.id] = text
    }
    expect(levels.map(l => l.id).filter(id => shown[id])).toEqual(['gali4', 'gali7', 'chhat5', 'rasoi1', 'rasoi5', 'rasoi7'])
    expect(shown.rasoi1).toBe(' · Hold 0.0 / 1 s')
    expect(holdClock(levels.find(l => l.id === 'chhat5')!.goal, 90)).toBe(' · Hold 1.5 / 2.5 s')
    expect(holdClock(null, 0)).toBe('')
    expect(src('main.ts')).toMatch(/s left`:.*\+holdClock\(level\.goal,f\.held\)/)
  })
  test('a hold that breaks shows red for a moment, then the ring is empty again', () => {
    const t = new HoldTracker()
    for (let s = 1; s <= 30; s++) expect(t.update(s, s, 60).share).toBeCloseTo(s / 60)
    const broke = t.update(31, 0, 60)
    expect(broke.share).toBe(0)
    expect(broke.broken).toEqual({ share: .5, fade: 1 })
    // Drawing the same frame again keeps it; it fades by sim step.
    expect(t.update(31, 0, 60).broken?.fade).toBe(1)
    for (let s = 32; s < 31 + HOLD.breakSteps / 2; s++) t.update(s, 0, 60)
    expect(t.update(31 + HOLD.breakSteps / 2, 0, 60).broken?.fade).toBeCloseTo(.5)
    for (let s = 32 + HOLD.breakSteps / 2; s < 31 + HOLD.breakSteps; s++) t.update(s, 0, 60)
    expect(t.update(31 + HOLD.breakSteps, 0, 60).broken).toBeUndefined()
    // A jump ahead (a skip or a scrub) drops the red at once.
    const j = new HoldTracker()
    j.update(1, 20, 60); j.update(2, 0, 60)
    expect(j.update(40, 0, 60).broken).toBeUndefined()
    // Scrubbing back to a held frame shows that frame's share, with no stale red.
    const u = new HoldTracker()
    u.update(10, 10, 60); u.update(11, 0, 60)
    expect(u.update(5, 5, 60)).toEqual({ share: 5 / 60, broken: undefined })
    expect(holdMarks('tiffin', { x: 0, y: 0, angle: 0 }, broke).some(m => m.d === 'arc' && m.stroke === '#e0442a')).toBe(true)
  })
})

// Every puzzle whose cheap answer wins, for the settle and slow-motion checks.
const all = [...levels, ...dailies].filter(l => l.goal)
type Win = { level: Level, frames: Frame[], hash: string, step: number }
const hash = (frames: Frame[]) => {
  let h = 0
  for (const c of JSON.stringify(frames.map(f => [f.step, f.status, f.held, f.poses]))) h = (h * 31 + c.charCodeAt(0)) | 0
  return h.toString(16)
}
function play(l: Level, wrap: boolean) {
  const inner = run(l, l.solutions.cheap)
  const r = wrap ? keepOutcome(inner) : inner
  const tape = new Review(r)
  while (tape.view.status === 'running' && tape.view.step < l.limit + 5) tape.next()
  return { r, tape }
}

describe('the settle beat after a win', () => {
  test('settle frames never change the verdict, the stars, the tape or its hash', () => {
    let wins = 0, settled = 0
    for (const l of all) {
      const plain = play(l, false), kept = play(l, true)
      const win = kept.tape.view
      expect(win.status, l.id).toBe(plain.tape.view.status)
      if (win.status !== 'success') continue
      wins++
      const before = { hash: hash(kept.tape.all()), latest: kept.tape.latest, stars: score(l, l.solutions.cheap) }
      const r = kept.r as ReturnType<typeof keepOutcome>
      const extra: Frame[] = []
      for (let i = 0; i < SETTLE.steps + 5; i++) { const f = r.settle(); if (f) extra.push(f) }
      expect(extra.length, l.id).toBe(SETTLE.steps)
      if (extra.length) settled++
      // The outcome stays the frame that ended the run: same object, same step, still a win.
      expect(r.frame(), l.id).toBe(win)
      expect(r.step(), l.id).toBe(win)
      expect(kept.tape.next(), l.id).toBe(win)
      expect(kept.tape.latest, l.id).toBe(before.latest)
      expect(hash(kept.tape.all()), l.id).toBe(before.hash)
      expect(hash(kept.tape.all()), l.id).toBe(hash(plain.tape.all()))
      expect(score(l, l.solutions.cheap), l.id).toEqual(before.stars)
      // The beat is the same world carried on, step for step, as an unwrapped run would go.
      const raw = plain.r
      for (const f of extra.slice(0, 5)) expect(raw.step().poses, l.id).toEqual(f.poses)
      expect(extra[0].step).toBe(win.step + 1)
    }
    expect(wins).toBeGreaterThan(30)
    expect(settled).toBe(wins)
  })
  test('a lost run has no beat', () => {
    const l = all.find(l => l.id === 'gali1')!
    const r = keepOutcome(run(l))
    const tape = new Review(r)
    while (tape.view.status === 'running') tape.next()
    expect(tape.view.status).toBe('failure')
    expect(r.settle()).toBeUndefined()
  })
  test('the beat plays about a second at most, stops once the cargo rests or leaves the box, then holds', () => {
    const goal: Goal = { kind: 'deliver', target: 'c', x: 600, y: 300, w: 100, h: 100 }
    const at = (step: number, x: number): Frame => ({ step, status: 'success', held: 1, impacts: [], poses: { c: { x, y: 300, angle: 0 } } })
    // Rolling to a stop inside the box.
    let s = 0, x = 560
    const rolling = new SettleBeat(() => (x += Math.max(0, 6 - s++ * .5), at(100 + s, x)), goal, at(100, 560))
    let ms = 0
    while (!rolling.done && ms < 5000) { rolling.advance(1000 / 60); ms += 1000 / 60 }
    expect(rolling.done).toBe(true)
    expect(ms).toBeLessThanOrEqual(SETTLE.steps / 60 * 1000 + SETTLE.hold + 50)
    expect(rolling.frames.length).toBeLessThan(SETTLE.steps)
    expect(rolling.shown.poses.c.x).toBeLessThanOrEqual(650)
    // Bouncing back out: the last frame drawn is still in the box.
    let y = 0
    const out = new SettleBeat(() => at(200 + ++y, 600 + y * 12), goal, at(200, 600))
    for (let i = 0; i < 30; i++) out.advance(1000 / 60)
    expect(Math.abs(out.shown.poses.c.x - 600)).toBeLessThanOrEqual(50)
    expect(out.frames.length).toBe(4)
  })
  test('main only draws the beat: no tape, save, stars or tries, and reduced motion and e2e skip it', () => {
    const main = src('main.ts')
    expect(main).toMatch(/const settleAllowed=import\.meta\.env\.MODE!=='e2e'\|\|new URLSearchParams\(location\.search\)\.get\('settle'\)==='1'/)
    expect(main).toMatch(/if\(ok&&outcome&&settleAllowed&&!motion\.matches\)\{settle=new SettleBeat\(\(\)=>outcome\?\.settle\(\),level\.goal!,f\);resultAt=Infinity\}/)
    const roll = main.slice(main.indexOf('function rollSettle('), main.indexOf('skipOnInput(()=>!!settle'))
    expect(roll).not.toMatch(/persist|book\.|win\(|score\(|tape\.|seek\(|timer\(/)
    expect(roll).toMatch(/stage\.sync\(editor,run\.frame\(\)\)/)
    // A tap skips it; ending the replay or leaving ends it too.
    expect(main).toMatch(/skipOnInput\(\(\)=>!!settle&&!cutaway,endSettle\)/)
    expect(main).toMatch(/function endCutaway\(reveal:boolean\)\{\n\s*settle=undefined/)
    expect(main).toMatch(/run=createRun\(level,editor\.build,wind\)\n\s*run=outcome=keepOutcome\(run\)\n\s*tape=new Review\(run\)/)
    // The tries are still counted once, at Chalo!.
    expect(main.match(/book\.tries\[key\]=/g)?.length).toBe(1)
  })
})

describe('slow motion near the goal', () => {
  // The main loop's own pacing, driven at a steady 60 Hz display.
  function watch(l: Level, allowed: boolean) {
    const r = run(l, l.solutions.cheap), tape = new Review(r), slow = new SlowMo()
    const dt = 1000 / 60, seen: Frame[] = []
    let acc = 0, ms = 0, lowest = 1
    while (tape.view.status === 'running' && ms < 120000) {
      const rate = slow.update(l, tape.view, tape.at(tape.view.step - 3), dt, allowed)
      lowest = Math.min(lowest, rate)
      const quantum = 1000 / 60 / rate
      acc = Math.min(acc + dt, quantum * 4)
      while (acc >= quantum - .0001 && tape.view.status === 'running') { acc -= quantum; seen.push(tape.next()) }
      ms += dt
    }
    return { seen, ms, lowest, spent: slow.spent }
  }
  test('only the display timing changes: the same frames, the same verdict, just shown slower', () => {
    let slowed = 0
    for (const id of ['gali1', 'gali3', 'shuru1', 'chhat2', 'rasoi2']) {
      const l = all.find(l => l.id === id)
      if (!l) continue
      const fast = watch(l, false), slow = watch(l, true)
      expect(hash(slow.seen), id).toBe(hash(fast.seen))
      expect(slow.seen.at(-1)!.status, id).toBe(fast.seen.at(-1)!.status)
      expect(slow.ms, id).toBeGreaterThanOrEqual(fast.ms)
      expect(slow.spent, id).toBeLessThanOrEqual(SETTLE.budget + 10)
      // At most the budget's worth of steps shown at half speed: one extra frame time each.
      expect(slow.ms - fast.ms, id).toBeLessThanOrEqual((SETTLE.budget + 12) * 1000 / 60)
      if (slow.lowest <= SETTLE.rate + .01) slowed++
      expect(fast.lowest).toBe(1)
    }
    expect(slowed).toBeGreaterThan(0)
  })
  test('half speed only within 60 px of the goal box, only while the cargo moves, and never after the end', () => {
    const goal: Goal = { kind: 'hold', target: 'c', x: 600, y: 300, w: 100, h: 100, holdSteps: 60 }
    const l = { ...board, goal }
    const at = (step: number, x: number, status: Frame['status'] = 'running'): Frame => ({ step, status, held: 0, impacts: [], poses: { c: { x, y: 300, angle: 0 } } })
    const m = new SlowMo()
    expect(goalGap(goal, { x: 700, y: 300 })).toBe(50)
    expect(m.target(l, at(10, 700), at(7, 690))).toBe(SETTLE.rate)
    expect(m.target(l, at(10, 720), at(7, 710))).toBe(1) // 70 px away
    expect(m.target(l, at(10, 600), at(7, 600))).toBe(1) // held still in the box
    expect(m.target(l, at(10, 700, 'success'), at(7, 690))).toBe(1)
    // It eases rather than jumps, and the budget caps it.
    expect(m.update(l, at(10, 700), at(7, 690), 16, true)).toBeGreaterThan(SETTLE.rate)
    for (let s = 11; s < 400; s++) m.update(l, at(s, 700), at(s - 3, 690), 16, true)
    expect(m.spent).toBeLessThanOrEqual(SETTLE.budget + 10)
    expect(m.rate).toBe(1)
    expect(new SlowMo().update(l, at(10, 700), at(7, 690), 1000, false)).toBe(1)
  })
  test('the loop divides its quantum by the rate and still steps the tape one frame at a time', () => {
    const main = src('main.ts')
    expect(main).toMatch(/const rate=slowMo\.update\(level,tape\.view,tape\.at\(tape\.view\.step-3\),dt,settleAllowed&&!motion\.matches&&!fast&&!slow\)/)
    expect(main).toMatch(/const quantum=\(slow\?1000\/30:1000\/60\)\/rate/)
    expect(main).toMatch(/accumulator-=quantum\n\s*f=tape\.next\(\)/)
    // The settle module never reaches the simulation or the save.
    expect(src('settle.ts')).not.toMatch(/from '\.\/sim'|progress|persist|localStorage/)
  })
})

test('calm and flat: no blur, glow or shadow, and no inline style attributes', () => {
  for (const f of ['fx/wind.ts', 'fx/tilt.ts', 'fx/hold.ts', 'fx/forces.ts', 'settle.ts']) {
    const code = src(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    expect(code, f).not.toMatch(/blur|glow|shadow|\.filters\b|filter\s*:|style=/i)
  }
})
