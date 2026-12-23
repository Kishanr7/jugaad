import { expect, test } from '../console'
import { destinationLayout, keepsSign } from '../../src/fx/goalBadge'
import { objective } from '../../src/guide'
import { levels } from '../../src/levels'
import { PARTS } from '../../src/parts'

test.use({ hasTouch: true, reducedMotion: 'reduce' })

for (const [width, height] of [[740, 360], [844, 390], [915, 412]]) {
  test(`the winning rule stays readable without hiding the puzzle at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto(process.env.JUGAAD_PREVIEW!)
    await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
    const card = page.locator('#goal-card')
    for (const id of ['chhat6', 'gali4', 'rasoi5', 'gali7', 'rasoi4']) {
      const l = levels.find(level => level.id === id)!, g = l.goal!
      const cargo = l.fixtures.find(p => p.id === g.target)!, { w, h } = PARTS[cargo.kind]
      const { art, badge, gauge } = destinationLayout(id, g, h)
      await page.evaluate(id => window.qa.load(id), id)
      const board = (await page.locator('#stage>canvas').boundingBox())!
      const header = page.locator('.mission span')
      await expect(header).toBeVisible()
      await expect(header).toHaveText(l.task)
      for (const step of ['open', 'reopen']) {
        if (step === 'reopen') {
          await page.locator('#stage').tap({ position: { x: 5, y: 5 } })
          await expect(card).toBeHidden()
          await header.tap()
        }
        const rule = card.locator('span')
        await expect(rule).toBeVisible()
        await expect(rule).toHaveText(objective(l))
        await expect(card.locator('em')).toBeVisible()
        const r = (await card.boundingBox())!
        expect(r.x >= board.x && r.y >= board.y && r.x + r.width <= board.x + board.width &&
          r.y + r.height <= board.y + board.height, id + ' card fits').toBe(true)
        const clear = (name: string, x: number, y: number, width: number, height: number) => {
          const sx = (v: number) => board.x + v * board.width / 1200
          const sy = (v: number) => board.y + v * board.height / 600
          expect(r.x >= sx(x + width / 2) || r.x + r.width <= sx(x - width / 2) ||
            r.y >= sy(y + height / 2) || r.y + r.height <= sy(y - height / 2), id + ' ' + step + ' covers ' + name).toBe(true)
        }
        clear('cargo', cargo.x, cargo.y, w, h)
        clear('green spot', g.x, g.y, g.w, g.h)
        clear('drawing', (art!.l + art!.r) / 2, (art!.t + art!.b) / 2, art!.r - art!.l, art!.b - art!.t)
        if (keepsSign(g)) clear('clock', badge.x, badge.y, 80, 56)
        if ((g.holdSteps ?? 1) > 1) clear('gold bar', gauge.x, gauge.y, 76, 10)
      }
    }
  })
}
