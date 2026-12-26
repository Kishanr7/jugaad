import { expect, test, type Page } from '../console'
import { levels } from '../../src/levels'
import { PARTS } from '../../src/parts'
import { destinationLayout } from '../../src/fx/goalBadge'

// Round nine: the "what goes wrong" clip, the quiet board while building and the sideways phone layout.
// The e2e build turns the clip off unless the page asks for it with ?intro=1, so older tests are unchanged.
type Extra = { intro(): boolean, quiet(): number }
const extra = (page: Page) => ({
  intro: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.intro()),
  quiet: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.quiet())
})
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function open(page: Page, query = '') {
  await page.goto(process.env.JUGAAD_PREVIEW! + query)
  await button(page, 'Play').waitFor()
}
const saved = (page: Page) => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))

test.describe('the problem first', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('a first open plays the empty board, a tap skips it, the goal card follows and nothing is saved', async ({ page }) => {
    await open(page, '?intro=1')
    const qa = extra(page)
    const before = await saved(page)
    await page.evaluate(() => window.qa.load('gali3'))
    await expect(page.locator('#intro')).toBeVisible()
    await expect(page.locator('#intro')).toContainText('Without help…')
    expect(await qa.intro()).toBe(true)
    await expect(page.locator('#goal-card')).toBeHidden()
    expect((await page.evaluate(() => window.qa.current())).parts).toEqual([])
    const board = (await page.locator('#stage>canvas').boundingBox())!
    await page.mouse.click(board.x + board.width / 2, board.y + board.height / 2)
    await expect(page.locator('#intro')).toHaveCount(0)
    expect(await qa.intro()).toBe(false)
    // The skipping tap neither hides the goal card nor counts as a try.
    await expect(page.locator('#goal-card')).toBeVisible()
    expect(await saved(page)).toBe(before)
    // Once per puzzle per visit.
    await page.evaluate(() => window.qa.load('gali3'))
    expect(await qa.intro()).toBe(false)
    await expect(page.locator('#goal-card')).toBeVisible()
  })

  test('left alone the clip ends by itself within about three seconds, and a key also skips it', async ({ page }) => {
    await open(page, '?intro=1')
    const qa = extra(page)
    await page.evaluate(() => window.qa.load('gali4'))
    await expect(page.locator('#intro')).toBeVisible()
    await expect(page.locator('#intro')).toHaveCount(0, { timeout: 4000 })
    await expect(page.locator('#goal-card')).toBeVisible()
    await page.evaluate(() => window.qa.load('gali5'))
    expect(await qa.intro()).toBe(true)
    await page.keyboard.press('Space')
    expect(await qa.intro()).toBe(false)
    // Space only skipped: no run started and no try was spent.
    await expect(button(page, 'Chalo!')).toBeVisible()
  })

  test('the walkthrough tip still appears after the clip on Gali 1', async ({ page }) => {
    await open(page, '?intro=1')
    await page.evaluate(() => window.qa.load('gali1'))
    await expect(page.locator('#intro')).toBeVisible()
    await expect(page.locator('#tip')).toBeHidden()
    await expect(page.locator('#intro')).toHaveCount(0, { timeout: 4000 })
    await expect(page.locator('#tip')).not.toBeEmpty()
    await expect(page.locator('#tip')).toBeVisible()
  })

  test('share links and the sandbox never show it', async ({ page }) => {
    await open(page, '?intro=1')
    await page.evaluate(() => window.qa.load('sandbox'))
    expect(await extra(page).intro()).toBe(false)
    await page.evaluate(() => window.qa.load('gali6', 'cheap'))
    await page.keyboard.press('Escape')
    const link = await page.evaluate(() => window.qa.link())
    await page.goto(process.env.JUGAAD_PREVIEW! + '?intro=1' + link)
    await expect(button(page, 'Watch it run')).toBeVisible()
    expect(await extra(page).intro()).toBe(false)
    await button(page, 'Try to beat it').click()
    expect(await extra(page).intro()).toBe(false)
  })
})

test('reduced motion skips the clip', async ({ page }) => {
  await open(page, '?intro=1')
  await page.evaluate(() => window.qa.load('gali3'))
  expect(await extra(page).intro()).toBe(false)
  await expect(page.locator('#goal-card')).toBeVisible()
})

test.describe('a quiet board while building', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('recedes while building, comes back for the run and the result, recedes again on Reset', async ({ page }) => {
    await open(page)
    const qa = extra(page)
    await page.evaluate(() => window.qa.load('gali1', 'cheap'))
    await expect.poll(qa.quiet, { timeout: 2000 }).toBe(1)
    await button(page, 'Chalo!').click()
    // Back to the full scene in about 300 ms.
    await page.waitForTimeout(450)
    expect(await qa.quiet()).toBe(0)
    await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 18000 })
    expect(await qa.quiet()).toBe(0)
    await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click()
    await button(page, 'Tweak').click()
    await expect.poll(qa.quiet, { timeout: 2000 }).toBe(1)
    await page.screenshot({ path: 'screenshots/round9-quiet-' + test.info().project.name + '.png' })
  })

  test('a shared replay keeps the full scene', async ({ page }) => {
    await open(page)
    await page.evaluate(() => window.qa.load('gali2', 'cheap'))
    const link = await page.evaluate(() => window.qa.link())
    await page.goto(process.env.JUGAAD_PREVIEW! + link)
    await expect(button(page, 'Watch it run')).toBeVisible()
    await page.waitForTimeout(450)
    expect(await extra(page).quiet()).toBe(0)
  })
})

const overlap = (a: DOMRect, b: DOMRect) => a.left < b.right - .5 && b.left < a.right - .5 && a.top < b.bottom - .5 && b.top < a.bottom - .5

test('the goal card leaves the whole destination drawing in view', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 730 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  // The two walkthroughs have no goal card.
  for (const l of levels.filter(l => l.id !== 'gali1' && l.id !== 'gali2')) {
    await page.evaluate(id => window.qa.load(id), l.id)
    const g = l.goal!, cargo = l.fixtures.find(f => f.id === g.target)!
    const { art } = destinationLayout(l.id, g, PARTS[cargo.kind].h)
    const board = (await page.locator('#stage>canvas').boundingBox())!
    const card = page.locator('#goal-card')
    await expect(card).toBeVisible()
    const r = (await card.boundingBox())!
    const x = (v: number) => board.x + board.width * v / 1200
    const y = (v: number) => board.y + board.height * v / 600
    expect(r.x < x(art!.r) && r.x + r.width > x(art!.l) &&
      r.y < y(art!.b) && r.y + r.height > y(art!.t), l.id).toBe(false)
  }
})

for (const [width, height] of [[844, 390], [740, 360], [915, 412]]) {
  test(`a sideways phone at ${width}×${height} keeps the board clear and the controls thumb-sized`, async ({ browser }) => {
    const page = await browser.newPage({ hasTouch: true, viewport: { width, height }, reducedMotion: 'reduce' })
    await page.goto(process.env.JUGAAD_PREVIEW!)
    await button(page, 'Play').waitFor()
    await page.evaluate(() => window.qa.load('rasoi2'))
    const box = (sel: string) => page.locator(sel).evaluate(e => e.getBoundingClientRect().toJSON() as DOMRect)
    const stage = await box('#stage'), hud = await box('.hud'), footer = await box('footer')
    // The board takes most of the height left under the top bar.
    expect(stage.height).toBeGreaterThan((height - hud.height) * .86)
    expect(hud.height).toBeLessThanOrEqual(54)
    // Nothing from the bars sits on the board.
    expect(overlap(stage, hud), 'top bar on the board').toBe(false)
    expect(overlap(stage, footer), 'tray on the board').toBe(false)
    const controls = await page.locator('.hud :is(button,[role=button]):visible, footer :is(button,input):visible').evaluateAll(list =>
      list.map(e => ({ name: e.getAttribute('aria-label') ?? e.textContent, r: e.getBoundingClientRect().toJSON() as DOMRect })))
    for (const { name, r } of controls) {
      expect(overlap(r, stage), `${name} on the board`).toBe(false)
    }
    for (const sel of ['.hud button:visible', '.hud [role=button]:visible', '#tray .part', 'footer > button:visible']) {
      const sizes = await page.locator(sel).evaluateAll(list => list.map(e => e.getBoundingClientRect().toJSON() as DOMRect))
      for (const r of sizes) expect(Math.min(r.width, r.height), sel).toBeGreaterThanOrEqual(40)
    }
    // Text stays readable.
    const small = await page.locator('.hud, footer').evaluateAll(roots => roots.flatMap(root => [...root.querySelectorAll('*')]
      .filter(e => (e as HTMLElement).offsetParent && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()))
      .map(e => [e.textContent!.trim().slice(0, 20), parseFloat(getComputedStyle(e).fontSize)] as const)
      .filter(([, size]) => size < 14)))
    expect(small).toEqual([])
    // The tray scrolls when it holds more than fits, and the Joins card can be reached.
    const tray = page.locator('#tray')
    const joins = page.locator('#tray [data-do=joins]')
    await joins.scrollIntoViewIfNeeded()
    await expect(joins).toBeInViewport({ ratio: .9 })
    expect(await tray.evaluate(t => t.scrollHeight <= t.clientHeight || t.scrollTop > 0)).toBe(true)
    await page.screenshot({ path: `screenshots/round9-phone-${width}x${height}-${test.info().project.name}.png` })
    // After a win the post-run bar still fits beside the board.
    await page.evaluate(() => window.qa.load('gali1', 'cheap'))
    await button(page, 'Chalo!').tap()
    await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 18000 })
    await button(page, 'Close').tap()
    const after = await page.locator('footer :is(button,input):visible').evaluateAll(list => list.map(e => e.getBoundingClientRect().toJSON() as DOMRect))
    const board = await box('#stage')
    for (const r of after) {
      expect(r.left >= 0 && r.top >= 0 && r.right <= width + .5 && r.bottom <= height + .5).toBe(true)
      expect(overlap(r, board)).toBe(false)
      expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(40)
    }
    await expect(page.locator('footer').getByRole('button', { name: 'Next level', exact: true })).toBeVisible()
    await page.close()
  })
}
