import { expect, test } from '../console'

for (const [width, height] of [[390, 844], [844, 390], [1440, 900]]) {
  test(`the welcome and its steps fit at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto(process.env.JUGAAD_PREVIEW!)
    const steps = page.locator('ol li:visible')
    // Puzzles are played sideways, so an upright phone hears that first.
    const copy = [...width < height ? ['Turn your phone sideways to play.'] : [], 'Drag scrap onto the board.', 'Snap it into place, or join two dots.', 'Press Chalo! and watch.']
    await expect(steps).toHaveCount(copy.length)
    for (const [i, line] of copy.entries()) await expect(steps.nth(i)).toContainText(line)
    for (const item of [
      page.getByText('Fix everyday problems with scrap. Build a contraption, press Chalo!, and let real physics decide.', { exact: true }),
      ...await steps.all(),
      ...['Play', 'Daily Jugaad', 'Sandbox'].map(name => page.getByRole('button', { name, exact: true })),
    ]) {
      await expect(item).toBeVisible()
      await expect(item).toBeInViewport({ ratio: 1 })
      expect(await item.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16)
    }
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await expect(page.locator('button[data-do^="level-gali"]')).toHaveCount(8)
  })
}
