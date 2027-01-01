import { expect, test } from '../console'

for (const [width, height] of [[844, 390], [640, 320], [667, 375], [1200, 700]]) {
  test(`part pictures leave the price and stock count clear at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto(process.env.JUGAAD_PREVIEW!)
    await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
    for (const [id, kind] of [
      ['gali6', 'plank'], ['shuru6', 'plank'], ['gali4', 'bamboo'], ['chhat3', 'bamboo'],
      ['gali7', 'charpai'], ['chhat4', 'charpai'], ['chhat5', 'charpai'],
    ]) {
      await page.evaluate(id => window.qa.load(id), id)
      const card = page.locator(`#tray [data-kind="${kind}"]`)
      await expect(card.locator('i')).toHaveText(/^×\d+$/)
      // Measure the centred object-fit:contain image, excluding padding and letterboxing.
      const overlaps = await card.evaluate(el => {
        const art = el.querySelector(':scope > canvas') as HTMLCanvasElement
        const box = art.getBoundingClientRect(), inset = parseFloat(getComputedStyle(art).paddingTop)
        const scale = Math.min(box.width / art.width, (box.height - inset) / art.height)
        const left = box.x + (box.width - art.width * scale) / 2
        const top = box.y + inset + (box.height - inset - art.height * scale) / 2
        return [...el.querySelectorAll('strong, i')].filter(label => {
          const r = label.getBoundingClientRect()
          return left < r.right && left + art.width * scale > r.left && top < r.bottom && top + art.height * scale > r.top
        }).map(label => label.textContent)
      })
      expect.soft(overlaps, `${id} ${kind} covers a label`).toEqual([])
    }
  })
}
