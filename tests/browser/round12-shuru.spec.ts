import { expect, test, type Page } from '../console'
import { objective } from '../../src/guide'
import { levels } from '../../src/levels'
import type { Build, Point } from '../../src/types'

// Round twelve review: the path a brand-new player takes. A fresh save opens the picker on Shuru,
// the wheel snaps onto the chai by drag, the win earns three stars (the cheapest answer), and Next
// goes on to Shuru 2. Shuru 4 offers two goat spots, and a tap on the other spot moves the goat.
type Extra = { load(id: string): Promise<void>, current(): Build }
const qa = (page: Page) => ({
  load: (id: string) => page.evaluate(id => (window as unknown as { qa: Extra }).qa.load(id), id),
  current: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.current())
})
const byId = (id: string) => levels.find(l => l.id === id)!
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function board(page: Page, { x, y }: Point) {
  const box = (await page.locator('#stage>canvas').boundingBox())!
  return { x: box.x + box.width * x / 1200, y: box.y + box.height * y / 600 }
}
async function centre(page: Page, selector: string) {
  const box = (await page.locator(selector).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
async function drag(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) await page.mouse.move(from.x + (to.x - from.x) * i / 8, from.y + (to.y - from.y) * i / 8)
  await page.mouse.up()
}

test('a fresh save: picker, Shuru 1 by drag, three stars, then Next to Shuru 2', async ({ page }) => {
  const one = byId('shuru1'), two = byId('shuru2')
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').click()
  // Only Shuru 1 is open on a new save; every other world waits for the end of Shuru.
  await expect(page.locator('button[data-do="level-shuru1"]')).toBeEnabled()
  for (const id of ['shuru2', 'gali1', 'chhat1', 'rasoi1']) await expect(page.locator(`button[data-do="level-${id}"]`)).toBeDisabled()
  await page.locator('button[data-do="level-shuru1"]').click()
  await expect(page.locator('#root')).toHaveClass(/slotted/)
  // The goal card says the rule in plain words and, since round thirteen, the ★★★ price like any other board.
  const card = page.locator('#goal-card')
  await expect(card.locator('span')).toHaveText(objective(one))
  await expect(card.locator('span')).toContainText('just passing through counts')
  await expect(card.locator('em')).toHaveText('★★★ at ₹29 or less')
  await expect(page.locator('#money b')).toHaveCount(2)
  await expect(page.locator('#money em')).toHaveText('★★★ ≤ ₹29')
  // Drag the wheel to just off its spot: it snaps in, with its hinge to the chai.
  await drag(page, await centre(page, '#tray [data-kind=wheel]'), await board(page, { x: 214, y: 330 }))
  await expect.poll(() => qa(page).current()).toEqual(one.solutions.cheap)
  await button(page, 'Chalo!').click()
  await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 35000 })
  await expect(page.locator('#report [aria-label="3 of 3 stars"]')).toBeVisible()
  // Round thirteen: the wheel is the cheapest answer, so the card says so and names no price.
  await expect(page.locator('#report')).toContainText('Solved with the cheapest parts!')
  await expect(page.locator('#report')).not.toContainText(/★★★ at|Best price/)
  await page.getByRole('dialog').getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.locator('.mission span')).toHaveText(two.task)
  await expect(page.locator('#root')).toHaveClass(/slotted/)
  expect(await qa(page).current()).toEqual({ parts: [], joints: [] })
})

test('Shuru 4: two goat spots; with the goat in the wrong one, a tap on the other moves it', async ({ page }) => {
  const four = byId('shuru4')
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').waitFor()
  await qa(page).load('shuru4')
  const goat = '#tray [data-kind=goat]', toast = page.locator('#toast')
  const [behind, ahead] = four.slots!
  // Two spots take the goat, so a tap on the tray card asks which.
  await page.locator(goat).click()
  await expect(toast).toHaveText('Tap a spot for the goat')
  const right = await board(page, ahead)
  await page.mouse.click(right.x, right.y)
  await expect.poll(async () => (await qa(page).current()).parts.map(p => p.id)).toEqual(['ahead'])
  // The tray is out of goats now (the card reads aria-disabled, so press it by position): the
  // toast says how to move it, and the other spot takes it.
  const card = await centre(page, goat)
  await page.mouse.click(card.x, card.y)
  await expect(toast).toHaveText('The goat is on the board. Tap the other spot to move it there.')
  const left = await board(page, behind)
  await page.mouse.click(left.x, left.y)
  await expect.poll(() => qa(page).current()).toEqual(four.solutions.cheap)
  await button(page, 'Chalo!').click()
  await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 35000 })
})

test('Shuru 5: after a miss, picking up the next part clears the miss flag off its spot', async ({ page }) => {
  const [lift] = byId('shuru5').slots!
  const miss = () => page.evaluate(() => (window as unknown as { qa: { miss(): string } }).qa.miss())
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').waitFor()
  await qa(page).load('shuru5')
  // Round thirteen: Shuru 5 has two spots, so the tapped brick waits for one.
  await page.locator('#tray [data-kind=brick]').click()
  const spot = await board(page, lift)
  await page.mouse.click(spot.x, spot.y)
  await expect.poll(async () => (await qa(page).current()).parts.length).toBe(1)
  await button(page, 'Chalo!').click()
  await expect(page.getByText('TRY AGAIN', { exact: true })).toBeVisible({ timeout: 35000 })
  await page.getByRole('dialog').getByRole('button', { name: 'Tweak', exact: true }).click()
  await expect.poll(miss).toBe('hardly moved')
  const from = await centre(page, '#tray [data-kind=balloon]'), to = await board(page, lift)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: 6 })
  await expect.poll(miss).toBe('')
  await page.mouse.up()
  await expect.poll(async () => (await qa(page).current()).parts.map(p => p.kind)).toEqual(['balloon'])
})

test('Gali 1: the joined plank tip gives the star price and fits a small phone, clear of the toolbar', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 })
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').waitFor()
  await qa(page).load('gali1')
  const tip = page.locator('#tip')
  await expect(tip).toHaveText('Drag the plank here')
  await drag(page, await centre(page, '#tray [data-kind=plank]'), await board(page, byId('gali1').solutions.cheap.parts[0]))
  await expect(tip).toContainText('₹14 or less wins ★★★')
  const box = (await tip.boundingBox())!, stage = (await page.locator('#stage').boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(stage.x)
  expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width)
  const bar = await page.locator('#handle').boundingBox()
  if (bar) expect(box.y + box.height).toBeLessThanOrEqual(bar.y)
})
