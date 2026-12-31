import { expect, test } from '../console'

test('in a wide, low window every button of the first screen is whole', async ({ page }) => {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  for (const [width, height] of [[1800, 690], [1920, 700], [2560, 720], [3440, 737]]) {
    await page.setViewportSize({ width, height })
    const lowest = await page.locator('.home nav button').evaluateAll(all => Math.max(...all.map(button => button.getBoundingClientRect().bottom)))
    expect(lowest, `${width}x${height}`).toBeLessThanOrEqual(height)
  }
})

test('on a short sideways screen every button of the first screen is whole and clear of the logo', async ({ page }) => {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  // Pixel 5, Pixel 9, Pixel 4a 5G, iPhone SE, iPhone 15 and the Galaxy Z Flip 6 cover, then small windows.
  for (const [width, height] of [[802, 293], [756, 308], [840, 312], [568, 320], [734, 343], [322, 308], [740, 280], [480, 320], [533, 400], [1200, 320]]) {
    await page.setViewportSize({ width, height })
    const wrong = await page.evaluate(() => {
      const logo = document.querySelector('.home h1')!.getBoundingClientRect()
      return [...document.querySelectorAll<HTMLElement>('.home button')].filter(button => {
        const r = button.getBoundingClientRect()
        const pressed = [.1, .5, .9].every(y => button.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height * y)))
        const whole = r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && Math.round(r.height) >= 44
        return !pressed || !whole || r.left < logo.right && r.right > logo.left && r.top < logo.bottom && r.bottom > logo.top
      }).map(button => button.dataset.do)
    })
    expect(wrong, `${width}x${height}`).toEqual([])
    if (width === 802 || width === 322) await page.screenshot({ path: `screenshots/home-short-${width}-${test.info().project.name}.png` })
  }
})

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
