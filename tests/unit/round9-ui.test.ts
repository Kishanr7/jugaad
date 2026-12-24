import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { dailies, levels } from '../../src/levels'
import { sandbox } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'
import { BACKDROP } from '../../src/solidLook'
import type { Build, Frame, Level, Run } from '../../src/types'

const src = (f: string) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
const gali3 = levels.find(l => l.id === 'gali3')!

// A stand-in run: counts steps, optionally fails at a given step, and records being freed.
function fakeRun(failAt = Infinity) {
  let step = 0, freed = false
  const frame = (): Frame => ({ step, poses: {}, status: step >= failAt ? 'failure' : 'running', held: 0, impacts: [] })
  const run: Run = { frame, step: () => { step++; return frame() }, free: () => { freed = true } }
  return { run, steps: () => step, freed: () => freed }
}

describe('the "what goes wrong" clip', () => {
  test('plays on the first open of a puzzle in a visit, and only then', async () => {
    const { wantsIntro } = await import('../../src/intro')
    const gate = { reduced: false, allowed: true, seen: new Set<string>(), key: 'gali3' }
    expect(wantsIntro(gali3, gate)).toBe(true)
    expect(wantsIntro(gali3, { ...gate, seen: new Set(['gali3']) })).toBe(false)
    expect(wantsIntro(gali3, { ...gate, seen: new Set(['gali4']) })).toBe(true)
    // The walkthroughs and dailies have goals too, so they get the clip before their tip or card.
    expect(wantsIntro(levels[0], { ...gate, key: 'gali1' })).toBe(true)
    expect(wantsIntro(dailies[0], { ...gate, key: 'day1' })).toBe(true)
  })
  test('is skipped for share links, the sandbox, reduced motion and the default e2e build', async () => {
    const { wantsIntro } = await import('../../src/intro')
    const gate = { reduced: false, allowed: true, seen: new Set<string>(), key: 'gali3' }
    expect(wantsIntro(gali3, { ...gate, replay: 'watch' })).toBe(false)
    expect(wantsIntro(gali3, { ...gate, replay: 'stale' })).toBe(false)
    expect(wantsIntro(sandbox, { ...gate, key: sandbox.id })).toBe(false)
    expect(wantsIntro(gali3, { ...gate, reduced: true })).toBe(false)
    expect(wantsIntro(gali3, { ...gate, allowed: false })).toBe(false)
  })
  test('runs the fixtures alone: an empty build with no wind, whatever the player saved', async () => {
    const { startIntro } = await import('../../src/intro')
    const calls: [Level, Build, boolean][] = []
    const fake = fakeRun()
    startIntro(gali3, (l, b, w) => { calls.push([l, b, w]); return fake.run })
    expect(calls).toHaveLength(1)
    expect(calls[0][0]).toBe(gali3)
    expect(calls[0][1]).toEqual({ parts: [], joints: [] })
    expect(calls[0][2]).toBe(false)
  })
  test('lasts at most 2.5 s of real time, steps at 60 Hz, then holds and finishes', async () => {
    const { INTRO, Intro } = await import('../../src/intro')
    expect(INTRO.steps).toBe(150)
    expect(INTRO.steps * INTRO.stepMs).toBeLessThanOrEqual(2500.001)
    expect(INTRO.holdMs).toBeLessThanOrEqual(500)
    const fake = fakeRun(), clip = new Intro(fake.run)
    let ms = 0
    while (!clip.done && ms < 10000) { clip.advance(16); ms += 16 }
    expect(fake.steps()).toBe(150)
    expect(clip.done).toBe(true)
    expect(ms).toBeLessThan(2500 + INTRO.holdMs + 200)
    // A stalled tab never makes it jump: at most a few steps per call.
    const slow = fakeRun(), late = new Intro(slow.run)
    late.advance(5000)
    expect(slow.steps()).toBeLessThanOrEqual(INTRO.catchUp)
    clip.free()
    expect(fake.freed()).toBe(true)
  })
  test('stops early as soon as the physics decides the outcome', async () => {
    const { Intro } = await import('../../src/intro')
    const fake = fakeRun(40), clip = new Intro(fake.run)
    for (let i = 0; i < 200 && !clip.done; i++) clip.advance(16)
    expect(fake.steps()).toBe(40)
    expect(clip.done).toBe(true)
  })
  test('never touches the save, the tries or the stars', () => {
    const intro = src('intro.ts')
    expect(intro).not.toMatch(/progress|localStorage|tries|persist|\bsave\(|\bwin\(|book/)
    const main = src('main.ts')
    const block = main.slice(main.indexOf('async function playIntro'), main.indexOf('function hideGoal'))
    expect(block).toMatch(/introSeen\.add\(key\)/)
    expect(block).toMatch(/startIntro\(level,createRun\)/)
    expect(block).toMatch(/new Editor\(level,\{parts:\[\],joints:\[\]\}/)
    expect(block).not.toMatch(/persist|book\.|tries|win\(|save\(/)
    // Tries still change in exactly one place: pressing Chalo!.
    expect(main.match(/book\.tries\[key\]=/g)).toHaveLength(1)
    expect(main).toMatch(/if\(!replay\)\{book\.tries\[key\]=\(book\.tries\[key\]\|\|0\)\+1;persist\(\)\}/)
  })
  test('is wired to the first open, skips on any tap or key, and hands over to the goal card', () => {
    const main = src('main.ts')
    expect(main).toMatch(/else if\(wantsIntro\(l,\{replay,reduced:motion\.matches,allowed:introAllowed,seen:introSeen,key\}\)\) void playIntro\(stamp\)\n  else showGoal\(\)/)
    expect(main).toMatch(/if\(shared\)introSeen\.add\(key\)/)
    expect(main).toMatch(/introAllowed=import\.meta\.env\.MODE!=='e2e'\|\|new URLSearchParams\(location\.search\)\.get\('intro'\)==='1'/)
    expect(main).toMatch(/if\(show&&showing\)\{update\(\);showGoal\(\)\}/)
    expect(main).toMatch(/window\.addEventListener\('pointerdown',ev=>\{\n  if\(!intro\)return/)
    expect(main).toMatch(/window\.addEventListener\('keydown',ev=>\{\n  if\(!intro\)return\n  \/\/ Browser shortcuts[^\n]*\n  if\(ev\.ctrlKey\|\|ev\.metaKey\|\|ev\.altKey\|\|\['Shift','Control','Alt','Meta'\]\.includes\(ev\.key\)\)return\n  endIntro\(true\)/)
    expect(main).toMatch(/function leave\(keepHash=false\)\{\n  endIntro\(false\)/)
    // The clip hides the walkthrough tip, part handle and goal card until it ends.
    expect(src('phone.css')).toMatch(/\.intro :is\(#tip,#handle,#goal-card,#joint-note,\.hands,#piece-tip\)\{display:none!important\}/)
  })
  test('with real physics an empty build never wins a puzzle in the clip', async () => {
    await initPhysics()
    const { Intro, startIntro } = await import('../../src/intro')
    for (const l of [levels[0], gali3, levels.find(l => l.id === 'chhat1')!, levels.find(l => l.id === 'rasoi1')!]) {
      const clip: InstanceType<typeof Intro> = startIntro(l, createRun)
      for (let i = 0; i < 400 && !clip.done; i++) clip.advance(16)
      expect(clip.done).toBe(true)
      expect(clip.frame.status).not.toBe('success')
      expect(clip.frame.step).toBeLessThanOrEqual(150)
      clip.free()
    }
  })
})

describe('a quiet board while building', () => {
  test('quiet in the editor, the full scene while running and on replays', async () => {
    const { quietWanted } = await import('../../src/quiet')
    expect(quietWanted({ running: false, replay: false })).toBe(true)
    expect(quietWanted({ running: true, replay: false })).toBe(false)
    expect(quietWanted({ running: false, replay: true })).toBe(false)
    expect(quietWanted({ running: true, replay: true })).toBe(false)
  })
  test('eases between the two in 300 ms, from wherever it is, and snaps with reduced motion', async () => {
    const { QUIET, stepQuiet, ease, quietLook } = await import('../../src/quiet')
    expect(QUIET.ms).toBe(300)
    expect(stepQuiet(0, 1, 150, false)).toBeCloseTo(.5)
    expect(stepQuiet(0, 1, 300, false)).toBe(1)
    expect(stepQuiet(1, 0, 100, false)).toBeCloseTo(2 / 3)
    expect(stepQuiet(.4, 1, 1e6, false)).toBe(1)
    expect(stepQuiet(.4, 0, -5, false)).toBe(.4)
    expect(stepQuiet(.3, 1, 0, true)).toBe(1)
    expect(stepQuiet(.3, 0, 0, true)).toBe(0)
    expect(ease(0)).toBe(0); expect(ease(1)).toBe(1); expect(ease(.5)).toBe(.5)
    expect(quietLook(0)).toEqual({ layer: 0, veil: 0, flock: 1 })
    const full = quietLook(1)
    expect(full.layer).toBe(1)
    expect(full.veil).toBeCloseTo(QUIET.veil)
    expect(full.flock).toBeCloseTo(1 - QUIET.flock)
  })
  test('a flat light sheet: stronger than the round-seven veil, lighter than its haze', async () => {
    const { QUIET } = await import('../../src/quiet')
    const lum = (c: number) => .2126 * (c >> 16 & 255) + .7152 * (c >> 8 & 255) + .0722 * (c & 255)
    expect(lum(QUIET.tone)).toBeGreaterThan(lum(BACKDROP.haze) + 40)
    expect(QUIET.veil).toBeGreaterThan(BACKDROP.veil)
    expect(QUIET.veil).toBeLessThan(.8)
    // Low saturation: the tone's channels sit close together.
    const [r, g, b] = [QUIET.tone >> 16 & 255, QUIET.tone >> 8 & 255, QUIET.tone & 255]
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(48)
    expect(src('quiet.ts')).not.toMatch(/blur|Filter|grain|glow/i)
  })
  test('sits between the painted set and the solid layer, with the platforms laid back over it', () => {
    const stage = src('stage.ts')
    const mount = stage.slice(stage.indexOf('  mount(host'), stage.indexOf('  point(p:Point)'))
    expect(mount.indexOf('this.board.addChild(this.scenery)')).toBeLessThan(mount.indexOf('this.buildHush(l)'))
    expect(mount.indexOf('this.buildHush(l)')).toBeLessThan(mount.indexOf('solidLayer(this.solids,l)'))
    expect(stage).toMatch(/veil\.tint=QUIET\.tone;veil\.alpha=QUIET\.veil/)
    // The floor is solid, so the sheet stops at the floor line.
    expect(stage).toMatch(/veil\.height=FLOOR\+60/)
    expect(stage).toMatch(/const keep=new Sprite\(this\.set\.layer\.texture\)/)
    expect(stage).toMatch(/keep\.mask=shape/)
    // Solid actors are painted into the set, so the sheet drops at once when they appear.
    expect(stage).toMatch(/if\(this\.actors&&this\.quiet>0\)\{this\.quiet=0;this\.applyQuiet\(\)\}/)
    expect(stage).toMatch(/this\.quiet=stepQuiet\(this\.quiet,hush,ms,reduced\.matches\)/)
    expect(src('main.ts')).toMatch(/stage\.hushed\(quietWanted\(\{running:!!run,replay:!!replay\}\)\)/)
  })
})

describe('phones held sideways', () => {
  const css = src('phone.css')
  const block = (q: string) => {
    const at = css.indexOf(q)
    expect(at, q).toBeGreaterThan(-1)
    let depth = 0, i = css.indexOf('{', at)
    const start = i
    for (; i < css.length; i++) {
      if (css[i] === '{') depth++
      if (css[i] === '}' && --depth === 0) break
    }
    return css.slice(start, i)
  }
  test('loads after the bench styles so its rules win', () => {
    const main = src('main.ts')
    expect(main.indexOf("import './phone.css'")).toBeGreaterThan(main.indexOf("import './design.css'"))
  })
  test('a thin top bar with no shadow over the board, and the goal line kept to two lines', () => {
    const phone = block('@media(orientation:landscape) and (max-height:540px)')
    expect(phone).toMatch(/\.bench \.hud\{padding-block:3px;gap:6px;border-bottom-width:2px;box-shadow:none\}/)
    expect(phone).toMatch(/\.bench \.hud \.mission div\{display:none\}/)
    expect(phone).toMatch(/-webkit-line-clamp:2/)
    expect(phone).toMatch(/\.bench #desk\{padding:2px\}/)
    expect(phone).toMatch(/\.bench #stage\{box-shadow:0 0 0 2px var\(--ink\)\}/)
  })
  test('no text under 14 px in the sideways rules', () => {
    const sizes = [...css.matchAll(/font-size:(\d+)px/g)].map(m => Number(m[1]))
    expect(sizes.length).toBeGreaterThan(0)
    for (const n of sizes) expect(n).toBeGreaterThanOrEqual(14)
  })
  test('the side tray scrolls and settles on whole cards; buttons keep their 44 px', () => {
    const side = block('@media(min-aspect-ratio:19/10) and (min-height:310px) and (max-height:540px)')
    expect(side).toMatch(/#tray\{scrollbar-width:thin;scroll-snap-type:y proximity/)
    expect(side).toMatch(/\.part\{scroll-snap-align:start\}/)
    expect(css).not.toMatch(/(?<![\w-])(?:min-)?(?:width|height):(?:\d|[1-3]\d)px/)
    const style = src('style.css'), bench = src('bench.css'), design = src('design.css')
    expect(bench).toMatch(/\.bench:not\(\.bottom\) #tray\{width:100%;min-height:0;overflow:hidden auto;flex-direction:column/)
    expect(style).toMatch(/\.square\{width:44px;height:44px\}/)
    expect(bench).toMatch(/\.bench:not\(\.bottom\) \.go\{[^}]*min-height:48px/)
    expect(design).toMatch(/\.done:not\(\.bottom\) footer \.after\{width:100%;min-height:44px;flex:none\}/)
  })
  test('portrait still asks to turn the phone', () => {
    expect(src('style.css')).toMatch(/@media\(orientation:portrait\) and \(max-width:740px\)\{\n  \.landscape\{position:absolute;inset:0;z-index:7/)
    expect(src('views.ts')).toMatch(/Turn your phone sideways to play/)
  })
  test('no blur, grain or backdrop filters in the new styles', () => {
    expect(css).not.toMatch(/blur|backdrop-filter|grain|filter:/)
  })
})
