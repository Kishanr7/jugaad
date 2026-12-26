import { expect, test, type Page } from '../console'
import { levels } from '../../src/levels'

// Round eleven: the near miss on the board, and the win's action replay. The e2e build keeps the
// replay off unless the page asks for it with ?actionreplay=1, so older specs keep their timing.
type Extra = { miss(): string, cutaway(): boolean, reacting(): number | null, book(): { tries: number } }
const qa = (page: Page) => ({
  miss: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.miss()),
  cutaway: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.cutaway()),
  reacting: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.reacting()),
  tries: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.book().tries)
})
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function open(page: Page, query = '') {
  await page.goto(process.env.JUGAAD_PREVIEW! + query)
  await button(page, 'Play').waitFor()
}
// Note whether the band ever appears, however briefly.
const watchBand = (page: Page) => page.evaluate(() => {
  const w = window as unknown as { bandSeen: boolean }
  w.bandSeen = false
  new MutationObserver(() => { if (document.getElementById('action-replay')) w.bandSeen = true })
    .observe(document.body, { subtree: true, childList: true })
})
const bandSeen = (page: Page) => page.evaluate(() => (window as unknown as { bandSeen: boolean }).bandSeen)

test('a failed run freezes on its near miss, the chalk note says why, and the card says the same', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.qa.load('gali1'))
  await button(page, 'Chalo!').click()
  await expect(page.getByText('TRY AGAIN', { exact: true })).toBeVisible({ timeout: 35000 })
  // An empty bridge drops the ladoo to the street, where it rolls on under the thali.
  await expect(page.locator('#report')).toContainText('The ladoo rolled under the thali.')
  await expect(page.locator('#report')).not.toContainText('of the way')
  expect(await qa(page).miss()).toBe('rolled under the thali')
  // Frozen on the closest frame, not the last one: the scrubber sits short of its end.
  const scrub = page.locator('#scrub')
  expect(Number(await scrub.inputValue())).toBeLessThan(Number(await scrub.getAttribute('max')))
  // The note stays through Tweak, so the next edit has a direction, and the next run clears it.
  await page.getByRole('dialog').getByRole('button', { name: 'Tweak' }).click()
  await expect(button(page, 'Chalo!')).toBeVisible()
  expect(await qa(page).miss()).toBe('rolled under the thali')
  await button(page, 'Chalo!').click()
  await expect.poll(() => qa(page).miss()).toBe('')
  expect(await qa(page).tries()).toBe(2)
})

test('an edit clears the note', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.qa.load('chhat1'))
  await button(page, 'Chalo!').click()
  await expect(page.getByText('TRY AGAIN', { exact: true })).toBeVisible({ timeout: 8000 })
  await expect(page.locator('#report')).toContainText('The brick hardly moved toward the goal. It needs a push up.')
  // Nothing got closer, so the board shows where the machine ended up: the scrubber is at its end.
  await expect(page.locator('#scrub')).toHaveValue(await page.locator('#scrub').getAttribute('max') ?? '')
  expect(await qa(page).miss()).toBe('hardly moved')
  await page.getByRole('dialog').getByRole('button', { name: 'Tweak' }).click()
  await button(page, 'Options').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Clear build' }).click()
  await expect.poll(() => qa(page).miss()).toBe('')
})

test('under reduced motion a win goes straight to the stamp, with the still reaction drawn', async ({ page }) => {
  await open(page, '?actionreplay=1')
  await watchBand(page)
  await page.evaluate(() => window.qa.load('gali5', 'cheap'))
  await button(page, 'Chalo!').click()
  await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 18000 })
  expect(await bandSeen(page)).toBe(false)
  expect(await qa(page).reacting()).toBe(1)
})

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('the e2e build keeps the replay off without the flag', async ({ page }) => {
    await open(page)
    await watchBand(page)
    await page.evaluate(() => window.qa.load('gali1', 'cheap'))
    await button(page, 'Chalo!').click()
    await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 18000 })
    expect(await bandSeen(page)).toBe(false)
  })

  test('a win replays its last moments under the band, the hand closes, then the stamp lands', async ({ page }) => {
    await open(page, '?actionreplay=1')
    await page.evaluate(() => window.qa.load('gali5', 'cheap'))
    await button(page, 'Chalo!').click()
    const band = page.locator('#action-replay')
    await expect(band).toBeVisible({ timeout: 18000 })
    await expect(band).toContainText('Action replay')
    expect(await qa(page).cutaway()).toBe(true)
    await expect(page.locator('.stamp.won')).toHaveCount(0)
    await expect(band).toHaveCount(0, { timeout: 5000 })
    await expect(page.locator('.stamp.won')).toBeVisible()
    await expect(page.locator('.result .stars.pop b.on')).toHaveCount(3)
    // Round twelve: the card no longer counts runs; runs are free.
    await expect(page.locator('#report')).not.toContainText(/\b\d+ tr(y|ies)\b/)
    expect(await qa(page).reacting()).toBe(1)
    expect(await qa(page).tries()).toBe(1)
    await button(page, 'Close').click()
    await expect(button(page, 'Next level')).toBeVisible()
  })

  // Gali 6's bell hangs at the top of the board, and Gali 5's hand reaches in near the bottom.
  for (const id of ['gali6', 'gali5']) {
    test(`the band leaves the destination in view on ${id}`, async ({ page }) => {
      await open(page, '?actionreplay=1')
      await page.evaluate(id => window.qa.load(id, 'cheap'), id)
      await button(page, 'Chalo!').click()
      const band = page.locator('#action-replay')
      await expect(band).toBeVisible({ timeout: 18000 })
      const strip = (await band.boundingBox())!, board = (await page.locator('#stage>canvas').boundingBox())!
      const goal = levels.find(l => l.id === id)!.goal!, y = (v: number) => board.y + board.height * v / 600
      expect(y(goal.y + goal.h / 2) <= strip.y || y(goal.y - goal.h / 2) >= strip.y + strip.height).toBe(true)
    })
  }

  test('a key skips straight to the stamp without also running or resetting', async ({ page }) => {
    await open(page, '?actionreplay=1')
    await page.evaluate(() => window.qa.load('gali5', 'cheap'))
    await button(page, 'Chalo!').click()
    await expect(page.locator('#action-replay')).toBeVisible({ timeout: 18000 })
    await page.keyboard.press('Space')
    await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 1000 })
    await expect(page.locator('#action-replay')).toHaveCount(0)
    expect(await qa(page).cutaway()).toBe(false)
    expect(await qa(page).tries()).toBe(1)
  })

  test('a tap on the board skips too, and the tap presses nothing else', async ({ page }) => {
    await open(page, '?actionreplay=1')
    await page.evaluate(() => window.qa.load('gali5', 'cheap'))
    await button(page, 'Chalo!').click()
    await expect(page.locator('#action-replay')).toBeVisible({ timeout: 18000 })
    await page.locator('#stage>canvas').click({ position: { x: 40, y: 40 } })
    await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 1000 })
    // Round twelve: the card no longer counts runs; runs are free.
    await expect(page.locator('#report')).not.toContainText(/\b\d+ tr(y|ies)\b/)
  })
})
