import { expect, test } from '../console'
import { levels } from '../../src/levels'
import type { Point } from '../../src/types'

for (const [width, height, slots] of [[740, 360, 3], [844, 390, 3], [667, 375, 5], [1536, 730, 8]]) {
  test(`How to join is discoverable before scrolling on every board at ${width}×${height}`, async ({ browser }) => {
    const phone = height < 540
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone, reducedMotion: 'reduce' })
    try {
      await page.goto(process.env.JUGAAD_PREVIEW!)
      await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
      const tray = page.locator('#tray'), card = tray.locator('.joins'), shortcut = page.locator('.join-help')
      // Round twelve: Shuru's slot boards join by themselves and have no Joins card.
      for (const level of levels.filter(l => !l.slots?.length)) {
        await page.evaluate(id => window.qa.load(id), level.id)
        const initial = await tray.evaluate(tray => {
          const box = tray.getBoundingClientRect()
          const inside = (el: Element) => {
            const r = el.getBoundingClientRect()
            return r.left >= box.left && r.right <= box.right && r.top >= box.top && r.bottom <= box.bottom
          }
          const stock = [...tray.querySelectorAll('[data-kind]')]
          return { scroll: tray.scrollLeft + tray.scrollTop, visible: stock.filter(inside).length,
            minArt: Math.min(...stock.map(el => el.querySelector('canvas')!.getBoundingClientRect().height)),
            joins: inside(tray.querySelector('.joins')!) }
        })
        expect(initial.scroll, level.id).toBe(0)
        expect(initial.visible, level.id).toBeGreaterThanOrEqual(Math.min(slots, Object.keys(level.stock).length))
        expect(initial.minArt, level.id).toBeGreaterThanOrEqual(28)
        await expect(shortcut, level.id).toBeVisible({ visible: !initial.joins })
        const cue = initial.joins ? card : shortcut
        await expect(cue).toBeInViewport({ ratio: .99 })
        await expect(cue).toContainText('How to join')
        await expect(cue).toHaveAccessibleName(/How to join/)
        const bounds = (await cue.boundingBox())!
        expect(Math.min(bounds.width, bounds.height)).toBeGreaterThanOrEqual(40)
        if (level.id !== 'rasoi2') continue
        await cue.click()
        await expect(page.locator('.join-steps')).toContainText('Auto')
        await expect(page.getByRole('button', { name: 'Got it' })).toBeInViewport({ratio:.99})
        await expect(page.locator('.joins-book article').last()).toBeInViewport({ratio:.99})
        await page.getByRole('button', { name: 'Got it' }).click()
        await card.scrollIntoViewIfNeeded()
        await expect(card).toBeInViewport({ ratio: .99 })
        await expect(card).toContainText('How to join')
        await expect(shortcut).toBeHidden()
      }
    } finally { await page.close() }
  })
}

test('a fixture and a selected attached plank both let you start a join at a dot', async ({ page }) => {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
  const tapDot = async ({ x, y }: Point) => {
    const board = (await page.locator('#stage>canvas').boundingBox())!
    await page.mouse.click(board.x + board.width * x / 1200, board.y + board.height * y / 600)
  }
  const choices = page.getByRole('group', { name: 'Choose a joint' })
  await page.evaluate(() => window.qa.load('rasoi1'))
  await tapDot(levels.find(l => l.id === 'rasoi1')!.fixtures.find(p => p.kind === 'tiffin')!)
  for (const action of ['auto', 'rope', 'band']) await expect(choices.locator(`[data-hand=${action}]`)).toBeVisible()
  await page.evaluate(() => window.qa.load('gali1', 'cheap'))
  const plank = levels.find(l => l.id === 'gali1')!.solutions.cheap.parts.find(p => p.kind === 'plank')!
  await tapDot(plank)
  await expect(page.locator('#handle')).toBeVisible()
  await expect(page.locator('[data-hand=join]')).toBeHidden()
  await tapDot(plank)
  await expect(choices).toBeVisible()
})
