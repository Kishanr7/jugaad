import { expect, test, type Page } from '../console'
import { dailies } from '../../src/levels'
import { REVISION } from '../../src/levels/replaced'

// Round eleven: the streak on the home Daily button, the shared score with a watch link,
// the shared daily's "Beat ₹N" card and tomorrow's teaser on the result card.
const EPOCH = Date.parse('2026-12-18T00:00:00Z')
const today = () => 1 + Math.floor((Date.now() - EPOCH) / 86400000)
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
function seed(page: Page, streak: number, lastDaily: number) {
  return page.addInitScript(([streak, lastDaily, revision]) => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem('jugaad.4', JSON.stringify({ builds: {}, best: {}, winners: {}, tries: {}, lastDaily, streak,
      muted: true, wind: false, rain: false, revision }))
  }, [streak, lastDaily, REVISION])
}
async function open(page: Page, hash = '') {
  await page.goto(process.env.JUGAAD_PREVIEW! + hash)
  await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
}

test('a live streak shows on the Daily button, and stays once today is played', async ({ page }) => {
  await seed(page, 3, today() - 1)
  await open(page)
  const daily = page.getByRole('button', { name: 'Daily Jugaad, 3-day streak', exact: true })
  await expect(daily).toBeVisible()
  await expect(daily.locator('.streak')).toHaveText('🔥 3')
  await expect(daily.locator('.streak')).toHaveCSS('box-shadow', 'none')
})

test('the streak stays on the Daily button after today is done', async ({ page }) => {
  await seed(page, 4, today())
  await open(page)
  await expect(page.getByRole('button', { name: 'Daily Jugaad, 4-day streak', exact: true }).locator('.streak')).toHaveText('🔥 4')
})

test('a one-day or broken streak shows the plain button', async ({ page }) => {
  await seed(page, 5, today() - 3)
  await open(page)
  await expect(button(page, 'Daily Jugaad')).toBeVisible()
  await expect(page.locator('.home .streak')).toHaveCount(0)
})

test('a daily win shares its score with a watch link, and tomorrow is named', async ({ page, browser }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: async (data: { text: string }) => {
    document.body.dataset.shared = data.text
  } }))
  await open(page)
  await page.getByRole('button', { name: /^Daily Jugaad/ }).click()
  const label = page.locator('.mission b')
  await expect(label).toHaveText(/^Daily #\d+$/)
  const n = Number((await label.innerText()).split('#')[1])
  const level = dailies[(n - 1) % dailies.length]
  await page.evaluate(id => window.qa.load(id, 'cheap'), level.id)
  await page.getByRole('button', { name: 'Chalo!' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('button', { name: 'Share score' })).toBeVisible({ timeout: 30000 })
  await expect(dialog.locator('.kal')).toHaveText(/^Tomorrow: \S/)
  await dialog.getByRole('button', { name: 'Share score' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-shared', new RegExp(`^Jugaad #${n} ✅ ₹\\d+ \\S+ · \\d+ tr(y|ies)\\nhttps?://\\S+/#c=[zu][A-Za-z0-9_-]+$`))
  const text = (await page.locator('body').getAttribute('data-shared'))!
  expect(text.length).toBeLessThan(450)
  const fragment = text.slice(text.indexOf('#c='))

  // A friend opens the link in a fresh browser: watch-only, the price to beat, and the same daily, fresh.
  const context = await browser.newContext({ viewport: { width: 1200, height: 700 }, reducedMotion: 'reduce' })
  const friend = await context.newPage()
  await friend.goto(process.env.JUGAAD_PREVIEW! + fragment)
  const card = friend.getByRole('dialog')
  await expect(card).toContainText('A shared daily', { timeout: 30000 })
  await expect(card).toContainText(/Beat ₹\d+/)
  await expect(card.getByRole('button', { name: 'Watch it run' })).toBeVisible()
  await card.getByRole('button', { name: 'Try this daily' }).click()
  await expect(friend.locator('.mission b')).toHaveText(`Daily #${n}`)
  await expect.poll(() => friend.evaluate(() => window.qa.current().parts.length)).toBe(0)
  await context.close()
})
