import { expect, test } from '../console'
import { levels } from '../../src/levels'
import { PARTS } from '../../src/parts'

// Round fourteen: the goal card used to open right on top of the roof peg, the one piece that
// says how to fly the kite.
for (const [width, height] of [[1536, 730], [1200, 700], [844, 390], [667, 375]]) {
  test(`Chhat 5, Gali 7 and Rasoi 7 open with the card off every fixed brick at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto(process.env.JUGAAD_PREVIEW!)
    await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
    for (const id of ['chhat5', 'gali7', 'rasoi7']) {
      await page.evaluate(id => window.qa.load(id), id)
      const card = page.locator('#goal-card')
      await expect(card).toBeVisible()
      const r = (await card.boundingBox())!, board = (await page.locator('#stage>canvas').boundingBox())!
      const s = board.width / 1200
      for (const f of levels.find(l => l.id === id)!.fixtures.filter(f => f.kind === 'brick' || f.kind === 'fan')) {
        const x = board.x + f.x * s, y = board.y + f.y * s, w = PARTS[f.kind].w * s / 2, h = PARTS[f.kind].h * s / 2
        expect(r.x + r.width <= x - w || r.x >= x + w || r.y + r.height <= y - h || r.y >= y + h, `${id}: card covers ${f.id}`).toBe(true)
      }
    }
  })
}

test('Rasoi 3 says a nailed seesaw can’t tip and seats it on a hinge in one tap', async ({ page }) => {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
  await page.evaluate(() => window.qa.load('rasoi3'))
  const board = (await page.locator('#stage>canvas').boundingBox())!
  const from = (await page.locator('#tray [data-kind=bamboo]').boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(board.x + 606 * board.width / 1200, board.y + 383 * board.height / 600, { steps: 10 })
  await page.mouse.up()
  const note = page.locator('#joint-note')
  await expect(note).toContainText('so it can’t tip')
  await page.getByRole('button', { name: 'Hinge at centre +₹2', exact: true }).click()
  await expect(note).toBeHidden()
  await expect(page.locator('#money')).toContainText('₹12')
  const build = await page.evaluate(() => window.qa.current())
  expect(build.parts[0]).toMatchObject({ x: 600, y: 375 })
  expect(build.joints).toMatchObject([{ kind: 'hinge', ai: 0, b: 'post1', bi: 0 }])
})

for (const [width, height] of [[844, 390], [740, 360], [667, 375], [640, 320]]) {
  test(`every part of Gali 7, Chhat 5 and Rasoi 7 shows without scrolling the tray at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto(process.env.JUGAAD_PREVIEW!)
    await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
    for (const id of ['gali7', 'chhat5', 'rasoi7']) {
      await page.evaluate(id => window.qa.load(id), id)
      for (const card of await page.locator('#tray [data-kind]').all()) {
        await expect(card).toBeInViewport({ ratio: .99 })
        expect((await card.boundingBox())!.height).toBeGreaterThanOrEqual(44)
        expect((await card.locator('canvas').boundingBox())!.height).toBeGreaterThanOrEqual(28)
        const [t, c] = await card.evaluate(e => [e.closest('#tray')!, e].map(x => { const r = x.getBoundingClientRect(); return [r.top, r.bottom, r.left, r.right] }))
        expect(c[0] >= t[0] - 1 && c[1] <= t[1] + 1 && c[2] >= t[2] - 1 && c[3] <= t[3] + 1, `${id} ${await card.getAttribute('data-kind')}`).toBe(true)
      }
    }
  })
}

test('Rasoi 7 joins a second pole that landed only on the ladoo', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
  await page.evaluate(() => window.qa.load('rasoi7'))
  const board = (await page.locator('#stage>canvas').boundingBox())!
  for (const [x, y] of [[635, 381], [857, 373]]) {
    const from = (await page.locator('#tray [data-kind=bamboo]').boundingBox())!
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
    await page.mouse.down()
    await page.mouse.move(board.x + x * board.width / 1200, board.y + y * board.height / 600, { steps: 10 })
    await page.mouse.up()
  }
  await expect(page.locator('#joint-note')).toContainText('not to the other bamboo')
  const join = page.getByRole('button', { name: 'Join the bamboos', exact: true })
  await expect(join).toBeInViewport({ ratio: 1 })
  expect(await join.evaluate(b => b.scrollWidth <= b.clientWidth)).toBe(true)
  await join.click()
  await expect(page.locator('#joint-note')).toBeHidden()
  const build = await page.evaluate(() => window.qa.current())
  expect(build.joints.map(j => j.kind)).toEqual(['hinge', 'nail'])
  expect(build.joints.some(j => j.a === 'cargo' || j.b === 'cargo')).toBe(false)
})

test('Rasoi 3 centres a seesaw hinged to the edge of its brick', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 320 })
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
  await page.evaluate(() => window.qa.load('rasoi3'))
  const board = (await page.locator('#stage>canvas').boundingBox())!, from = (await page.locator('#tray [data-kind=bamboo]').boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(board.x + 600 * board.width / 1200, board.y + 361 * board.height / 600, { steps: 10 })
  await page.mouse.up()
  await expect(page.locator('#joint-note')).toContainText('hinged to the brick’s edge')
  const centre = page.getByRole('button', { name: 'Centre the hinge', exact: true })
  await expect(centre).toBeInViewport({ ratio: 1 })
  expect(await centre.evaluate(b => b.scrollWidth <= b.clientWidth)).toBe(true)
  await centre.click()
  await expect(page.locator('#joint-note')).toBeHidden()
  const { joints } = await page.evaluate(() => window.qa.current())
  expect(joints).toEqual([expect.objectContaining({ kind: 'hinge', ai: 0, bi: 0 })])
})
