import { readFileSync } from 'node:fs'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { dailies, levels } from '../../src/levels'
import { PARTS } from '../../src/parts'
import { empty, sandbox, score } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Kind, Level, Run } from '../../src/types'

const src = (f: string) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
// The code alone, without its comments, for checks on what a module touches.
const code = (f: string) => src(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
const all = [...levels, ...dailies, sandbox]
const freeze = <T>(o: T): T => { if (o && typeof o === 'object') { Object.freeze(o); for (const v of Object.values(o)) freeze(v) } return o }

describe('a verb on every tray card', () => {
  test('every part kind any level stocks has a short verb, and every joint has its words', async () => {
    const { verb, verbFor, jointVerb } = await import('../../src/verbs')
    const stocked = new Set(all.flatMap(l => Object.keys(l.stock) as Kind[]))
    for (const kind of Object.keys(PARTS) as Kind[]) stocked.add(kind)
    for (const kind of stocked) {
      expect(verb[kind], kind).toBeTruthy()
      for (const l of all) if (l.stock[kind]) {
        const words = verbFor(kind, l)
        expect(words.length, `${l.id} ${kind}`).toBeGreaterThan(0)
        // Fits a 96 px phone card at 14 px.
        expect(words.length, `${l.id} ${kind}: ${words}`).toBeLessThanOrEqual(13)
      }
    }
    expect(jointVerb).toEqual({ nail: 'fixes', hinge: 'turns', rope: 'stops drifting apart', band: 'pulls together' })
  })
  test('the words follow the physics, not the names', async () => {
    const { verb, verbFor } = await import('../../src/verbs')
    const sim = src('sim/index.ts')
    // Only round colliders roll. The belan is a box in the sim, so it must not say it rolls.
    const balls = /case 'tyre': case 'wheel': case 'marble': case 'ladoo':\s*return \[R\.ColliderDesc\.ball/
    expect(sim).toMatch(balls)
    for (const kind of Object.keys(verb) as Kind[]) {
      if (/roll/.test(verb[kind])) expect(['tyre', 'wheel', 'marble', 'ladoo'], kind).toContain(kind)
    }
    expect(verb.roller).not.toMatch(/roll/)
    expect(sim).toMatch(/kind === 'balloon'/); expect(verb.balloon).toMatch(/float/)
    expect(sim).toMatch(/kind === 'cooker' && step >= 30/); expect(verb.cooker).toMatch(/kick/)
    expect(sim).toMatch(/configureMotorVelocity/); expect(verb.engine).toMatch(/wheel/)
    expect(sim).toMatch(/heated \? 3\.5 : 2/); expect(verb.stove).toMatch(/balloon/)
    expect(PARTS.mattress.bounce).toBeGreaterThan(.9); expect(verb.mattress).toMatch(/bounce/)
    expect(PARTS.charpai.bounce).toBeGreaterThan(.5); expect(verb.charpai).toMatch(/bounce/)
    expect(PARTS.almirah.mass).toBeGreaterThan(10); expect(verb.almirah).toMatch(/heavy/)
    // A fan without power can't blow, so its card doesn't promise it.
    const dark = all.find(l => l.stock.fan && !l.power && !l.powerAfter)
    if (dark) expect(verbFor('fan', dark)).toBe('no power')
    expect(verbFor('fan', { power: true })).toBe('blows')
  })
  test('the tray card, its accessible name, the inspector and both guides carry the verb', () => {
    const views = src('views.ts')
    expect(views).toMatch(/<small class="verb">\$\{verbFor\(k,l\)\}<\/small><\/button>/)
    expect(views).toMatch(/aria-label="\$\{PARTS\[k\]\.name\}, \$\{verbFor\(k,l\)\}, ₹/)
    expect(src('inspect.ts')).toMatch(/verb:verbFor\(kind,l\)/)
    expect(src('inspect.ts')).toMatch(/verb:jointVerb\[kind\]/)
    expect(src('workshop.ts').match(/<em class="verb">/g)).toHaveLength(3)
    // Phones keep the bars' 14 px floor: the verb is never smaller.
    const css = src('teach.css')
    for (const m of css.matchAll(/font-size:(\d+)px/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(14)
    expect(src('main.ts')).toMatch(/import '\.\/phone\.css'\nimport '\.\/teach\.css'/)
    // The side tray's short cards drop the verb so the art keeps 28 px; the name still carries it.
    const side = css.slice(css.indexOf('@media(min-aspect-ratio:19/10) and (min-height:310px) and (max-height:540px)'))
    expect(side).toMatch(/\.bench:not\(\.bottom\) #tray \.part \.verb\{display:none\}/)
    expect(css).toMatch(/\.part:has\(\.verb\) canvas\{margin-top:0;min-height:28px\}/)
  })
})


// A storage that fails any test that reads or writes it.
function noStorage() {
  const touched: string[] = []
  const trap = new Proxy({}, { get: (_, k) => { touched.push(String(k)); throw new Error('storage touched: ' + String(k)) } })
  vi.stubGlobal('localStorage', trap)
  return touched
}

describe('the look-ahead path', () => {
  beforeAll(() => initPhysics())
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
  // A createRun that counts the runs it makes, the steps it takes and the runs it frees.
  function counting() {
    let made = 0, freed = 0, steps = 0
    const make = (l: Level, b: Build, w: boolean): Run => {
      const run = createRun(l, b, w); made++
      return { frame: () => run.frame(), step: () => { steps++; return run.step() }, free: () => { freed++; run.free() } }
    }
    return { make, made: () => made, freed: () => freed, steps: () => steps }
  }
  test('caps at 60 steps, frees its run, and never reaches into the goal on any campaign board', async () => {
    const { previewPath, touchesGoal, PREVIEW } = await import('../../src/preview')
    expect(PREVIEW.steps).toBe(60)
    let goalStops = 0
    for (const l of levels) for (const b of [empty(), l.solutions.cheap, l.solutions.obvious]) {
      const c = counting()
      const path = previewPath(l, b, c.make)
      expect(c.made()).toBe(1)
      expect(c.freed(), l.id).toBe(1)
      expect(path.steps, l.id).toBeLessThanOrEqual(60)
      if (path.stop === 'goal') goalStops++
      // Replay the same deterministic run and check each drawn point.
      const run = createRun(l, b, false)
      try {
        for (let i = 1; i < path.points.length; i++) {
          const f = run.step(), pose = f.poses[l.goal!.target]
          expect(pose.x).toBeCloseTo(path.points[i].x, 6)
          expect(f.held, `${l.id} step ${i}`).toBe(0)
          expect(f.status, `${l.id} step ${i}`).toBe('running')
          expect(touchesGoal(l, pose), `${l.id} step ${i}`).toBe(false)
        }
      } finally { run.free() }
    }
    // Some builds do reach the goal within a second; the line stops short of it there.
    expect(goalStops).toBeGreaterThan(0)
  })
  test('draws nothing of the last ten steps before an early end, and fades every end out', async () => {
    const { marks, previewPath, shown, stopStep, PREVIEW } = await import('../../src/preview')
    expect(PREVIEW.trim).toBe(10)
    const margin = PREVIEW.goalMargin
    let early = 0
    for (const l of levels) for (const b of [l.solutions.cheap, l.solutions.obvious, empty()]) {
      const path = previewPath(l, b, createRun)
      const steps = shown(path), dots = marks(path), end = stopStep(path)
      if (path.stop === 'cap') expect(steps, l.id).toHaveLength(path.points.length)
      else {
        early++
        expect(steps.length, `${l.id} ${path.stop}`).toBeLessThanOrEqual(Math.max(0, end - 10))
      }
      // Nothing drawn sits in or near the goal box: not a step, not a dot.
      const g = l.goal!, cargo = PARTS[l.fixtures.find(f => f.id === g.target)!.kind]
      const reach = { x: g.w / 2 + Math.min(cargo.w, cargo.h) / 2 + margin, y: g.h / 2 + Math.min(cargo.w, cargo.h) / 2 + margin }
      const near = (p: { x: number, y: number }) => Math.abs(p.x - g.x) < reach.x && Math.abs(p.y - g.y) < reach.y
      for (const p of [...steps, ...dots]) expect(near(p), `${l.id} drawn at ${p.x},${p.y}`).toBe(false)
      // The last dots fade out, so no end of the line is crisp, a cap end included.
      if (dots.length) {
        expect(dots.at(-1)!.alpha, l.id).toBeLessThan(.2)
        for (let i = 1; i < dots.length; i++) expect(dots[i].alpha, l.id).toBeLessThanOrEqual(dots[i - 1].alpha)
        if (dots.length > PREVIEW.fade) expect(dots[dots.length - PREVIEW.fade - 1].alpha).toBe(1)
      }
    }
    expect(early).toBeGreaterThan(0)
  })
  test('the path carries no outcome, and a cargo that starts at the goal draws nothing', async () => {
    const { previewPath, marks } = await import('../../src/preview')
    const l = levels.find(l => l.id === 'rasoi1')!
    const path = previewPath(l, l.solutions.cheap, createRun)
    expect(Object.keys(path).sort()).toEqual(['points', 'steps', 'stop'])
    expect(JSON.stringify(path)).not.toMatch(/success|failure|win|lose/)
    const g = l.goal!, cargo = l.fixtures.find(f => f.id === g.target)!
    const parked: Level = { ...l, goal: { ...g, x: cargo.x, y: cargo.y } }
    const still = previewPath(parked, empty(), createRun)
    expect(still.stop).toBe('goal')
    expect(marks(still)).toEqual([])
  })
  test('never touches the save, the stars, the tries or the build', async () => {
    const { PathPreview } = await import('../../src/teach')
    const { previewPath, marks } = await import('../../src/preview')
    const l = freeze(structuredClone(levels.find(l => l.id === 'gali3')!))
    const b = freeze(structuredClone(l.solutions.cheap))
    const before = score(l, b)
    const touched = noStorage()
    vi.useFakeTimers()
    let drawn: unknown[] = []
    const look = new PathPreview(createRun, d => { drawn = d }, { after: (f, ms) => { const id = setTimeout(f, ms); return () => clearTimeout(id) }, idle: f => { const id = setTimeout(f, 0); return () => clearTimeout(id) }, now: () => 0 })
    look.request(l, b)
    await vi.runAllTimersAsync()
    expect(touched).toEqual([])
    expect(drawn).toEqual(marks(previewPath(l, b, createRun)))
    expect(score(l, b)).toEqual(before)
    // Only its own switch in Options is saved, with the other settings.
    const main = src('main.ts')
    expect(main).toMatch(/case 'path':\n\s*book\.pathOff=!book\.pathOff;persist\(\)/)
    expect(main.slice(main.indexOf('function lookAhead'), main.indexOf('function quietTeach'))).not.toMatch(/sketched|tries|persist|win\(|save\(/)
    // Off in the default e2e build so older browser checks stay as they were.
    expect(main).toMatch(/pathAllowed=import\.meta\.env\.MODE!=='e2e'\|\|new URLSearchParams\(location\.search\)\.get\('path'\)==='1'/)
  })
  test('costs little for 60 steps on every campaign board (measured in Node)', async () => {
    const { previewPath, previewSteps, PREVIEW } = await import('../../src/preview')
    const times: Record<string, number> = {}
    for (const l of levels) {
      previewPath(l, l.solutions.cheap, createRun)
      const t: number[] = []
      for (let i = 0; i < 5; i++) {
        const s = performance.now(); previewPath(l, l.solutions.cheap, createRun); t.push(performance.now() - s)
      }
      t.sort((a, b) => a - b)
      times[l.id] = t[2]
      expect(previewSteps(l)).toBeLessThanOrEqual(60)
    }
    const sorted = Object.entries(times).sort((a, b) => a[1] - b[1])
    console.log('look ahead ms (median of 5):', sorted.map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '), '· max', sorted.at(-1)![0])
    expect(sorted[Math.floor(sorted.length / 2)][1]).toBeLessThan(PREVIEW.budgetMs)
    // A generous bound per board, so a busy CI machine doesn't fail it; the browser slices the work anyway.
    for (const [id, ms] of sorted) expect(ms, id).toBeLessThan(50)
  })
  test('waits for a quiet moment, makes the run in its own slice, then steps in time-boxed slices', async () => {
    const { PathPreview } = await import('../../src/teach')
    const { PREVIEW, marks, previewPath } = await import('../../src/preview')
    vi.useFakeTimers()
    // A slow phone: every step costs 3 ms on this clock, so a 4 ms slice gets two steps.
    let clock = 0
    const c = counting()
    const slow = (l: Level, b: Build, w: boolean): Run => {
      const run = c.make(l, b, w)
      return { ...run, step: () => { clock += 3; return run.step() } }
    }
    const kinds: string[] = []
    const timers = {
      after: (f: () => void, ms: number) => { kinds.push('after ' + ms); const id = setTimeout(f, ms); return () => clearTimeout(id) },
      idle: (f: () => void) => { kinds.push('idle'); const id = setTimeout(f, 0); return () => clearTimeout(id) },
      now: () => clock
    }
    const drawn: number[] = []
    const look = new PathPreview(slow, dots => drawn.push(dots.length), timers)
    const l = levels.find(l => l.id === 'gali2')!
    look.request(l, l.solutions.cheap)
    expect(kinds).toEqual(['after ' + PREVIEW.debounceMs])
    // The same build again is not a new request.
    look.request(l, l.solutions.cheap)
    expect(vi.getTimerCount()).toBe(1)
    vi.advanceTimersByTime(PREVIEW.debounceMs - 1)
    expect(c.made()).toBe(0)
    vi.advanceTimersByTime(1)
    // The run is made alone; stepping waits for an idle slice.
    expect(c.made()).toBe(1)
    expect(c.steps()).toBe(0)
    expect(kinds.at(-1)).toBe('idle')
    vi.advanceTimersToNextTimer()
    expect(c.steps()).toBe(2)
    vi.advanceTimersToNextTimer()
    expect(c.steps()).toBe(4)
    // A newer edit drops the half-run look ahead and frees it.
    const edited = { parts: l.solutions.cheap.parts.slice(0, 1), joints: [] }
    look.request(l, edited)
    expect(c.freed()).toBe(1)
    await vi.runAllTimersAsync()
    expect(c.made()).toBe(2)
    expect(c.freed()).toBe(2)
    // However it was sliced, the line is the one the whole run gives.
    expect(look.last).toEqual(previewPath(l, edited, createRun))
    expect(look.drawn).toEqual(marks(look.last!))
    expect(drawn.at(-1)).toBeGreaterThan(0)
    look.clear()
    expect(drawn.at(-1)).toBe(0)
    expect(look.drawn).toEqual([])
  })
  test('a fast device runs ten steps a slice', async () => {
    const { PathPreview } = await import('../../src/teach')
    vi.useFakeTimers()
    const c = counting()
    const look = new PathPreview(c.make, () => {}, { after: (f, ms) => { const id = setTimeout(f, ms); return () => clearTimeout(id) }, idle: f => { const id = setTimeout(f, 0); return () => clearTimeout(id) }, now: () => 0 })
    const l = levels.find(l => l.id === 'chhat6')!
    look.request(l, l.solutions.cheap)
    vi.advanceTimersByTime(150)
    expect(c.steps()).toBe(0)
    vi.advanceTimersToNextTimer()
    expect(c.steps()).toBe(10)
    look.cancel()
    expect(c.freed()).toBe(1)
    await vi.runAllTimersAsync()
    expect(c.steps()).toBe(10)
  })
  test('the browser slices on requestIdleCallback when it has one, setTimeout otherwise', async () => {
    const { browserTimers } = await import('../../src/teach')
    const { PREVIEW } = await import('../../src/preview')
    vi.useFakeTimers()
    const asked: number[] = []
    let cancelled = 0
    vi.stubGlobal('window', {
      setTimeout, clearTimeout,
      requestIdleCallback: (f: () => void, o: { timeout: number }) => { asked.push(o.timeout); return setTimeout(f, 5) as unknown as number },
      cancelIdleCallback: (id: number) => { cancelled++; clearTimeout(id) }
    })
    let ran = 0
    browserTimers.idle(() => ran++)
    expect(asked).toEqual([PREVIEW.idleTimeoutMs])
    vi.advanceTimersByTime(5)
    expect(ran).toBe(1)
    browserTimers.idle(() => ran++)()
    expect(cancelled).toBe(1)
    vi.stubGlobal('window', { setTimeout, clearTimeout })
    browserTimers.idle(() => ran++)
    vi.advanceTimersToNextTimer()
    expect(ran).toBe(2)
    const stop = browserTimers.idle(() => ran++)
    stop()
    vi.advanceTimersByTime(10)
    expect(ran).toBe(2)
  })
})

describe('the free hint points at the board', () => {
  test('picks a part from the cheapest build, in the tray, and rings the area round it, for all 30 puzzles', async () => {
    const { hintFocus, FOCUS_OVERRIDES, HINT_FOCUS } = await import('../../src/hintFocus')
    // Round twelve added Shuru's six first steps to the 24.
    expect(levels).toHaveLength(30)
    for (const l of levels) {
      const f = hintFocus(l)!
      expect(f, l.id).toBeTruthy()
      if (f.kind !== 'joins') {
        expect(l.solutions.cheap.parts.map(p => p.kind), l.id).toContain(f.kind)
        expect(l.stock[f.kind] ?? 0, l.id).toBeGreaterThan(0)
        const p = l.solutions.cheap.parts.find(p => p.id === f.part)!
        expect(p.kind).toBe(f.kind)
        expect(f.spot).toEqual({ x: Math.min(1170, Math.max(30, p.x)), y: Math.min(540, Math.max(30, p.y)) })
      }
      for (const p of [f.at, f.spot]) {
        expect(p.x, l.id).toBeGreaterThanOrEqual(30); expect(p.x, l.id).toBeLessThanOrEqual(1170)
        expect(p.y, l.id).toBeGreaterThanOrEqual(30); expect(p.y, l.id).toBeLessThanOrEqual(540)
      }
      // The ring names an area: its centre is off the exact spot, which still sits well inside it.
      const off = Math.hypot(f.at.x - f.spot.x, f.at.y - f.spot.y)
      expect(off, l.id).toBeGreaterThanOrEqual(20)
      expect(off, l.id).toBeLessThanOrEqual(HINT_FOCUS.offset[1] + .001)
      expect(f.radius, l.id).toBeGreaterThanOrEqual(70)
      expect(f.radius, l.id).toBeLessThanOrEqual(HINT_FOCUS.maxRadius)
      expect(off, l.id).toBeLessThan(f.radius - 20)
      // The same every visit.
      expect(hintFocus(l)).toEqual(f)
    }
    for (const [id, part] of Object.entries(FOCUS_OVERRIDES)) {
      const l = levels.find(l => l.id === id)!
      expect(l.solutions.cheap.parts.some(p => p.id === part), id).toBe(true)
    }
    expect(HINT_FOCUS.ms).toBeGreaterThanOrEqual(2000)
    expect(HINT_FOCUS.ms).toBeLessThanOrEqual(3000)
  })
  test('a few picks match the first hint’s idea', async () => {
    const { hintFocus } = await import('../../src/hintFocus')
    const pick = (id: string) => hintFocus(levels.find(l => l.id === id)!)!.kind
    expect(pick('gali1')).toBe('plank')
    expect(pick('gali4')).toBe('goat')
    expect(pick('gali5')).toBe('fan')
    expect(pick('chhat1')).toBe('balloon')
    expect(pick('chhat6')).toBe('cooker')
    expect(pick('rasoi1')).toBe('roller')
    expect(pick('rasoi8')).toBe('fan')
  })
  test('points only once the hint dialog itself closes, even after a result card closed late', async () => {
    const { HintArm } = await import('../../src/hintFocus')
    const arm = new HintArm()
    // Hint on a failed run's result card: Reset closes the card, the hint reopens the dialog and
    // arms, and only then does the card's close event arrive. The dialog is open: no pointing.
    arm.arm('gali5')
    expect(arm.closed(true)).toBe('')
    expect(arm.armed).toBe('gali5')
    // Got it closes the hint: point now, once.
    expect(arm.closed(false)).toBe('gali5')
    expect(arm.closed(false)).toBe('')
    // The next hint or the sketch takes the pointer away.
    arm.arm('gali5'); arm.disarm()
    expect(arm.closed(false)).toBe('')
  })
  test('the pointer never caps the stars; the next hint and the sketch still do', async () => {
    const { hintFocus } = await import('../../src/hintFocus')
    const l = freeze(structuredClone(levels.find(l => l.id === 'gali5')!))
    const touched = noStorage()
    hintFocus(l)
    expect(touched).toEqual([])
    vi.unstubAllGlobals()
    const main = src('main.ts')
    expect(main).toMatch(/panel\.addEventListener\('close',\(\)=>pointAtHint\(hintArm\.closed\(panel\.open\)\)\)/)
    const hintCase = main.slice(main.indexOf("case 'retry-hint':case 'hint':"), main.indexOf("case 'miss':"))
    expect(hintCase).toMatch(/hint\(level,'hint',stage\.tracing\)\n[^\n]*\n\s*if\(levels\.includes\(level\)\)hintArm\.arm\(level\.id\)/)
    expect(hintCase).not.toMatch(/sketched/)
    const point = main.slice(main.indexOf('function pointAtHint'), main.indexOf('// Lost runs skip ahead'))
    expect(point).not.toMatch(/sketched|setPlan|sketch\(|drawing\(|persist|tries/)
    expect(main).toMatch(/case 'more-hint':case 'sketch':\n\s*if\(level\.goal&&!today\)sketched\.add\(key\)/)
  })
})

describe('the first-use demo', () => {
  const lit = { power: true }
  test('shows once per kind per visit, only for parts that act, and a dark fan has none', async () => {
    const { FirstUse, demoFor } = await import('../../src/demo')
    const seen = new FirstUse()
    expect(seen.want('balloon', lit)?.d).toBe('float')
    expect(seen.want('balloon', lit)).toBeUndefined()
    expect(seen.want('plank', lit)).toBeUndefined()
    expect(seen.want('fan', { power: false })).toBeUndefined()
    expect(seen.want('fan', lit)?.d).toBe('blow')
    expect(seen.wantJoint('band')?.d).toBe('pull')
    expect(seen.wantJoint('band')).toBeUndefined()
    expect(seen.wantJoint('nail')).toBeUndefined()
    for (const k of ['balloon', 'fan', 'cooker', 'goat', 'wheel', 'tyre', 'marble', 'mattress', 'charpai', 'engine', 'stove'] as Kind[]) {
      expect(demoFor(k, lit), k).toBeTruthy()
    }
    for (const k of ['plank', 'brick', 'bamboo', 'crate', 'roller', 'bucket', 'almirah'] as Kind[]) expect(demoFor(k, lit), k).toBeUndefined()
  })
  test('a part that does nothing by itself gets a still mark and words that say when it acts', async () => {
    const { demoFor, demoPose } = await import('../../src/demo')
    const moves = (k: Kind, l: Parameters<typeof demoFor>[1], at?: Parameters<typeof demoFor>[2]) => {
      const plan = demoFor(k, l, at)!
      const poses = [0, .2, .5, .8, 1].map(t => demoPose(plan.d, { kind: k, rot: 0 }, t, plan.still, true))
      // With the fade held, a still demo draws the same thing at every moment, and no moving copy.
      const same = poses.every(p => JSON.stringify(p) === JSON.stringify(poses[0])) && poses.every(p => !p.ghost)
      return { plan, moving: !same }
    }
    for (const k of ['wheel', 'tyre', 'marble', 'ladoo'] as Kind[]) {
      const { plan, moving } = moves(k, lit)
      expect(moving, k).toBe(false)
      expect(plan.words, k).toBe('rolls when pushed')
      expect(demoPose(plan.d, { kind: k, rot: 0 }, .5, plan.still).arc, k).toBeTruthy()
    }
    for (const k of ['mattress', 'charpai'] as Kind[]) {
      const { plan, moving } = moves(k, lit)
      expect(moving, k).toBe(false)
      const arrows = demoPose(plan.d, { kind: k, rot: 0 }, .5, plan.still).arrows
      expect(arrows.map(a => Math.sign(a.dy)), k).toEqual([1, -1])
    }
    // A blade turns only in moving air: the sandbox breeze, or a powered fan in the puzzle.
    const fanLevel = levels.find(l => l.stock.blade && l.stock.fan)
    expect(moves('blade', { power: false }).moving).toBe(false)
    expect(moves('blade', { power: false }, { wind: true }).moving).toBe(true)
    expect(moves('blade', { power: true, stock: { fan: 1 } }).moving).toBe(true)
    expect(moves('blade', { power: true, stock: {} }).moving).toBe(false)
    if (fanLevel?.power) expect(moves('blade', fanLevel).moving).toBe(true)
    // A fan whose power comes later stays still and says so.
    const later = moves('fan', { power: false, powerAfter: 120 })
    expect(later.moving).toBe(false)
    expect(later.plan.words).toBe('blows later')
    expect(moves('fan', lit).moving).toBe(true)
    // An engine turns only a wheel hinged to it.
    const loose = moves('engine', lit)
    expect(loose.moving).toBe(false)
    expect(loose.plan.words).toBe('drives a hinged wheel')
    expect(demoPose(loose.plan.d, { kind: 'engine', rot: 0 }, .5, true)).toEqual({ arrows: [] })
    expect(moves('engine', lit, { hingedToWheel: true }).moving).toBe(true)
    // The parts that do act on their own still show it.
    for (const k of ['balloon', 'cooker', 'goat'] as Kind[]) expect(moves(k, lit).moving, k).toBe(true)
  })
  test('is a drawing of the part, never the part: the pose leaves the build and the save alone', async () => {
    const { DEMO, FirstUse, demoFor, demoPose } = await import('../../src/demo')
    expect(DEMO.ms).toBeGreaterThanOrEqual(800)
    expect(DEMO.ms).toBeLessThanOrEqual(1200)
    const l = freeze(structuredClone(levels.find(l => l.id === 'gali5')!))
    const b = freeze(structuredClone(l.solutions.cheap))
    const touched = noStorage()
    const seen = new FirstUse()
    for (const p of b.parts) {
      const plan = seen.want(p.kind, l)
      if (!plan) continue
      for (const t of [0, .25, .5, .75, 1]) demoPose(plan.d, p, t, plan.still)
      // Reduced motion: a still arrow, no moving copy.
      const still = demoPose(plan.d, p, .3, true)
      expect(still.ghost).toBeUndefined()
      if (plan.d !== 'label') expect(still.arrows.length + (still.arc ? 1 : 0)).toBeGreaterThan(0)
    }
    expect(touched).toEqual([])
    vi.unstubAllGlobals()
    expect(score(l, b)).toEqual(score(levels.find(l => l.id === 'gali5')!, l.solutions.cheap))
    // Fades to nothing at the end of its second.
    expect(demoPose('float', { kind: 'balloon', rot: 0 }, 1).ghost!.alpha).toBe(0)
    expect(demoFor('balloon', lit)!.words).toBe('floats up')
    // The board's layer draws only: no physics, no save.
    expect(code('fx/teach.ts')).not.toMatch(/from '\.\.?\/sim|createRun|progress|localStorage|persist|tries|commit\(|\.build\b/)
  })
  test('points the way the physics pushes', async () => {
    const { demoPose } = await import('../../src/demo')
    const arrow = (d: Parameters<typeof demoPose>[0], kind: Kind, rot = 0, flip = false) => demoPose(d, { kind, rot, flip }, .5).arrows[0]
    expect(arrow('blow', 'fan').dx).toBeGreaterThan(0)
    expect(arrow('blow', 'fan', 0, true).dx).toBeLessThan(0)
    expect(arrow('walk', 'goat').dx).toBeGreaterThan(0)
    expect(arrow('walk', 'goat', 0, true).dx).toBeLessThan(0)
    expect(arrow('kick', 'cooker').dy).toBeLessThan(0)
    // Turned 90° clockwise, the cooker kicks to the right (towards its lid).
    expect(arrow('kick', 'cooker', 6).dx).toBeGreaterThan(40)
    expect(arrow('float', 'balloon').dy).toBeLessThan(0)
    expect(demoPose('drive', { kind: 'engine', rot: 0, flip: true }, .5).arc!.sweep).toBeLessThan(0)
  })
  test('starts only for a newly placed part, skips on any input and stays off the run', () => {
    const main = src('main.ts')
    expect(main).toMatch(/firstDemo\(e,what==='drop'&&!!e\.part&&!before\?\.parts\.some\(p=>p\.id===e\.part!\.id\),/)
    // It sits inside the edit branch, which never runs for a shared replay.
    const edit = main.slice(main.indexOf("if(what!=='view' && !replay){"), main.indexOf('stage.sync(intro&&introEditor'))
    expect(edit).toMatch(/firstDemo\(/)
    expect(main).toMatch(/window\.addEventListener\('pointerdown',\(\)=>quietTeach\(\),\{capture:true,passive:true\}\)/)
    const demo = main.slice(main.indexOf('function firstDemo'), main.indexOf('function pointAtHint'))
    expect(demo).toMatch(/if\(intro\|\|run\|\|replay\)return/)
    expect(demo).toMatch(/stage\.demo\(d\.d,p,level\.world,0,d\.still\)/)
    expect(demo).not.toMatch(/commit|persist|book\.|tries|createRun/)
    // A run or the opening clip clears any mark still showing.
    expect(src('stage.ts')).toMatch(/if\(frame&&this\.teach\.active\)this\.teach\.stop\(\)/)
  })
})
