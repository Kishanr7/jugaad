import { expect, test } from '../console'
import { PARTS } from '../../src/parts'

for (const [width, height] of [[844, 390], [640, 320], [667, 375], [1200, 700]]) {
  test(`part pictures leave the price and stock count clear at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto(process.env.JUGAAD_PREVIEW!)
    await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
    for (const [id, kind] of [
      ['gali6', 'plank'], ['shuru6', 'plank'], ['gali4', 'bamboo'], ['chhat3', 'bamboo'],
      ['gali7', 'charpai'], ['chhat4', 'charpai'], ['chhat5', 'charpai'],
      ['rasoi1', 'roller'], ['rasoi5', 'roller'], ['daily9', 'roller'],
    ] as const) {
      await page.evaluate(id => window.qa.load(id), id)
      const card = page.locator(`#tray [data-kind="${kind}"]`)
      const name = `${id} ${PARTS[kind].name}`
      for (const selector of [':scope > canvas', 'strong', 'i']) {
        await expect(card.locator(selector), `${name} ${selector}`).toBeVisible()
      }
      await expect(card.locator('strong')).toHaveText(`₹${PARTS[kind].price}`)
      await expect(card.locator('i')).toHaveText(/^×\d+$/)
      // Measure the centred object-fit:contain image, excluding padding and letterboxing.
      const picture = await card.evaluate(el => {
        const art = el.querySelector(':scope > canvas') as HTMLCanvasElement
        const box = art.getBoundingClientRect(), inset = parseFloat(getComputedStyle(art).paddingTop)
        const scale = Math.min(box.width / art.width, (box.height - inset) / art.height)
        const w = art.width * scale, h = art.height * scale
        const left = box.x + (box.width - w) / 2
        const top = box.y + inset + (box.height - inset - h) / 2
        const labels = [...el.querySelectorAll('strong, i')].map(label => label.getBoundingClientRect())
        const pixels = art.getContext('2d')!.getImageData(0, 0, art.width, art.height).data
        return {
          w, h, painted: pixels.some((value, i) => i % 4 === 3 && value > 0),
          minLabelSize: Math.min(...labels.flatMap(r => [r.width, r.height])),
          overlaps: labels.some(r => left < r.right && left + w > r.left && top < r.bottom && top + h > r.top),
        }
      })
      expect.soft(picture.painted, `${name} blank canvas`).toBe(true)
      expect.soft(picture.w, `${name} width`).toBeGreaterThanOrEqual(28)
      expect.soft(picture.h, `${name} height`).toBeGreaterThanOrEqual(8)
      expect.soft(picture.minLabelSize, `${name} price or count`).toBeGreaterThanOrEqual(14)
      expect.soft(picture.overlaps, `${name} covers a label`).toBe(false)
    }
  })
}
