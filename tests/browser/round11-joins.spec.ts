import { expect, test, type Page } from '../console'
import { levels } from '../../src/levels'
import type { Point } from '../../src/types'

// Round eleven: the Joins card in words, only the joins a puzzle needs, no silent rope,
// one sentence for changing a joint and a one-time line for a new join.
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function open(page: Page) {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').waitFor()
}
async function tap(page: Page, { x, y }: Point) {
  const board = (await page.locator('#stage>canvas').boundingBox())!
  await page.mouse.click(board.x + board.width * x / 1200, board.y + board.height * y / 600)
}
const gali1 = levels.find(l => l.id === 'gali1')!
const post = gali1.fixtures.find(f => f.id === 'post1')!, cargo = gali1.fixtures.find(f => f.id === 'cargo')!

test('Gali 1: tapping two dots that are apart makes no rope and says to make them touch', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.qa.load('gali1', 'cheap'))
  const before = await page.evaluate(() => window.qa.current())
  await tap(page, post)
  const choices = page.getByRole('group', { name: 'Choose a joint' })
  await expect(choices).toBeVisible()
  await expect(choices.locator('[data-hand=auto]')).toBeVisible()
  for (const kind of ['rope', 'band', 'nail', 'hinge']) await expect(choices.locator(`[data-hand=${kind}]`)).toBeHidden()
  await tap(page, cargo)
  await expect(page.locator('#toast')).toHaveText('Make the dots touch to nail or hinge them.')
  expect(await page.evaluate(() => window.qa.current())).toEqual(before)
})

test('Gali 1: a tap on the nail changes it, and its menu offers nail, hinge and Untie only', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.qa.load('gali1', 'cheap'))
  await tap(page, { x: post.x + 33, y: post.y })
  expect((await page.evaluate(() => window.qa.current())).joints[0].kind).toBe('hinge')
  const menu = page.getByRole('group', { name: 'Edit joint' })
  await expect(menu).toBeVisible()
  for (const kind of ['nail', 'hinge']) await expect(menu.locator(`[data-hand=${kind}]`)).toBeVisible()
  for (const kind of ['rope', 'band', 'auto']) await expect(menu.locator(`[data-hand=${kind}]`)).toBeHidden()
  await expect(menu.getByRole('button', { name: 'Untie' })).toBeVisible()
})

for (const [width, height] of [[1200, 700], [667, 375], [740, 360], [844, 390]]) {
  test(`the Joins card names each join and fits the tray at ${width}×${height}`, async ({ browser }) => {
    const phone = height < 540
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone, reducedMotion: 'reduce' })
    try {
      await open(page)
      const card = page.locator('#tray .joins')
      await page.evaluate(() => window.qa.load('gali1'))
      await expect(card).toHaveAccessibleName(/nail ₹2 fixes, hinge ₹4 turns/)
      await expect(card).not.toHaveAccessibleName(/rope|band/i)
      await expect(card.locator('.kinds .n')).toHaveText(['Nail', 'Hinge'])
      await expect(card).toContainText('How to join')
      // Two, three and four kinds. Round fourteen's Rasoi 7 needs no rope or band, so Rasoi 5 shows all four.
      for (const id of ['gali1', 'chhat5', 'rasoi5']) {
        await page.evaluate(id => window.qa.load(id), id)
        await card.scrollIntoViewIfNeeded()
        const side = await page.evaluate(() => !document.getElementById('root')!.classList.contains('bottom') &&
          getComputedStyle(document.querySelector('.bench footer')!).flexDirection === 'column')
        const sizes = await card.evaluate(c => {
          const box = c.getBoundingClientRect(), part = c.parentElement!.querySelector('[data-kind]')!.getBoundingClientRect()
          const inside = [...c.querySelectorAll('.kinds b, small')].filter(e => (e as HTMLElement).offsetParent)
            .every(e => { const r = e.getBoundingClientRect(); return r.left >= box.left - .5 && r.right <= box.right + .5 && r.top >= box.top - .5 && r.bottom <= box.bottom + .5 })
          const small = [...c.querySelectorAll('*')].filter(e => (e as HTMLElement).offsetParent && e.textContent!.trim() && parseFloat(getComputedStyle(e).fontSize) < 14)
          return { height: box.height, part: part.height, inside, small: small.length }
        })
        expect(sizes.inside, id).toBe(true)
        expect(sizes.small, id).toBe(0)
        expect(sizes.height, id).toBeLessThanOrEqual(sizes.part + .5)
        // The side tray keeps the names; the words stay in the accessible name.
        await expect(card.locator('.kinds .n').first()).toBeVisible()
        if (side) await expect(card.locator('.kinds .v').first()).toBeHidden()
        else await expect(card.locator('.kinds .v').first()).toBeVisible()
      }
      await page.screenshot({ path: `screenshots/round11-joins-${width}x${height}-${test.info().project.name}.png` })
    } finally { await page.close() }
  })
}

test('the Joins dialog and How to play list only the joins on offer, with one sentence for changing one', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.qa.load('gali1'))
  await page.locator('#tray .joins').click()
  const dialog = page.locator('dialog')
  await expect(dialog).toContainText('Keep Auto. It picks the Nail or the Hinge.')
  await expect(dialog).toContainText('Tap a joint to change or untie it.')
  await expect(dialog).not.toContainText('Rope')
  await expect(dialog).not.toContainText('Rubber band')
  await button(page, 'Got it').click()
  await page.evaluate(() => window.qa.load('rasoi1'))
  await page.locator('#tray .joins').click()
  await expect(dialog).toContainText('Keep Auto or pick Rope or Band.')
  await expect(dialog).toContainText('Rubber band · ₹5')
})

test('Chhat 5 names the rope once per save', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.qa.load('chhat5'))
  const line = page.locator('#join-new')
  await page.locator('#stage>canvas').dispatchEvent('pointerdown', { button: 0, pointerType: 'mouse' })
  await expect(line).toContainText('New join: Rope ₹3')
  await expect(line).toContainText('stops drifting apart')
  await expect(page.locator('#tray .joins')).toHaveAccessibleName(/rope ₹3/)
  // The save waits for its lock, so it can land just after the line does.
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('jugaad.4') ?? '{}').joinsMet)).toEqual(['rope'])
  await page.reload()
  await button(page, 'Play').waitFor()
  await page.evaluate(() => window.qa.load('chhat5'))
  await page.locator('#stage>canvas').dispatchEvent('pointerdown', { button: 0, pointerType: 'mouse' })
  await page.waitForTimeout(300)
  await expect(line).toHaveCount(0)
  // Rasoi 1 then brings in only the band.
  await page.evaluate(() => window.qa.load('rasoi1'))
  await page.locator('#stage>canvas').dispatchEvent('pointerdown', { button: 0, pointerType: 'mouse' })
  await expect(line).toContainText('New join: Rubber band ₹5')
  await expect(line).not.toContainText('Rope')
})
