import { expect, test, type Page } from '../console'
import { dailies, levels } from '../../src/levels'
import { PARTS } from '../../src/parts'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Level, Pose } from '../../src/types'

// From the second run on, a faint copy of the cargo repeats the last try, so the player sees what the
// tweak changed. Gali 6 runs for two seconds; these two builds miss the bell by different amounts.
const gali6 = levels.find(l => l.id === 'gali6')!, rasoi3 = levels.find(l => l.id === 'rasoi3')!, chhat7 = levels.find(l => l.id === 'chhat7')!, daily5 = dailies.find(l => l.id === 'daily5')!
const { cheap } = gali6.solutions
const low: Build = { ...cheap, parts: cheap.parts.map(p => p.id === 'p4' ? { ...p, x: p.x + 30 } : p) }
const high: Build = { ...cheap, joints: cheap.joints.slice(1) }

type Drawn = { x: number, y: number, alpha: number, named: number } | 'path' | undefined
type Qa = { qa: { open(l: Level, solution: 'cheap'): Promise<void>, link(): Promise<string>, race(): Drawn } }
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const drawn = (page: Page) => page.evaluate(() => (window as unknown as Qa).qa.race())
const over = (page: Page) => expect(page.getByText(/TRY AGAIN|JUGAAD!/)).toBeVisible({ timeout: 35000 })
async function start(page: Page) {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').waitFor()
}
async function chalo(page: Page, build: Build, l = gali6) {
  await page.evaluate(([l, cheap]) => (window as unknown as Qa).qa.open({ ...l, solutions: { ...l.solutions, cheap } }, 'cheap'), [l, build] as const)
  await button(page, 'Chalo!').click()
}
// Pause the run once it has reached this step, and scrub back to exactly there.
const pauseAt = (page: Page, step: number) => page.evaluate(step => new Promise<void>(done => {
  const look = () => {
    const scrub = document.getElementById('scrub') as HTMLInputElement
    if (Number(scrub.value) < step) return void requestAnimationFrame(look)
    document.querySelector<HTMLElement>('[data-do=pause]')!.click()
    scrub.value = String(step)
    scrub.dispatchEvent(new Event('input', { bubbles: true }))
    requestAnimationFrame(() => done())
  }
  look()
}), step)
// Everything the board drew of the last try, from Chalo! to the result card.
const wholeRun = (page: Page) => page.evaluate(() => new Promise<Drawn[]>(done => {
  const seen: Drawn[] = []
  const look = () => {
    seen.push((window as unknown as Qa).qa.race())
    if (document.querySelector('dialog[open]')) done(seen); else requestAnimationFrame(look)
  }
  look()
}))
// The few pixels round a point of the board.
async function pixels(page: Page, x: number, y: number) {
  const box = (await page.getByLabel('Contraption workbench').boundingBox())!, k = box.width / 1200
  const clip = { x: Math.round(box.x + x * k) - 6, y: Math.round(box.y + y * k) - 6, width: 12, height: 12 }
  return (await page.screenshot({ scale: 'css', clip })).toString('base64')
}
async function posesOf(build: Build, l = gali6) {
  await initPhysics()
  const run = createRun(l, build), poses: Pose[] = [run.frame().poses[l.goal!.target]]
  while (run.frame().status === 'running') poses.push(run.step().poses[l.goal!.target])
  run.free()
  return poses
}

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('the second run has the last try’s cargo beside it, at the very step it reached then', async ({ page }) => {
    await start(page)
    await chalo(page, low)
    expect((await wholeRun(page)).filter(Boolean)).toEqual([])
    await chalo(page, high)
    await pauseAt(page, 60)
    const last = (await posesOf(low))[60], now = (await posesOf(high))[60]
    expect(await drawn(page)).toMatchObject({ x: expect.closeTo(last.x, 3), y: expect.closeTo(last.y, 3), alpha: 1, named: 1 })
    expect(Math.hypot(last.x - now.x, last.y - now.y)).toBeGreaterThan(24)
    // The card shows the near miss alone.
    await button(page, 'Resume').click()
    await over(page)
    expect(await drawn(page)).toBeUndefined()
  })

  test('running the same build again shows nothing, and neither does another puzzle', async ({ page }) => {
    await start(page)
    await chalo(page, low)
    await over(page)
    await chalo(page, low)
    expect((await wholeRun(page)).filter(Boolean)).toEqual([])
    await chalo(page, { ...rasoi3.solutions.cheap, joints: [] }, rasoi3)
    expect((await wholeRun(page)).filter(Boolean)).toEqual([])
    // Back on the first puzzle, its own last try is still there.
    await chalo(page, high)
    expect((await wholeRun(page)).some(Boolean)).toBe(true)
  })

  test('a win is raced too, but its celebration is not', async ({ page }) => {
    await start(page)
    await chalo(page, low)
    await over(page)
    await chalo(page, cheap)
    const seen = await wholeRun(page)
    expect(seen.some(Boolean)).toBe(true)
    // Over a second passes between the win and its card, and the last try is gone for all of it.
    expect(seen.slice(-15).filter(Boolean)).toEqual([])
    await expect(page.getByText('JUGAAD!', { exact: true })).toBeVisible()
    await chalo(page, low)
    expect((await wholeRun(page)).some(Boolean)).toBe(true)
  })

  test('a run cut short by Reset is raced as far as it got', async ({ page }) => {
    await start(page)
    await chalo(page, low)
    await pauseAt(page, 50)
    await button(page, 'Reset').click()
    await chalo(page, high)
    await pauseAt(page, 40)
    expect(await drawn(page)).toBeTruthy()
    await button(page, 'Resume').click()
    // It ran a few steps past 50 before the pause took hold, and never as far as 80.
    await pauseAt(page, 80)
    expect(await drawn(page)).toBeUndefined()
  })

  test('the live cargo is drawn over the last try, never under it', async ({ page }) => {
    const { cheap } = chhat7.solutions, first = { ...cheap, parts: cheap.parts.map(p => p.id === 'p5' ? { ...p, x: p.x - 40 } : p) }, second = { ...cheap, joints: cheap.joints.slice(1) }
    // Halfway between these two crates is inside both.
    const last = (await posesOf(first, chhat7))[28], now = (await posesOf(second, chhat7))[28], gap = Math.hypot(last.x - now.x, last.y - now.y)
    expect(gap).toBeGreaterThan(PARTS.crate.h / 2)
    expect(gap).toBeLessThan(PARTS.crate.h * .7)
    await start(page)
    // The same frame with the last try and without it. Once more if a slow computer made the board plainer in between.
    await expect(async () => {
      await chalo(page, first, chhat7)
      await over(page)
      const shots: string[] = []
      // The second time, the last try is this very build, so there is nothing to show.
      for (const shown of [true, false]) {
        await chalo(page, second, chhat7)
        await pauseAt(page, 28)
        expect(!!await drawn(page)).toBe(shown)
        shots.push(await pixels(page, (last.x + now.x) / 2, (last.y + now.y) / 2))
      }
      expect(shots[0]).toBe(shots[1])
    }).toPass({ timeout: 40000 })
  })

  test('its name is drawn over the live pieces, which would cover all of it here', async ({ page }) => {
    const { cheap } = daily5.solutions, first = { ...cheap, joints: cheap.joints.slice(1) }
    await start(page)
    await expect(async () => {
      await chalo(page, first, daily5)
      await pauseAt(page, 120)
      const shots: string[] = []
      // From the second time on, the last try is this very build, so there is no name.
      for (const shown of [true, false, false]) {
        await chalo(page, cheap, daily5)
        await pauseAt(page, 89)
        expect(await drawn(page)).toEqual(shown ? expect.objectContaining({ named: 1 }) : undefined)
        shots.push(await pixels(page, 1037, 524))
      }
      expect(shots[1]).toBe(shots[2])
      expect(shots[0]).not.toBe(shots[1])
    }).toPass({ timeout: 40000 })
  })

  test('the picture for the bill leaves the last try out', async ({ page }) => {
    await start(page)
    await chalo(page, low)
    await over(page)
    await page.evaluate(() => {
      const w = window as unknown as Qa & { bills: { before: boolean, during: boolean }[] }, real = CanvasRenderingContext2D.prototype.drawImage
      w.bills = []
      let before = false
      const watch = () => { before = !!w.qa.race(); requestAnimationFrame(watch) }
      watch()
      CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
        if (this.canvas.width === 960 && this.canvas.height === 480) w.bills.push({ before, during: !!w.qa.race() })
        return (real as (...a: unknown[]) => void).apply(this, a)
      } as typeof real
    })
    await chalo(page, high)
    await over(page)
    const bills = await page.evaluate(() => (window as unknown as { bills: { before: boolean, during: boolean }[] }).bills)
    expect(bills.some(b => b.before)).toBe(true)
    expect(bills.filter(b => b.during)).toEqual([])
  })

  test('a shared build and a first-steps puzzle are run alone', async ({ page }) => {
    await start(page)
    const tutorial = { ...gali6, tutorial: true }
    await chalo(page, low, tutorial)
    await over(page)
    await chalo(page, high, tutorial)
    expect((await wholeRun(page)).filter(Boolean)).toEqual([])
    await chalo(page, low)
    await over(page)
    // Another machine on the same puzzle, so racing the last try here would show.
    const link = await page.evaluate(async ([l, cheap]) => {
      const { qa } = window as unknown as Qa
      await qa.open({ ...l, solutions: { ...l.solutions, cheap } }, 'cheap')
      return qa.link()
    }, [gali6, high] as const)
    await page.evaluate(link => { location.hash = link.slice(link.indexOf('#')) }, link)
    for (let i = 0; i < 2; i++) {
      await button(page, 'Watch it run').click()
      expect((await wholeRun(page)).filter(Boolean)).toEqual([])
      await page.getByRole('dialog').getByRole('button', { name: 'Replay', exact: true }).click()
    }
    // Watching it has not replaced the player's own last try.
    await chalo(page, high)
    expect((await wholeRun(page)).some(Boolean)).toBe(true)
  })
})

test('with reduced motion nothing extra moves: the last try’s dotted path stays up instead', async ({ page }) => {
  await start(page)
  await chalo(page, low)
  expect((await wholeRun(page)).filter(Boolean)).toEqual([])
  await page.getByRole('dialog').getByRole('button', { name: 'Tweak', exact: true }).click()
  await button(page, 'Chalo!').click()
  const seen = await wholeRun(page)
  expect(new Set(seen.slice(0, -1).filter(Boolean))).toEqual(new Set(['path']))
  expect(await drawn(page)).toBeUndefined()
})
