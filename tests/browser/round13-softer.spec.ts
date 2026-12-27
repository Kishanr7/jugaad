import { expect, test, type Page } from '../console'
import { clue, first } from '../../src/clues'
import { levels } from '../../src/levels'
import { REVISION } from '../../src/levels/replaced'
import type { Point } from '../../src/types'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const byId = (id: string) => levels.find(l => l.id === id)!
async function load(page: Page, id: string) {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').waitFor()
  await page.evaluate(id => (window as unknown as { qa: { load(id: string): Promise<void> } }).qa.load(id), id)
  await expect(page.locator('#stage>canvas')).toBeVisible()
}

test('Shuru 1: two misses give only the first hint, the third gives the next, and Hint opens it sooner', async ({ page }) => {
  const one = byId('shuru1'), report = page.locator('#report'), advice = page.locator('.advice')
  await load(page, 'shuru1')
  await button(page, 'Hint').click()
  await expect(advice).toContainText(first(one))
  await button(page, 'Got it').click()
  await page.locator('#tray [data-kind=crate]').click()
  for (const n of [1, 2, 3]) {
    await button(page, 'Chalo!').click()
    await expect(page.getByText('TRY AGAIN', { exact: true })).toBeVisible({ timeout: 35000 })
    await expect(report).toContainText('The chai hardly moved toward the goal.')
    await expect(report).toContainText(n < 3 ? first(one) : clue(one))
    await expect(report).not.toContainText(n < 3 ? clue(one) : first(one))
    if (n === 1) {
      await page.getByRole('dialog').getByRole('button', { name: 'Hint', exact: true }).click()
      await expect(advice).toContainText(clue(one))
      await button(page, 'Got it').click()
    } else if (n === 2) await page.getByRole('dialog').getByRole('button', { name: 'Tweak', exact: true }).click()
  }
})

for (const [width, height] of [[844, 390], [740, 360], [667, 375]]) test(`at ${width}×${height} Shuru 6 shows every tray part, and no Shuru goal card covers a spot's label`, async ({ page }) => {
  await page.setViewportSize({ width, height })
  // One run each, so Shuru 5 and 6 show their price line and the card is at its tallest.
  await page.addInitScript(revision => localStorage.setItem('jugaad.4', JSON.stringify({ builds: {}, best: {}, winners: {}, tries: { shuru5: 1, shuru6: 1 }, lastDaily: 0, streak: 0, muted: true, wind: false, rain: false, revision })), REVISION)
  await load(page, 'shuru6')
  const tray = (await page.locator('#tray').boundingBox())!, parts = page.locator('#tray [data-kind]')
  await expect(parts).toHaveCount(4)
  for (const card of await parts.all()) {
    const b = (await card.boundingBox())!
    expect(b.height).toBeGreaterThanOrEqual(44)
    expect(b.x >= tray.x && b.x + b.width <= tray.x + tray.width && b.y >= tray.y && b.y + b.height <= tray.y + tray.height).toBe(true)
  }
  // The real label boxes, on every first-steps board.
  for (const id of ['shuru1', 'shuru2', 'shuru3', 'shuru4', 'shuru5', 'shuru6']) {
    await load(page, id)
    await expect(page.locator('#goal-card')).toBeVisible()
    await expect(page.locator('#goal-card em').first()).toBeVisible()
    const card = (await page.locator('#goal-card').boundingBox())!
    const labels = await page.evaluate(() => (window as unknown as { qa: { labels(): { a: Point, b: Point }[] } }).qa.labels())
    expect(labels.length, id).toBe(byId(id).slots!.length)
    for (const { a, b } of labels) expect(card.x >= b.x || card.x + card.width <= a.x || card.y >= b.y || card.y + card.height <= a.y, id).toBe(true)
  }
})
