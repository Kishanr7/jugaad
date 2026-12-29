import { expect, test, type Page } from '../console'

async function fits(button: ReturnType<Page['getByRole']>) {
  await expect(button).toBeInViewport({ ratio: 1 })
  expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  expect(await button.evaluate(b => b.scrollWidth <= b.clientWidth)).toBe(true)
}

async function bench(page: Page, id: string) {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
  await page.evaluate(id => window.qa.load(id), id)
  const board = (await page.locator('#stage>canvas').boundingBox())!
  const xy = (x: number, y: number): [number, number] =>
    [board.x + board.width * x / 1200, board.y + board.height * y / 600]
  const drag = async (kind: string, x: number, y: number, hold = false) => {
    const card = page.locator(`#tray [data-kind="${kind}"]`)
    await card.scrollIntoViewIfNeeded()
    const b = (await card.boundingBox())!
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await page.mouse.down()
    await page.mouse.move(...xy(x, y), { steps: 10 })
    if (!hold) await page.mouse.up()
  }
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  return { drag, xy, button, note: page.locator('#joint-note') }
}

test('Gali 8 explains a stalled engine and lets the player repair just the drive hinge', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const { drag, button, note } = await bench(page, 'gali8')
  await drag('plank', 665, 315)
  await drag('plank', 285, 256)
  await drag('wheel', 195, 256)
  await drag('wheel', 375, 256)
  await expect(note).toBeHidden()
  await drag('engine', 154, 256)
  await expect(note).toContainText('nailed to the rim')
  await button('Chalo!').click()
  await expect(note).toBeHidden()
  await expect(page.locator('#report')).toContainText('wheel can’t spin', { timeout: 18000 })
  await button('Tweak').click()
  const fix = button('Hinge at centre +₹2')
  await fits(fix)
  await fix.press('Space')
  await expect(note).toBeHidden()
  await expect(page.locator('#money')).toContainText('₹222')
  await button('Chalo!').click()
  await expect(page.locator('.stamp.won')).toHaveText('JUGAAD!', { timeout: 18000 })
})

// Round fourteen: Rasoi 3's ladoo rests beside a single seesaw pole, so only Rasoi 7 still has a pole under it.
for (const [n, pivot, pole, y] of [[7, 635, 851, 381]]) {
  test(`Rasoi ${n} previews the ladoo nail and can release it without losing the pole joint`, async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 })
    const { drag, button, note } = await bench(page, `rasoi${n}`)
    await drag('bamboo', pivot, y)
    // Round eleven: Auto already hinges a beam's middle on the fixed post, so the pivot needs no tap.
    await drag('bamboo', pole, y, true)
    await expect(note).toContainText('Auto-nail on drop')
    await expect(note.locator('button')).toBeHidden()
    await page.mouse.up()
    await expect(note).toContainText('ladoo is nailed to the bamboo')
    const release = button('Free ladoo −₹2')
    await fits(release)
    await release.click()
    await expect(page.locator('#toast')).toHaveText('Ladoo released')
    await expect(note).toBeHidden()
    const joints = await page.evaluate(() => window.qa.current().joints)
    expect(joints.map(j => j.kind)).toEqual(['hinge', 'nail'])
    expect(joints.some(j => j.a === 'cargo' || j.b === 'cargo')).toBe(false)
    await button('Undo').click()
    await expect(release).toBeVisible()
    await button('Redo').click()
    await expect(note).toBeHidden()
  })
}
