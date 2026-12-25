import { expect, test, type Page } from '../console'

async function bench(page: Page) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button('Play').waitFor()
  await page.evaluate(() => window.qa.load('gali1', 'cheap'))
  return button
}

test.describe('during the win celebration', () => {
  test.use({ reducedMotion: 'no-preference' })

  for (const review of ['replay', 'scrub']) {
    test(`a ${review} back to the end still shows the original result`, async ({ page }) => {
      const button = await bench(page)
      const scrub = page.locator('#scrub')
      await button('Chalo!').click()
      await button('Resume').waitFor({ timeout: 18000 })
      if (review === 'replay') {
        await button('Rewind').click()
        await button('Pause').click()
      } else {
        await scrub.press('Home')
      }
      // Stay on an earlier frame past the original 1250 ms reveal.
      await page.waitForTimeout(1400)
      await expect(page.locator('dialog')).toBeHidden()
      await expect(button('Reset')).toBeVisible()
      await expect(button('Result')).toBeHidden()
      await expect(button('Next level')).toBeHidden()
      if (review === 'replay') await button('Resume').click()
      else await scrub.press('End')
      await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 18000 })
      // Round twelve: the card no longer counts runs; runs are free.
      await expect(page.locator('#report')).not.toContainText(/\b\d+ tr(y|ies)\b/)
      await button('Close').click()
      await expect(button('Result')).toBeVisible()
      await expect(button('Next level')).toBeVisible()
    })
  }

  test('opening and closing the result through Options cancels the automatic reveal', async ({ page }) => {
    const button = await bench(page)
    await button('Chalo!').click()
    await button('Resume').waitFor({ timeout: 18000 })
    await button('Options').click()
    await expect(page.locator('.stamp.won')).toBeVisible()
    await button('Close').click()
    await page.waitForTimeout(1400)
    await expect(page.locator('dialog')).toBeHidden()
    await expect(button('Next level')).toBeVisible()
  })
})

test('Space activates Joins when focused and runs or resets on the board', async ({ page }) => {
  const button = await bench(page)
  await page.locator('#tray [data-do=joins]').press('Space')
  await expect(page.locator('dialog')).toContainText('Join two parts')
  await button('Got it').click()
  await expect(button('Chalo!')).toBeVisible()
  const canvas = page.locator('#stage>canvas')
  await canvas.press('Space')
  await expect(button('Reset')).toBeVisible()
  await canvas.press('Space')
  await expect(button('Chalo!')).toBeVisible()
})
