import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { dailies, levels } from '../../src/levels'
import { PARTS } from '../../src/parts'
import { Review, type Track } from '../../src/review'
import { createRun, initPhysics } from '../../src/sim'
import type { Pose } from '../../src/types'

// During a run, a faint copy of the cargo repeats the last try on the same puzzle.
vi.mock('../../src/fx/paper', async () => {
  const { Texture } = await import('pixi.js')
  return { bake: () => new Texture() }
})
vi.mock('../../src/art', async () => {
  const { Texture } = await import('pixi.js')
  return { partArt: () => new Texture() }
})

let LastTry: typeof import('../../src/fx/lastTry').LastTry
let miss: typeof import('../../src/fx/miss')
let race: InstanceType<typeof LastTry>
// Loading Pixi can take longer than a test's 5 s on a cold start, so it happens here.
beforeAll(async () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ font: '', measureText: (t: string) => ({ width: t.length * 8 }) }) }) })
  const { Texture } = await import('pixi.js')
  vi.spyOn(Texture, 'from').mockImplementation(t => t as unknown as InstanceType<typeof Texture>)
  ;({ LastTry } = await import('../../src/fx/lastTry'))
  miss = await import('../../src/fx/miss')
  await initPhysics()
}, 60000)
afterAll(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })
beforeEach(() => {
  race = new LastTry()
  race.mount({ kind: 'marble' }, 'Gali')
})

const at = (x: number, y = 100, angle = 0): Pose => ({ x, y, angle })
// A try that rolls right at `speed` px a step for `steps` steps.
const roll = (speed: number, steps = 200, ended = true): Track => ({ poses: Array.from({ length: steps }, (_, i) => at(100 + speed * i)), ended })
const live = (step: number) => at(100 + step)

describe('the last try runs beside the new one', () => {
  test('two runs that move as one show nothing', () => {
    race.show(roll(1))
    for (let i = 0; i < 260; i++) {
      race.sync(i, live(Math.min(i, 199)), 1)
      expect(race.drawn).toBeUndefined()
    }
  })
  test('once they part, it is where the last try was at that very step, and grows clearer', () => {
    race.show(roll(2))
    race.sync(3, live(3), 1)
    expect(race.drawn).toBeUndefined()
    let before = 0
    for (let i = 4; i < 60; i++) {
      race.sync(i, live(i), 1)
      expect(race.drawn).toMatchObject({ x: 100 + 2 * i, y: 100 })
      expect(race.drawn!.alpha).toBeGreaterThanOrEqual(before)
      if (i === 4) expect(race.drawn!.alpha).toBeLessThan(.2)
      before = race.drawn!.alpha
    }
    expect(before).toBe(1)
  })
  test('its name comes once the two are clearly apart, stays for a second and a half, and goes', () => {
    const named = (step: number) => { race.sync(step, live(step), 1); return race.drawn!.named }
    // Two steps past half a marble's width apart.
    const clear = PARTS.marble.w / 2 + 2
    race.show(roll(2))
    for (let i = 4; i < clear; i++) expect(named(i)).toBeLessThan(.1)
    expect(named(clear + 20)).toBe(1)
    expect(named(clear + 60)).toBe(1)
    expect(named(clear + 80)).toBeLessThan(1)
    expect(named(clear + 90)).toBe(0)
    expect(named(clear + 180)).toBe(0)
    // The next race has its own clock: here the two part later, and the name comes then.
    race.show(roll(1.2))
    expect(named(clear + 60)).toBe(0)
    for (let i = 0; i < 125; i++) race.sync(i, live(i), 1)
    expect(named(125)).toBe(1)
  })
  test('its name fades with it when the two meet again', () => {
    race.show({ poses: [at(160)], ended: true })
    for (let i = 0; i < 40; i++) race.sync(i, at(100), 1)
    expect(race.drawn).toMatchObject({ alpha: 1, named: 1 })
    race.sync(40, at(155), 1)
    expect(race.drawn!.alpha).toBeLessThan(.2)
    expect(race.drawn!.named).toBeLessThan(.4)
  })
  // The name's box, with the live cargo at (x, y) and the last try's this far from it.
  const name = (x: number, y: number, dx: number, dy: number, factor = 1) => {
    race.show({ poses: [at(x + dx, y + dy)], ended: true })
    race.sync(0, at(x, y), factor)
    const { label } = race
    return { x: label.x, y: label.y, w: label.width, h: label.height }
  }
  test('the name keeps outside the ring, away from the live cargo, and slides round without a jump', () => {
    let last: { x: number, y: number } | undefined
    for (let deg = 0; deg <= 360; deg += 2) {
      const dx = 60 * Math.cos(deg * Math.PI / 180), dy = 60 * Math.sin(deg * Math.PI / 180), n = name(600, 300, dx, dy)
      const off = { x: n.x - 600 - dx, y: n.y - 300 - dy }
      expect(off.x * dx + off.y * dy, `${deg}°`).toBeGreaterThan(0)
      const gap = Math.hypot(Math.max(0, Math.abs(off.x) - n.w / 2), Math.max(0, Math.abs(off.y) - n.h / 2))
      expect(gap, `${deg}°`).toBeGreaterThan(Math.hypot(PARTS.marble.w, PARTS.marble.h) / 2 + 6)
      if (last) expect(Math.hypot(off.x - last.x, off.y - last.y), `${deg}°`).toBeLessThan(6)
      last = off
    }
  })
  test('the name stays on the board, also when it is drawn bigger on a phone', () => {
    for (const factor of [1, .56, .42]) for (const [x, y] of [[600, 20], [600, 580], [30, 300], [1170, 300], [20, 20], [1180, 580]]) {
      for (const [dx, dy] of [[60, 0], [-60, 0], [0, 60], [0, -60]]) {
        const n = name(x, y, dx, dy, factor)
        expect(n.x - n.w / 2).toBeGreaterThanOrEqual(0)
        expect(n.x + n.w / 2).toBeLessThanOrEqual(1200)
        expect(n.y - n.h / 2).toBeGreaterThanOrEqual(0)
        expect(n.y + n.h / 2).toBeLessThanOrEqual(600)
      }
    }
  })
  test('a try that ended waits where it ended; one that was cut short fades out there', () => {
    race.show(roll(2, 50))
    race.sync(200, live(200), 1)
    expect(race.drawn).toMatchObject({ x: 198, alpha: 1 })
    race.show(roll(2, 50, false))
    race.sync(30, live(30), 1)
    expect(race.drawn!.alpha).toBe(1)
    race.sync(45, live(45), 1)
    expect(race.drawn!.alpha).toBeCloseTo(5 / 18)
    race.sync(50, live(50), 1)
    expect(race.drawn).toBeUndefined()
  })
  test('a marble that only rolled further is in the same place', () => {
    race.show({ poses: [at(100, 100, 40)], ended: true })
    race.sync(0, at(100, 100, 0), 1)
    expect(race.drawn).toBeUndefined()
  })
  test('its name is drawn afresh once other notes have pushed it out of the cache', () => {
    race.show(roll(2))
    race.sync(60, live(60), 1)
    const { label } = race, old = label.texture
    for (let i = 0; i < miss.NOTE_CACHE; i++) miss.slate(`${i} cm short`)
    expect(old.destroyed).toBe(true)
    race.sync(61, live(61), 1)
    expect(label.texture.destroyed).toBe(false)
  })
  test('scrubbing back to before they part hides it, and forward again shows the same', () => {
    race.show(roll(2))
    race.sync(4, live(4), 1); race.sync(40, live(40), 1)
    const seen = race.drawn
    race.sync(2, live(2), 1)
    expect(race.drawn).toBeUndefined()
    race.sync(40, live(40), 1)
    expect(race.drawn).toEqual(seen)
  })
  test('the end of the race, a lost cargo and a board without one show nothing', () => {
    race.show(roll(2))
    race.sync(40, undefined, 1)
    expect(race.drawn).toBeUndefined()
    race.sync(40, live(40), 1)
    expect(race.drawn).toBeDefined()
    race.show()
    expect(race.drawn).toBeUndefined()
    race.sync(41, live(41), 1)
    expect(race.drawn).toBeUndefined()
    // A new board starts without a race, and one without a cargo never has one.
    race.show(roll(2))
    race.mount({ kind: 'chai' }, 'Rasoi')
    race.sync(40, live(40), 1)
    expect(race.drawn).toBeUndefined()
    race.mount(undefined, 'Gali')
    race.show(roll(2))
    race.sync(40, live(40), 1)
    expect(race.drawn).toBeUndefined()
  })
})

describe('what the tape hands to the next run', () => {
  test('the cargo’s pose at every step, and whether the run got to its end', () => {
    const l = levels.find(l => l.id === 'gali6')!, run = createRun(l, l.solutions.cheap), tape = new Review(run), seen = [run.frame().poses[l.goal!.target]]
    for (let i = 0; i < 20; i++) seen.push(tape.next().poses[l.goal!.target])
    expect(tape.track(l.goal!.target)).toEqual({ poses: seen, ended: false })
    while (tape.next().status === 'running');
    const all = tape.track(l.goal!.target)
    expect(all.ended).toBe(true)
    expect(all.poses).toHaveLength(run.frame().step + 1)
    expect(all.poses.slice(0, 21)).toEqual(seen)
    run.free()
  })
  test('the tape holds the longest run of every puzzle, so its first pose is step 0', () => {
    for (const l of [...levels, ...dailies]) {
      const pieces = l.fixtures.length + Object.values(l.stock).reduce((a, b) => a + b!, 0)
      expect(l.limit, l.id).toBeLessThan(Math.min(1081, Math.floor(45000 / pieces)))
    }
  })
})
