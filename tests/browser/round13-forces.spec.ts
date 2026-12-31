import { expect, test, type Page } from '../console'

// Round thirteen: the physics made readable while it runs. The force overlay (fan streaks, the
// carry tilt gauge, the hold ring) always draws; slow motion near the goal and the settle beat
// after a win stay off in the e2e build unless the page asks with ?settle=1, and off under
// reduced motion, so older specs keep their timing.
type Forces = { streaks: number, tilt?: 'steady' | 'amber' | 'red', hold?: number }
type Extra = { forces(): Forces, settling(): boolean, rate(): number, cutaway(): boolean, book(): { tries: number } }
const qa = (page: Page) => ({
  forces: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.forces()),
  settling: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.settling()),
  rate: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.rate()),
  tries: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.book().tries),
})
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function open(page: Page, query = '') {
  await page.goto(process.env.JUGAAD_PREVIEW! + query)
  await button(page, 'Play').waitFor()
}
// Note the lowest display rate and whether the settle beat ever ran, however briefly.
const watch = (page: Page) => page.evaluate(() => {
  const w = window as unknown as { seen: { low: number, settled: boolean }, qa: Extra }
  w.seen = { low: 1, settled: false }
  const tick = () => {
    w.seen.low = Math.min(w.seen.low, w.qa.rate())
    if (w.qa.settling()) w.seen.settled = true
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
})
const seen = (page: Page) => page.evaluate(() => (window as unknown as { seen: { low: number, settled: boolean } }).seen)

test('a powered fan shows its push while building and while running', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.qa.load('chhat5', 'cheap'))
  // Building: faint, still streaks in the real zone.
  await expect.poll(async () => (await qa(page).forces()).streaks).toBeGreaterThan(0)
  await button(page, 'Chalo!').click()
  await expect.poll(async () => (await qa(page).forces()).streaks, { timeout: 5000 }).toBeGreaterThan(0)
})

test('an unpowered board draws no streaks', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.qa.load('gali1', 'cheap'))
  expect((await qa(page).forces()).streaks).toBe(0)
})

test('a carry run shows the tilt gauge and a hold goal fills its ring', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.qa.load('gali7', 'cheap'))
  expect((await qa(page).forces()).tilt).toBeUndefined()
  await button(page, 'Chalo!').click()
  await expect.poll(async () => (await qa(page).forces()).tilt, { timeout: 5000 }).toMatch(/steady|amber|red/)
  await expect.poll(async () => (await qa(page).forces()).hold ?? 0, { timeout: 30000 }).toBeGreaterThan(0)
  await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 30000 })
})

test('the clock counts a hold only on a puzzle that has one', async ({ page }) => {
  await open(page)
  const clock = async (id: string) => page.evaluate(async id => {
    const { qa } = window as unknown as { qa: { load(id: string): Promise<void>, at(steps: number): string } }
    await qa.load(id)
    qa.at(6)
    return document.getElementById('timer')!.textContent
  }, id)
  for (const id of ['rasoi4', 'rasoi6', 'rasoi8', 'gali1']) expect(await clock(id), id).toMatch(/^\d+\.\d s left$/)
  expect(await clock('rasoi1')).toMatch(/^\d+\.\d s left · Hold 0\.0 \/ 1 s$/)
})

test.describe('with motion, no flag', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('the e2e build keeps slow motion and the settle beat off', async ({ page }) => {
    await open(page)
    await watch(page)
    await page.evaluate(() => window.qa.load('gali1', 'cheap'))
    await button(page, 'Chalo!').click()
    await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 18000 })
    expect(await seen(page)).toEqual({ low: 1, settled: false })
  })
})

test('reduced motion skips both, even with the flag', async ({ page }) => {
  await open(page, '?settle=1')
  await watch(page)
  await page.evaluate(() => window.qa.load('gali1', 'cheap'))
  await button(page, 'Chalo!').click()
  await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 18000 })
  expect(await seen(page)).toEqual({ low: 1, settled: false })
})

test.describe('with motion and ?settle=1', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('the board slows near the goal, the cargo settles, then the replay and the stamp; tries and the tape are untouched', async ({ page }) => {
    await open(page, '?settle=1&actionreplay=1')
    await watch(page)
    await page.evaluate(() => window.qa.load('gali1', 'cheap'))
    await button(page, 'Chalo!').click()
    await expect.poll(() => qa(page).settling(), { timeout: 18000, intervals: [50] }).toBe(true)
    const end = await page.locator('#scrub').getAttribute('max')
    // While it settles, the stamp waits and the scrubber still ends on the winning frame.
    await expect(page.locator('.stamp.won')).toHaveCount(0)
    await expect(page.locator('#action-replay')).toBeVisible({ timeout: 4000 })
    expect(await qa(page).settling()).toBe(false)
    await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 6000 })
    const s = await seen(page)
    expect(s.settled).toBe(true)
    expect(s.low).toBeLessThan(.6)
    expect(await page.locator('#scrub').getAttribute('max')).toBe(end)
    expect(await qa(page).tries()).toBe(1)
  })

  test('a tap skips the settle beat to the stamp when there is no replay', async ({ page }) => {
    await open(page, '?settle=1')
    await page.evaluate(() => window.qa.load('gali1', 'cheap'))
    await button(page, 'Chalo!').click()
    await expect.poll(() => qa(page).settling(), { timeout: 18000, intervals: [50] }).toBe(true)
    await page.locator('#stage>canvas').click({ position: { x: 40, y: 40 } })
    await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 1500 })
    expect(await qa(page).settling()).toBe(false)
    expect(await qa(page).tries()).toBe(1)
  })

  test('a miss is never settled, and Review still scrubs only recorded frames', async ({ page }) => {
    await open(page, '?settle=1')
    await watch(page)
    await page.evaluate(() => window.qa.load('gali1'))
    await button(page, 'Chalo!').click()
    await expect(page.getByText('TRY AGAIN', { exact: true })).toBeVisible({ timeout: 35000 })
    expect((await seen(page)).settled).toBe(false)
    const scrub = page.locator('#scrub')
    expect(Number(await scrub.inputValue())).toBeLessThanOrEqual(Number(await scrub.getAttribute('max')))
  })
})
