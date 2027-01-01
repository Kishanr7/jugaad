import { expect, test, type Page } from '../console'
import { levels } from '../../src/levels'
import { verbFor } from '../../src/verbs'
import type { Kind, Point } from '../../src/types'

// Round ten: a verb on every tray card, the first-use demo, the look-ahead path and the free hint's
// pointer. The e2e build turns the path off unless the page asks for it with ?path=1.
type Focus = { kind: string, at: Point, radius: number }
type Dot = Point & { alpha: number }
type Extra = {
  path(): Dot[]
  pathNow(): Promise<{ points: Point[], steps: number, stop: string, dots: Dot[] }>
  pointing(): { ring: boolean, pulse: boolean }
  focus(): Focus | undefined
  demoSeen(kind: string): boolean
  book(): { pathOff: boolean, tries: number, best: unknown }
}
const qa = (page: Page) => ({
  path: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.path()),
  pathNow: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.pathNow()),
  focus: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.focus()),
  seen: (k: string) => page.evaluate(k => (window as unknown as { qa: Extra }).qa.demoSeen(k), k),
  book: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.book()),
  pointing: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.pointing())
})
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function open(page: Page, query = '') {
  await page.goto(process.env.JUGAAD_PREVIEW! + query)
  await button(page, 'Play').waitFor()
}
const saved = (page: Page) => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))

test('every tray card says what its part does, under its name', async ({ page }) => {
  await open(page)
  for (const l of levels) {
    await page.evaluate(id => window.qa.load(id), l.id)
    for (const kind of Object.keys(l.stock) as Kind[]) {
      const card = page.locator(`#tray [data-kind="${kind}"]`)
      await expect(card.locator('.verb')).toHaveText(verbFor(kind, l))
      await expect(card).toHaveAttribute('aria-label', new RegExp(`, ${verbFor(kind, l)}, ₹`))
    }
  }
  await page.evaluate(() => window.qa.load('gali1'))
  await page.getByRole('button', { name: /Plank,/ }).hover()
  await expect(page.getByRole('tooltip').locator('.verb')).toHaveText('spans gaps')
})

for (const [width, height] of [[740, 360], [844, 390], [667, 375]] as const) {
  // 740×360 and 844×390 put the tray beside the board in 64–80 px cards: too short for art, name
  // and verb at 14 px, so the verb lives in the card's name and the inspect panel there.
  const side = width / height >= 1.9
  test(`the phone tray at ${width}×${height} keeps the art readable${side ? ' and the verb in the name' : ' with the verb under it'}`, async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true })
    try {
      await open(page)
      for (const id of ['gali5', 'chhat6', 'rasoi8']) {
        await page.evaluate(id => window.qa.load(id), id)
        const l = levels.find(l => l.id === id)!
        const cards = await page.locator('#tray .part[data-kind]').evaluateAll(list => list.map(card => {
          const verb = card.querySelector('.verb') as HTMLElement, name = card.querySelector('span') as HTMLElement
          const art = card.querySelector('canvas') as HTMLElement
          const box = card.getBoundingClientRect(), v = verb.getBoundingClientRect(), n = name.getBoundingClientRect()
          return { kind: (card as HTMLElement).dataset.kind!, label: card.getAttribute('aria-label')!,
            shown: getComputedStyle(verb).display !== 'none', size: parseFloat(getComputedStyle(verb).fontSize),
            art: art.getBoundingClientRect().height,
            clipped: verb.scrollWidth > verb.clientWidth + 1, inside: v.bottom <= box.bottom + .5 && n.bottom <= v.top + 1.5 }
        }))
        for (const c of cards) {
          expect(c.art, `${id} ${c.kind} art`).toBeGreaterThanOrEqual(28)
          expect(c.label, `${id} ${c.kind}`).toContain(`, ${verbFor(c.kind as Kind, l)}, ₹`)
          if (side) { expect(c.shown, `${id} ${c.kind} verb off the side tray`).toBe(false); continue }
          expect(c.shown, `${id} ${c.kind}`).toBe(true)
          expect(c.size, c.kind).toBeGreaterThanOrEqual(14)
          expect(c.clipped, `${id} ${c.kind} verb cut off`).toBe(false)
          expect(c.inside, `${id} ${c.kind} verb inside its card, under the name`).toBe(true)
        }
      }
      await page.screenshot({ path: `screenshots/round10-tray-${width}x${height}.png` })
    } finally { await page.close() }
  })
}

test.describe('a first-use demo', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('plays once per part kind per visit, says its verb and leaves the build alone', async ({ page }) => {
    await open(page)
    await page.evaluate(() => window.qa.load('chhat1'))
    const before = await qa(page).book()
    await page.getByRole('button', { name: /Balloon,/ }).click()
    await expect(page.locator('#demo-verb')).toHaveText('floats up')
    expect(await qa(page).seen('balloon')).toBe(true)
    const placed = await page.evaluate(() => window.qa.current())
    // Wait for the placement itself to reach storage before comparing the
    // full saved state across the demo, including the cross-tab write lock.
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('jugaad.4') ?? '{}').builds?.chhat1
    )).toEqual(placed)
    const draft = await saved(page)
    await expect(page.locator('#demo-verb')).toHaveCount(0, { timeout: 2000 })
    // The demo only drew: the part sits where it landed.
    expect(await page.evaluate(() => window.qa.current())).toEqual(placed)
    expect(await saved(page)).toBe(draft)
    expect(await qa(page).book()).toEqual(before)
    await page.getByRole('button', { name: /Balloon,/ }).click()
    await expect(page.locator('#demo-verb')).toHaveCount(0)
    expect(await qa(page).book()).toEqual(before)
    // A plank has no action of its own, so no demo.
    await page.evaluate(() => window.qa.load('gali1'))
    const tutorial = await qa(page).book()
    await page.getByRole('button', { name: /Plank,/ }).click()
    await expect(page.locator('#demo-verb')).toHaveCount(0)
    // No tries were spent.
    expect(await qa(page).book()).toEqual(tutorial)
  })
  test('any tap ends it at once', async ({ page }) => {
    await open(page)
    await page.evaluate(() => window.qa.load('gali4'))
    await page.getByRole('button', { name: /Goat,/ }).click()
    await expect(page.locator('#demo-verb')).toHaveText('walks, pushes')
    const goat = (await page.evaluate(() => window.qa.current())).parts.find(p => p.kind === 'goat')!
    const board = (await page.locator('#stage>canvas').boundingBox())!
    const label = (await page.locator('#demo-verb').boundingBox())!
    // The goat walks right along the floor. Its label must leave that arrow clear.
    expect(label.x + label.width).toBeLessThan(board.x + board.width * goat.x / 1200)
    await page.locator('#money').click()
    await expect(page.locator('#demo-verb')).toHaveCount(0)
  })
})
test('with reduced motion the demo is a still arrow and its word', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.qa.load('chhat6'))
  await page.getByRole('button', { name: /Cooker,/ }).click()
  await expect(page.locator('#demo-verb')).toHaveText('kicks')
  await expect(page.locator('#demo-verb')).toHaveCount(0, { timeout: 2000 })
})

for (const [width,height] of [[1536,730],[844,390],[740,360],[667,375]]) {
  test(`a first lift leaves its arrow clear and its label inside the board at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({width,height})
    await open(page)
    await page.evaluate(() => window.qa.load('chhat1'))
    await page.locator('#tray [data-kind=balloon]').click()
    const layout = await page.locator('#demo-verb').evaluate(async label => {
      await new Promise(requestAnimationFrame)
      const r = label.getBoundingClientRect()
      const b = document.querySelector('#stage')!.getBoundingClientRect()
      const h = document.querySelector('#handle')!.getBoundingClientRect()
      return {
        inside: r.width > 0 && r.x >= b.x && r.right <= b.right && r.y >= b.y && r.bottom <= b.bottom,
        clear: r.right <= h.x || r.x >= h.right || r.bottom <= h.y || r.y >= h.bottom,
        arrowClear: h.y >= b.y + b.height / 2
      }
    })
    expect(layout, String(width)).toEqual({inside:true,clear:true,arrowClear:true})
    await page.mouse.wheel(0, -120)
    await expect(page.locator('#demo-verb')).toHaveCount(0, {timeout:900})
  })
}

test('a free hint clears the goal card and brings a distant ring back into view', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.qa.load('gali4'))
  const board = (await page.locator('#stage>canvas').boundingBox())!
  const {at} = (await qa(page).focus())!
  await page.mouse.move(board.x + (at.x < 600 ? board.width - 5 : 5), board.y + 5)
  for (let i=0;i<9;i++) await page.mouse.wheel(0,-120)
  await expect(button(page,'Reset zoom')).toBeVisible()
  await page.locator('.mission').click()
  await expect(page.locator('#goal-card')).toBeVisible()
  await button(page,'Hint').click()
  await button(page,'Got it').click()
  await expect(page.locator('#tray .hint-pulse')).toHaveCount(1)
  await expect(page.locator('#goal-card')).toBeHidden()
  await expect(button(page,'Reset zoom')).toBeHidden()
  expect((await qa(page).pointing()).ring).toBe(true)
})

test('the look-ahead path follows the build, stops short of the goal and can be turned off', async ({ page }) => {
  await open(page, '?path=1')
  const ask = qa(page)
  await page.evaluate(() => window.qa.load('gali2', 'cheap'))
  const before = await ask.book()
  await expect.poll(async () => (await ask.path()).length, { timeout: 3000 }).toBeGreaterThan(1)
  const drawn = await ask.path(), now = await ask.pathNow()
  expect(now.steps).toBeLessThanOrEqual(60)
  // What the board drew is the faded dotted line of this build's run, and it fades out at its end.
  expect(drawn).toEqual(now.dots)
  expect(drawn.at(-1)!.alpha).toBeLessThan(.2)
  expect(JSON.stringify(now)).not.toMatch(/success|failure/)
  await page.screenshot({ path: 'screenshots/round10-path.png' })
  // A different build draws a new path after a short pause.
  await page.evaluate(() => window.qa.load('gali2'))
  await expect.poll(async () => JSON.stringify(await ask.path()), { timeout: 3000 }).not.toBe(JSON.stringify(drawn))
  // Not a hint: no star cap, no try, no best.
  await expect(page.locator('#money')).not.toHaveAttribute('title', /Hint used/)
  expect(await ask.book()).toEqual(before)
  // Off in Options, saved with the other settings.
  await page.getByRole('button', { name: 'Options' }).click()
  await button(page, 'Hide path preview').click()
  await expect.poll(async () => (await ask.path()).length).toBe(0)
  expect((await ask.book()).pathOff).toBe(true)
  // A second tab can hold the save lock. Check the completed write, then reload.
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('jugaad.4') ?? '{}').pathOff)).toBe(true)
  await page.reload()
  await button(page, 'Play').waitFor()
  await page.evaluate(() => window.qa.load('gali2', 'cheap'))
  await page.waitForTimeout(500)
  expect(await ask.path()).toEqual([])
})
test('the path stays off by default in the e2e build', async ({ page }) => {
  await open(page)
  await page.evaluate(() => window.qa.load('gali2', 'cheap'))
  await page.waitForTimeout(400)
  expect(await qa(page).path()).toEqual([])
})
test('the path goes away while a run plays and comes back after Reset', async ({ page }) => {
  await open(page, '?path=1')
  const ask = qa(page)
  await page.evaluate(() => window.qa.load('gali2', 'cheap'))
  await expect.poll(async () => (await ask.path()).length, { timeout: 3000 }).toBeGreaterThan(1)
  await button(page, 'Chalo!').click()
  await expect(page.locator('#root')).toHaveClass(/running/)
  await expect.poll(async () => (await ask.path()).length).toBe(0)
  await page.waitForTimeout(400)
  expect(await ask.path()).toEqual([])
})

test.describe('the free hint points at the board', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('one tray card pulses and one spot rings for a moment, with no star cap', async ({ page }) => {
    await open(page)
    await page.evaluate(() => window.qa.load('gali5'))
    const focus = (await qa(page).focus())!
    expect(focus.kind).toBe('fan')
    await button(page, 'Hint').click()
    await button(page, 'Got it').click()
    const card = page.locator(`#tray [data-kind="${focus.kind}"]`)
    await expect(card).toHaveClass(/hint-pulse/)
    await expect(page.locator('#tray .hint-pulse')).toHaveCount(1)
    await page.screenshot({ path: 'screenshots/round10-hint.png' })
    await expect(card).not.toHaveClass(/hint-pulse/, { timeout: 3500 })
    await expect(page.locator('#money')).not.toHaveAttribute('title', /Hint used/)
    // The specific hint doesn't point; it caps at two stars as before.
    await button(page, 'Hint').click()
    await button(page, 'Next hint').click()
    await button(page, 'Got it').click()
    await expect(page.locator('#tray .hint-pulse')).toHaveCount(0)
    await expect(page.locator('#money')).toHaveAttribute('title', /Hint used/)
  })
  test('at 932x430 the lit card stays wholly in view in the snapping side tray', async ({ page }) => {
    await page.setViewportSize({ width: 932, height: 430 })
    await open(page)
    await page.evaluate(() => window.qa.load('gali5'))
    await button(page, 'Hint').click()
    await page.getByRole('dialog').getByRole('button', { name: 'Got it' }).click()
    const card = page.locator('#tray [data-kind=fan]')
    await expect(card).toHaveClass(/hint-pulse/)
    // Any slip back to a snap position happens just after the scroll.
    await page.waitForTimeout(400)
    expect(await card.evaluate(c => { const r = c.getBoundingClientRect(), t = c.parentElement!.getBoundingClientRect(); return r.top >= t.top - 1 && r.bottom <= t.bottom + 1 })).toBe(true)
  })
  test('Hint on a failed run’s result card points once its Got it is pressed', async ({ page }) => {
    await open(page)
    await page.evaluate(() => window.qa.load('gali5'))
    const focus = (await qa(page).focus())!
    await button(page, 'Chalo!').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('TRY AGAIN')).toBeVisible({ timeout: 35000 })
    await dialog.getByRole('button', { name: 'Hint', exact: true }).click()
    await expect(dialog).toContainText('Where to start')
    // Nothing points while the hint is still open.
    await page.waitForTimeout(300)
    expect(await qa(page).pointing()).toEqual({ ring: false, pulse: false })
    await dialog.getByRole('button', { name: 'Got it' }).click()
    await expect(page.locator(`#tray [data-kind="${focus.kind}"]`)).toHaveClass(/hint-pulse/)
    expect(await qa(page).pointing()).toEqual({ ring: true, pulse: true })
  })
})
