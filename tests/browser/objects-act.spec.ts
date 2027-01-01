import { expect, test, type Page } from '../console'
import { REVISION } from '../../src/levels/replaced'
import type { Kind, Point } from '../../src/types'

// Each part acts once on its own tray card, its note plays the scene again, and a puzzle never run
// says one quiet line. The e2e build keeps all three off unless the page asks with ?acts=1.
type Act = { kind: string; at: number; ms: number; seen: boolean; sized: boolean; level: string }
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const met = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('jugaad.4') ?? '{}').partsMet ?? [])
const acts = (page: Page) => page.evaluate(() => (window as unknown as { acts: Act[] }).acts)
const acting = (page: Page, kind: Kind) => page.locator(`#tray [data-kind=${kind}] .act`)
const line = (page: Page) => page.locator('#start-line')
const load = (page: Page, id: string, which?: 'cheap') => page.evaluate(([id, which]) => window.qa.load(id!, which as 'cheap'), [id, which])
// Every act as the page saw it: which card, whether it was wholly in view, and whether the card kept its size.
async function open(page: Page, query = '?acts=1', save: object = {}, motion: 'no-preference' | 'reduce' = 'no-preference') {
  await page.emulateMedia({ reducedMotion: motion })
  await page.addInitScript(([save, revision]) => {
    if (!localStorage.getItem('jugaad.4')) localStorage.setItem('jugaad.4', JSON.stringify({ builds: {}, best: {}, winners: {}, tries: {}, lastDaily: 0, streak: 0, muted: true, wind: false, rain: false, revision, ...save as object }))
    const log: Act[] = []; Object.assign(window, { acts: log })
    let now: Element | null = null
    const size = (card: Element) => { const r = card.getBoundingClientRect(); return r.width.toFixed(1) + 'x' + r.height.toFixed(1) }, sizes = new Map<Element, string>()
    new MutationObserver(() => {
      const act = document.querySelector('#tray .act')
      if (act === now) { if (!act) for (const c of document.querySelectorAll('#tray .part')) if (!sizes.has(c)) sizes.set(c, size(c)); return }
      if (now) log.at(-1)!.ms = performance.now() - log.at(-1)!.at
      now = act
      if (!act) return
      const card = act.parentElement!, a = card.getBoundingClientRect(), t = document.getElementById('tray')!.getBoundingClientRect()
      log.push({ kind: card.dataset.kind!, at: performance.now(), ms: 0, sized: !sizes.has(card) || sizes.get(card) === size(card), level: document.title,
        seen: a.left >= t.left - 1 && a.right <= t.right + 1 && a.top >= t.top - 1 && a.bottom <= t.bottom + 1 })
    }).observe(document, { childList: true, subtree: true })
  }, [save, REVISION] as const)
  await page.goto(process.env.JUGAAD_PREVIEW! + query)
  await button(page, 'Play').waitFor()
}

for (const [name, width, height] of [['a phone', 844, 390], ['a computer', 1280, 720]] as const)
  test(`on ${name}, Shuru 1 plays the wheel, the tyre and the crate once, and nothing on the next visit`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    await load(page, 'shuru1')
    await expect(page.locator('#goal-card')).toBeVisible()
    expect(await acts(page)).toEqual([])
    await expect(acting(page, 'wheel')).toBeVisible({ timeout: 8000 })
    await expect(acting(page, 'wheel')).toHaveText('rolls')
    await expect(page.locator('#goal-card')).toBeHidden()
    await expect.poll(() => met(page), { timeout: 15000 }).toEqual(['wheel', 'tyre', 'crate'])
    const seen = await acts(page)
    expect(seen.map(a => a.kind)).toEqual(['wheel', 'tyre', 'crate'])
    for (const a of seen) {
      expect(a.seen && a.sized, JSON.stringify(a)).toBe(true)
      // Two to two and a bit seconds of scene, at the sim's own speed.
      expect(a.ms, a.kind).toBeGreaterThan(1900)
    }
    await page.reload()
    await button(page, 'Play').waitFor()
    await load(page, 'shuru1')
    await expect(page.locator('#goal-card')).toBeHidden({ timeout: 8000 })
    await page.waitForTimeout(2200)
    expect(await acts(page)).toEqual([])
  })

// From 430 high the side tray's engine rests between two snap positions if it is only just scrolled into view.
for (const [width, height] of [[844, 390], [932, 430], [1000, 460]]) test(`at ${width}x${height}, Gali 8 brings the engine into view for its act and then puts the tray back`, async ({ page }) => {
  await page.setViewportSize({ width, height })
  await open(page, '?acts=1', { partsMet: ['fan', 'wheel', 'plank', 'bamboo', 'goat'] })
  await load(page, 'gali8')
  await expect(acting(page, 'engine')).toBeVisible({ timeout: 10000 })
  expect((await acts(page))[0]).toMatchObject({ kind: 'engine', seen: true, sized: true })
  // Still whole once any snapping has settled.
  await page.waitForTimeout(500)
  expect(await acting(page, 'engine').evaluate(a => { const r = a.getBoundingClientRect(), t = document.getElementById('tray')!.getBoundingClientRect(); return r.top >= t.top - 1 && r.bottom <= t.bottom + 1 })).toBe(true)
  expect(await page.locator('#tray').evaluate(t => t.scrollTop + t.scrollLeft)).toBeGreaterThan(50)
  await expect.poll(() => met(page), { timeout: 8000 }).toContain('engine')
  await expect.poll(() => page.locator('#tray').evaluate(t => t.scrollTop + t.scrollLeft)).toBe(0)
})

test('with the tray left at its end, a new part higher up still acts in full view', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await open(page, '?acts=1', { partsMet: ['wheel', 'plank', 'bamboo', 'goat', 'engine'] })
  await load(page, 'gali8')
  await page.locator('#tray').evaluate(t => t.scrollTo({ top: t.scrollHeight, left: t.scrollWidth, behavior: 'instant' }))
  await expect(acting(page, 'fan')).toBeVisible({ timeout: 10000 })
  expect((await acts(page))[0]).toMatchObject({ kind: 'fan', seen: true })
})

test('no more than three parts act in one visit, and the next visit goes on from there', async ({ page }) => {
  await open(page, '?acts=1', {}, 'reduce')
  await load(page, 'gali5')
  await expect.poll(() => met(page), { timeout: 20000 }).toEqual(['bamboo', 'plank', 'tyre'])
  await page.waitForTimeout(2000)
  expect((await acts(page)).length).toBe(3)
  await load(page, 'gali5')
  await expect(acting(page, 'fan')).toBeVisible({ timeout: 8000 })
})

test('a tap and a drag on an acting card still place the part, and the act stops at once', async ({ page }) => {
  await open(page)
  await load(page, 'shuru1')
  await expect(acting(page, 'wheel')).toBeVisible({ timeout: 8000 })
  let card = (await page.locator('#tray [data-kind=wheel]').boundingBox())!
  await page.mouse.click(card.x + card.width / 2, card.y + card.height / 2)
  await expect.poll(async () => (await page.evaluate(() => window.qa.current())).parts.map(p => p.kind)).toEqual(['wheel'])
  await expect(acting(page, 'wheel')).toHaveCount(0)
  expect(await met(page)).not.toContain('wheel')
  await load(page, 'gali3')
  await expect(acting(page, 'plank')).toBeVisible({ timeout: 8000 })
  card = (await page.locator('#tray [data-kind=plank]').boundingBox())!
  const board = (await page.locator('#stage>canvas').boundingBox())!
  await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2)
  await page.mouse.down()
  await expect(page.locator('#tray .act')).toHaveCount(0)
  await page.mouse.move(board.x + board.width / 2, board.y + board.height / 3, { steps: 6 })
  await page.mouse.up()
  expect((await page.evaluate(() => window.qa.current())).parts.map(p => p.kind)).toEqual(['plank'])
})

test('any key, wheel or press ends the act unmet, and it starts again once the board has been quiet', async ({ page }) => {
  await open(page)
  await load(page, 'gali3')
  for (const [i, act] of [() => page.keyboard.press('b'), () => page.mouse.wheel(0, 10), () => page.locator('.hud').dispatchEvent('pointerdown')].entries()) {
    await expect(acting(page, 'plank')).toBeVisible({ timeout: 8000 })
    const at = await page.evaluate(() => performance.now())
    await act()
    await expect(page.locator('#tray .act')).toHaveCount(0)
    expect(await met(page)).toEqual([])
    await expect.poll(async () => (await acts(page)).length, { timeout: 8000 }).toBe(i + 2)
    expect((await acts(page)).at(-1)!.at - at).toBeGreaterThan(1450)
  }
})

test('nothing acts during the opening clip, a run or its result, and it waits while a panel is open', async ({ page }) => {
  await open(page, '?acts=1&intro=1')
  await load(page, 'gali3')
  await expect(page.locator('#intro')).toBeVisible()
  while (await page.locator('#intro').count()) { expect(await page.locator('#tray .act').count() && await page.locator('#intro').count()).toBe(0); await page.waitForTimeout(60) }
  await load(page, 'gali3', 'cheap')
  await expect(page.locator('#tray .act')).toBeVisible({ timeout: 8000 })
  await button(page, 'Chalo!').click()
  const before = (await acts(page)).length
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 30000 })
  await page.waitForTimeout(1900)
  expect((await acts(page)).length).toBe(before)
  await button(page, 'More').click()
  await button(page, 'Review').click()
  await page.waitForTimeout(1900)
  expect((await acts(page)).length).toBe(before)
  await load(page, 'gali6')
  await expect(page.locator('#tray .act')).toBeVisible({ timeout: 8000 })
  await button(page, 'Options').click()
  const during = (await acts(page)).length
  await page.waitForTimeout(1900)
  expect((await acts(page)).length).toBe(during)
})

test('reduced motion holds one still picture for two seconds', async ({ page }) => {
  await open(page, '?acts=1', {}, 'reduce')
  await load(page, 'gali3')
  const canvas = page.locator('#tray [data-kind=plank] .act canvas')
  await expect(canvas).toBeVisible({ timeout: 8000 })
  const shot = () => canvas.evaluate(c => (c as HTMLCanvasElement).toDataURL())
  await expect.poll(async () => (await shot()).length).toBeGreaterThan(3000)
  const first = await shot()
  await page.waitForTimeout(700)
  expect(await shot()).toBe(first)
  await expect.poll(() => met(page), { timeout: 8000 }).toContain('plank')
  expect((await acts(page))[0].ms).toBeGreaterThan(1900)
})

test('the card note plays the scene every time, ends the card\'s own act and counts as met', async ({ page }) => {
  await open(page)
  await load(page, 'gali3')
  await expect(acting(page, 'plank')).toBeVisible({ timeout: 8000 })
  const note = page.locator('#piece-tip'), picture = note.locator('canvas')
  const frame = () => picture.evaluate(c => (c as HTMLCanvasElement).toDataURL())
  for (let i = 0; i < 2; i++) {
    await page.locator('#tray [data-kind=plank]').hover()
    await expect(note).toBeVisible()
    await expect(page.locator('#tray .act')).toHaveCount(0)
    await expect(note).toContainText('spans gaps')
    expect(await picture.evaluate(c => [c.clientWidth, c.clientHeight])).toEqual([122, 51])
    const first = await frame()
    await expect.poll(frame).not.toBe(first)
    await expect.poll(() => met(page), { timeout: 8000 }).toContain('plank')
    await page.mouse.move(5, 5)
    await expect(note).toBeHidden()
  }
  // Rasoi 3 has a stove and no balloon: there it is only heavy, so its note keeps the still picture and it stays unmet.
  await load(page, 'rasoi3')
  await page.locator('#tray [data-kind=stove]').hover()
  await expect(note).toBeVisible()
  expect(await picture.evaluate(c => c.className)).toBe('')
})

test('Shuru 1 says how to start, then to press Chalo!, and never again after a run', async ({ page }) => {
  await open(page, '?acts=1&path=1', { pathOff: true })
  // Hiding the path dots does not hide the line.
  await load(page, 'shuru1')
  await expect(line(page)).toHaveText('Tap or drag a part onto the dashed spot', { timeout: 8000 })
  await page.locator('#tray [data-kind=crate]').click()
  await expect(line(page)).toHaveText('Now press Chalo!')
  await expect(page.locator('#path-cue')).toHaveCount(0)
  await button(page, 'Chalo!').click()
  await expect(line(page)).toHaveCount(0)
  await load(page, 'shuru1')
  await page.waitForTimeout(5500)
  await expect(line(page)).toHaveCount(0)
})

test('an empty puzzle never run gives one sentence after six quiet seconds, and only there', async ({ page }) => {
  test.setTimeout(90000)
  await open(page, '?acts=1&path=1', { tries: { gali6: 1 } })
  await load(page, 'gali3')
  await expect(page.locator('#goal-card')).toBeHidden({ timeout: 8000 })
  const folded = Date.now()
  await expect(line(page)).toHaveText('A bamboo pole reaches further than a plank.', { timeout: 10000 })
  expect(Date.now() - folded).toBeGreaterThan(5500)
  // Placing a part takes it away for good.
  await page.locator('#tray [data-kind=plank]').click()
  await expect(line(page)).toHaveCount(0)
  await button(page, 'Undo').click()
  await page.waitForTimeout(700)
  await expect(line(page)).toHaveCount(0)
  // Opening Hint does too.
  await load(page, 'gali4')
  await expect(line(page)).toBeVisible({ timeout: 15000 })
  await button(page, 'Hint').click()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(700)
  await expect(line(page)).toHaveCount(0)
  // A puzzle already tried, one with a walkthrough and a daily stay quiet.
  for (const id of ['gali6', 'gali1', 'daily1']) {
    await load(page, id)
    await page.locator('#stage>canvas').dispatchEvent('pointerdown', { button: 0, pointerType: 'mouse' })
    await expect(page.locator('#goal-card')).toBeHidden()
    await page.waitForTimeout(7000)
    await expect(line(page), id).toHaveCount(0)
  }
})

test('the line stays on the board and off its controls and spots, at phone and computer sizes', async ({ page }) => {
  test.setTimeout(150000)
  await open(page, '?acts=1', {}, 'reduce')
  for (const [width, height] of [[1280, 720], [844, 390], [640, 320]]) {
    await page.setViewportSize({ width, height })
    await load(page, 'shuru2')
    await expect(line(page)).toBeVisible({ timeout: 20000 })
    const clear = await line(page).evaluate(el => {
      const a = el.getBoundingClientRect(), s = document.getElementById('stage')!.getBoundingClientRect()
      const on = (l: number, t: number, r: number, b: number) => a.right > l && a.left < r && a.bottom > t && a.top < b
      const hit = [...document.querySelectorAll('#handle,#tip,#camera,#path-cue')].filter(v => { const b = v.getBoundingClientRect(); return b.width && on(b.left, b.top, b.right, b.bottom) })
      for (const { a: p, b: q } of (window as unknown as { qa: { labels(): { a: Point, b: Point }[] | undefined } }).qa.labels() ?? []) if (on(p.x, p.y, q.x, q.y)) hit.push(el)
      return { inside: a.left >= s.left && a.right <= s.right && a.top >= s.top && a.bottom <= s.bottom, hit: hit.map(v => v.id) }
    })
    expect(clear, `${width}x${height}`).toEqual({ inside: true, hit: [] })
  }
})

test('without ?acts=1 the test build shows none of it', async ({ page }) => {
  await open(page, '')
  await load(page, 'shuru1')
  await page.waitForTimeout(5500)
  expect(await acts(page)).toEqual([])
  await expect(line(page)).toHaveCount(0)
})
