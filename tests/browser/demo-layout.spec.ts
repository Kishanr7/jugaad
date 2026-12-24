import { expect, test } from '../console'

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  for (const reverse of [false, true]) {
    test(`band label clears the price from the ${reverse ? 'brick' : 'plank'} (${reducedMotion})`, async ({ page }) => {
      await page.setViewportSize({ width: 740, height: 360 })
      await page.emulateMedia({ reducedMotion })
      await page.goto(process.env.JUGAAD_PREVIEW!)
      await page.getByRole('button', { name: 'Sandbox', exact: true }).click()
      const canvas = page.locator('#stage>canvas')
      await expect(canvas).toBeVisible()
      const board = (await canvas.boundingBox())!
      const at = (x: number): [number, number] => [
        board.x + x * board.width / 1200, board.y + 340 * board.height / 600
      ]
      const pieces = [{ kind: 'brick', x: 565 }, { kind: 'plank', x: 965 }]
      if (reverse) pieces.reverse()
      for (const { kind, x } of pieces) {
        const card = page.locator(`#tray [data-kind="${kind}"]`)
        await card.scrollIntoViewIfNeeded()
        const box = (await card.boundingBox())!
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        await page.mouse.down()
        await page.mouse.move(...at(x), { steps: 6 })
        await page.mouse.up()
      }
      await page.locator('[data-hand="join"]').click()
      await page.locator('[data-hand="band"]').click()
      await page.mouse.click(...at(pieces[0].x))
      const layout = await page.locator('#demo-verb').evaluate(async label => {
        await new Promise(requestAnimationFrame)
        const toast = document.getElementById('toast')!
        const t = toast.getBoundingClientRect(), r = label.getBoundingClientRect()
        const b = document.getElementById('stage')!.getBoundingClientRect()
        return {
          text: label.textContent, price: toast.innerText,
          inside: r.width > 0 && r.left >= b.left && r.right <= b.right && r.top >= b.top && r.bottom <= b.bottom,
          clear: t.width > 0 && (r.right <= t.left || r.left >= t.right || r.bottom <= t.top || r.top >= t.bottom)
        }
      })
      expect(layout).toEqual({ text: 'pulls together', price: 'band · ₹5', inside: true, clear: true })
    })
  }
}
