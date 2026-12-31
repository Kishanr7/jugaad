import { expect, test } from '../console'
import { VERSION } from '../../src/links'

// The pages with a blocked file open outside the console guard, which would count the browser's own error for it.
const small = { viewport: { width: 844, height: 390 }, reducedMotion: 'reduce' } as const

for (const name of ['stage', 'WebGLRenderer']) {
  test(`when the ${name} file can't be downloaded, the message says so and Try again opens the level`, async ({ browser }) => {
    const page = await browser.newPage(small), file = new RegExp(`/${name}-[^/]*\\.js$`)
    await page.route(file, route => route.abort())
    await page.goto(process.env.JUGAAD_PREVIEW!)
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await page.locator('[data-do=level-shuru1]').click()
    const message = page.getByRole('dialog')
    await expect(message).toContainText('Download failed')
    await expect(message).not.toContainText('WebGL')
    // Offline, the game stays on the page and says so.
    await page.context().setOffline(true)
    await message.getByRole('button', { name: 'Try again' }).click()
    await expect(message).toContainText('still offline')
    await page.context().setOffline(false)
    await page.unroute(file)
    await message.getByRole('button', { name: 'Try again' }).click()
    await expect(page.locator('#stage>canvas')).toBeVisible()
    // Used once: a later reload starts on the first screen, as ever.
    expect(await page.evaluate(() => history.state)).toBeNull()
    await page.close()
  })
}

test("a friend's link is still there to try again after a failed download", async ({ browser }) => {
  const page = await browser.newPage(small), file = /\/stage-[^/]*\.js$/
  await page.route(file, route => route.abort())
  await page.goto(process.env.JUGAAD_PREVIEW! + '#c=u' + Buffer.from(JSON.stringify({ v: VERSION, l: 'sandbox', w: 1, p: [], j: [] })).toString('base64url'))
  await expect(page.getByRole('dialog')).toContainText('Download failed')
  await page.unroute(file)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('button', { name: 'Try to beat it' })).toBeVisible()
  await page.close()
})

// None at all, or refused once the first screen and Pixi's own check have had theirs, as after a graphics crash.
for (const [how, allowed] of [['missing', 0], ['refused partway', 2]] as const) test(`with WebGL ${how}, the message is still about WebGL`, async ({ page }) => {
  await page.addInitScript((allowed: number) => {
    const real = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof real>) {
      return args[0].startsWith('webgl') && allowed-- <= 0 ? null : real.apply(this, args)
    } as typeof real
  }, allowed)
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.locator('[data-do=level-shuru1]').click()
  await expect(page.getByRole('dialog')).toContainText('WebGL is unavailable')
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0)
})
