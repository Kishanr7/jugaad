import { expect, test, type Page } from '../console'
import { levels } from '../../src/levels'
import type { Build, Point } from '../../src/types'

// Four fixes from the design review of 30 December 2026.
test.use({ hasTouch: true, viewport: { width: 844, height: 390 } })

const shuru1 = levels.find(l => l.id === 'shuru1')!, spot = shuru1.slots![0], sky = { x: 600, y: 120 }
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const key = (page: Page, id: string) => page.locator(`[data-do=level-${id}]`)
const current = (page: Page) => page.evaluate(() => (window as unknown as { qa: { current(): Build } }).qa.current())
async function centre(page: Page, selector: string) {
  const box = (await page.locator(selector).boundingBox())!
  return [box.x + box.width / 2, box.y + box.height / 2] as const
}
async function board(page: Page, { x, y }: Point) {
  const box = (await page.locator('#stage>canvas').boundingBox())!
  return [box.x + box.width * x / 1200, box.y + box.height * y / 600] as const
}
async function start(page: Page) {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').waitFor()
}

test('an upright phone hears on home that puzzles are sideways, and at a puzzle what to do if the screen stays upright', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await start(page)
  const step = page.getByRole('listitem').filter({ hasText: 'Turn your phone sideways to play.' })
  await expect(step).toBeVisible()
  // The extra step leaves every button on the first screen of the smallest phone.
  const last = (await button(page, 'Sandbox').boundingBox())!
  expect(last.y + last.height).toBeLessThan(568)
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(step).toBeHidden()
  await page.setViewportSize({ width: 390, height: 844 })
  await button(page, 'Play').click()
  await key(page, 'shuru1').click()
  await expect(page.getByText('If the screen doesn’t turn, switch off rotation lock')).toBeVisible()
})

for (const [when, motion, gap] of [['while it slides in', 'no-preference', 0], ['a second later', 'reduce', 1000]] as const)
  test(`the help’s own steps: tap the part, then its spot ${when}, and it stays; the next tap takes it off`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion })
    await start(page)
    await page.evaluate(() => window.qa.load('shuru1'))
    const card = await centre(page, '#tray [data-kind=wheel]'), at = await board(page, spot)
    await page.touchscreen.tap(...card)
    await page.waitForTimeout(gap)
    await page.touchscreen.tap(...at)
    await expect(page.locator('#toast')).toHaveText('It’s in place. Tap it again to take it off.')
    expect(await current(page)).toEqual(shuru1.solutions.cheap)
    await page.touchscreen.tap(...at)
    await expect.poll(() => current(page)).toEqual({ parts: [], joints: [] })
  })

test('after another press or key, one tap takes a placed part off', async ({ page }) => {
  await start(page)
  await page.evaluate(() => window.qa.load('shuru1'))
  const card = await centre(page, '#tray [data-kind=wheel]'), at = await board(page, spot), away = await board(page, sky)
  for (const between of [() => page.touchscreen.tap(...away), () => page.keyboard.press('Escape')]) {
    await page.touchscreen.tap(...card)
    await expect.poll(() => current(page)).toEqual(shuru1.solutions.cheap)
    await between()
    await page.touchscreen.tap(...at)
    await expect.poll(() => current(page)).toEqual({ parts: [], joints: [] })
  }
})

test('a locked level says why on a click, on Enter and on a tap, aloud too, and stays shut', async ({ page }) => {
  await start(page)
  await button(page, 'Play').click()
  const why = 'Finish Shuru first, or try Shuru 6 five times', message = page.getByRole('status')
  await expect(key(page, 'gali1')).toBeDisabled()
  // Screen readers only read out changes to a region they already know.
  await expect(message).toHaveCount(1)
  const at = await centre(page, '[data-do=level-gali1]')
  await page.mouse.click(...at)
  await expect(message).toHaveText(why)
  await expect(message).toHaveText('')
  await key(page, 'gali1').focus()
  await page.keyboard.press('Enter')
  await expect(message).toHaveText(why)
  await page.mouse.click(...await centre(page, '[data-do=level-shuru2]'))
  await expect(message).toHaveText('Solve Shuru 1 or try it five times')
  // A simulated tap can lose its click, so tap until one lands.
  await expect(async () => {
    await page.touchscreen.tap(...at)
    await expect(message).toHaveText(why, { timeout: 300 })
  }).toPass({ timeout: 15000 })
  await expect(page.locator('#root')).toHaveClass('pick')
})

test('the board shows a ring when Tab reaches it, and none after a click, a tap or a change of window', async ({ page, browserName }) => {
  await start(page)
  await page.evaluate(() => window.qa.load('shuru1'))
  const canvas = page.locator('#stage>canvas'), at = await board(page, sky)
  const ring = () => page.locator('#stage').evaluate(e => getComputedStyle(e, '::after').borderTopStyle === 'solid')
  const tab = () => expect(async () => {
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
    await expect(canvas).toBeFocused({ timeout: 50 })
  }).toPass({ intervals: [0] })
  for (const press of [() => page.mouse.click(...at), () => page.touchscreen.tap(...at)]) {
    await canvas.evaluate((e: HTMLElement) => e.blur())
    await tab()
    expect(await ring()).toBe(true)
    await press()
    await expect(canvas).toBeFocused()
    expect(await ring()).toBe(false)
  }
  // Alt+Tab away and back: the page sees Alt, then the browser focuses the board again.
  await page.keyboard.press('Alt')
  await canvas.evaluate((e: HTMLElement) => { e.blur(); e.focus() })
  expect(await ring()).toBe(false)
})
