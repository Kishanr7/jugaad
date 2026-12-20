import { test, expect, type Page } from '../console'

test.use({ hasTouch: true, viewport: { width: 844, height: 390 } })

test('See miss keeps speed and all replay controls reachable in landscape', async ({ page }) => {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.evaluate(() => window.qa.load('gali1'))
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Chalo!').tap()
  await button('See miss').tap({ timeout: 35000 })
  await checkControls(page,6)
  await page.setViewportSize({width:844,height:390})
  await button('Normal speed').tap()
  await expect(button('Slow motion')).toBeVisible()
  // Touch feedback scales the pressed button until the browser releases :active.
  await expect(button('Slow motion')).toHaveCSS('scale','none')
  await checkControls(page,6)
})

test('speed and Next level both fit after a landscape win', async ({page}) => {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.evaluate(() => window.qa.load('gali1','cheap'))
  await page.getByRole('button',{name:'Chalo!'}).tap()
  await expect(page.locator('.stamp.won')).toBeVisible({timeout:18000})
  await page.getByRole('button',{name:'Close',exact:true}).tap()
  await checkControls(page,7)
  await page.getByRole('button',{name:'Next level',exact:true}).tap()
  await expect(page.locator('.mission')).toContainText('Gali 2')
})

async function checkControls(page:Page, count:number) {
  const controls = page.locator('footer :is(button,input):visible')
  for (const [width, height] of [[844, 390], [640, 320], [590, 310]]) {
    await page.setViewportSize({ width, height })
    await expect(controls).toHaveCount(count)
    const boxes = await controls.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()))
    for (const [i, box] of boxes.entries()) {
      expect(box.width >= 44 && box.height >= 44, `control ${i} at ${width}×${height}: ${box.width}×${box.height}`).toBe(true)
      expect(box.left >= 0 && box.top >= 0 && box.right <= width && box.bottom <= height).toBe(true)
      for (const other of boxes.slice(i + 1)) {
        expect(box.right <= other.left || other.right <= box.left ||
          box.bottom <= other.top || other.bottom <= box.top).toBe(true)
      }
    }
  }
}
