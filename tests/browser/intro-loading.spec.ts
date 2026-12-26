import { expect, test } from '../console'
import { placeTutorialPlank, skipShuru } from './reference'

test.use({ reducedMotion: 'no-preference' })

test('a first drag while Rapier loads keeps the tutorial board in the editor', async ({ page }) => {
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  let blocked = false
  await page.route(/\/assets\/[^/]*rapier[^/]*\.js$/i, async route => {
    blocked = true
    await gate
    await route.continue()
  })
  try {
    await skipShuru(page)
    await page.goto(process.env.JUGAAD_PREVIEW! + '?intro=1')
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await page.getByRole('button', { name: /Gali 1,/ }).click()
    await expect(page.locator('#stage>canvas')).toBeVisible()
    await expect.poll(() => blocked).toBe(true)
    await placeTutorialPlank(page)
    expect(await page.evaluate(() => window.qa.current().joints[0]?.kind)).toBe('nail')
  } finally {
    release()
  }

  // hashes waits on the same physics promise as the intro. Check before the clip could finish.
  const played = await page.evaluate(async () => {
    await window.qa.hashes()
    return !!document.querySelector('#intro')
  })
  expect(played).toBe(false)
  await expect(page.locator('#tip')).toBeVisible()
  expect(await page.evaluate(() => window.qa.current().parts)).toHaveLength(1)
})
