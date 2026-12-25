import { expect, test, type Page } from '../console'

async function bench(page: Page, id: string, solution?: 'cheap' | 'obvious') {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
  await page.evaluate(([id, solution]) => window.qa.load(id!, solution as 'cheap' | undefined), [id, solution])
  const board = (await page.locator('#stage>canvas').boundingBox())!
  const xy = (x: number, y: number): [number, number] =>
    [board.x + board.width * x / 1200, board.y + board.height * y / 600]
  const drag = async (kind: string, x: number, y: number) => {
    const card = page.locator(`#tray [data-kind="${kind}"]`)
    await card.scrollIntoViewIfNeeded()
    const b = (await card.boundingBox())!
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await page.mouse.down()
    await page.mouse.move(...xy(x, y), { steps: 10 })
    await page.mouse.up()
  }
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  return { drag, xy, button }
}
const rot = (page: Page) => page.evaluate(() => window.qa.current().parts.map(p => p.rot))

test('a part turns both ways from the handle, by tap and by keys', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const { drag, button } = await bench(page, 'gali3')
  // A dropped part stays selected, so its handle is already showing.
  await drag('plank', 600, 300)
  await expect(button('Rotate back 15°')).toBeVisible()
  await button('Rotate back 15°').click()
  expect(await rot(page)).toEqual([23])
  await button('Rotate back 15°').click()
  expect(await rot(page)).toEqual([22])
  await button('Rotate 15°').click()
  expect(await rot(page)).toEqual([23])
  await page.keyboard.press('r')
  expect(await rot(page)).toEqual([0])
  await page.keyboard.press('Shift+R')
  expect(await rot(page)).toEqual([23])
  // The Join button still sits right after the clockwise button.
  const order = await page.locator('#handle>*').evaluateAll(list => list.map(b => (b as HTMLElement).dataset.do ?? (b as HTMLElement).dataset.hand))
  expect(order).toEqual(['rotate-back', 'rotate', 'join', 'flip', 'delete'])
})

test('after closing a win card the bottom bar offers the result and the next level', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const { button } = await bench(page, 'gali1', 'cheap')
  await button('Chalo!').click()
  const dialog = page.locator('dialog')
  await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 18000 })
  const next = dialog.getByRole('button', { name: 'Next', exact: true })
  expect(await next.evaluate(b => getComputedStyle(b).backgroundColor)).toBe('rgb(21, 100, 89)')
  await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(page.locator('footer').getByRole('button', { name: 'Next level', exact: true })).toBeVisible()
  await expect(page.locator('footer').getByRole('button', { name: 'Tweak', exact: true })).toBeVisible()
  await button('Result').click()
  await expect(page.locator('.stamp.won')).toBeVisible()
  await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  await page.locator('footer').getByRole('button', { name: 'Next level', exact: true }).click()
  await expect(page.locator('.mission b')).toHaveText('Gali 2')
  await expect(page.locator('footer .onward')).toBeHidden()
})

test('after closing a loss card the bottom bar offers Tweak and no way forward', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const { button } = await bench(page, 'chhat1')
  await button('Chalo!').click()
  await expect(page.locator('.stamp.lost')).toBeVisible({ timeout: 18000 })
  await page.locator('dialog').getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('footer .onward')).toBeHidden()
  await expect(button('Result')).toBeVisible()
  await page.locator('footer').getByRole('button', { name: 'Tweak', exact: true }).click()
  await expect(page.locator('#tray')).toBeVisible()
  await expect(button('Result')).toBeHidden()
})

test('the back arrow reads Levels on a laptop and fits as an icon on a sideways phone', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await bench(page, 'rasoi2')
  const back = page.locator('.hud [data-do=back]')
  await expect(back).toHaveAccessibleName('Levels')
  await expect(back.locator('span')).toBeVisible()
  const hud = page.locator('.hud')
  expect(await hud.evaluate(h => h.scrollWidth <= h.clientWidth)).toBe(true)
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(back.locator('span')).toBeHidden()
  await expect(back).toHaveAccessibleName('Levels')
  expect(await hud.evaluate(h => h.scrollWidth <= h.clientWidth)).toBe(true)
})

test('the tray ends with a Joins card that explains rope and band', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  // Round eleven: a puzzle lists only the joins its solutions use. Rasoi 1 uses both rope and band.
  await bench(page, 'rasoi1')
  const joins = page.locator('#tray [data-do=joins]')
  await joins.scrollIntoViewIfNeeded()
  await expect(joins).toContainText('Joins')
  await expect(joins).toHaveAccessibleName(/rope ₹3/)
  await joins.click()
  const dialog = page.locator('dialog')
  await expect(dialog).toContainText('Join two parts')
  await expect(dialog).toContainText('Rope · ₹3')
  await expect(dialog).toContainText('Rubber band · ₹5')
  await dialog.getByRole('button', { name: 'Got it', exact: true }).click()
  await expect(dialog).toBeHidden()
})

test('the board has a crisp edge and the world continues, dimmed, beside it', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 864 })
  await bench(page, 'rasoi1')
  const side = page.locator('#desk>.surround')
  await expect(side).toBeAttached()
  const stage = (await page.locator('#stage').boundingBox())!, desk = (await page.locator('#desk').boundingBox())!
  expect(stage.x - desk.x).toBeGreaterThan(60)
  expect(Number(await side.evaluate(c => getComputedStyle(c).opacity))).toBeLessThan(.5)
})
