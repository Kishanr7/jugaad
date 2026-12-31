import { readFile, writeFile } from 'node:fs/promises'
import { expect, test, type Page } from '../console'
import { REVISION } from '../../src/levels/replaced'
import { cost } from '../../src/parts'
import { gali1, skipShuru } from './reference'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const raw = (page: Page) => page.evaluate(() => localStorage.getItem('jugaad.4'))
const score = (rupees: number, stars: number) => ({ rupees, count: 1, stars, badge: false, champion: false })
const record = (more = {}) => ({ builds: {}, best: { shuru1: score(30, 3), gali1: score(14, 3), gali2: score(60, 2) }, winners: {}, tries: { shuru6: 5, gali1: 2 }, lastDaily: 0, streak: 0, muted: true, wind: false, rain: false, ...more })
const file = (body: unknown, name = 'jugaad-progress-2026-12-30.json') => ({ name, mimeType: 'application/json', buffer: Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)) })
const good = (more = {}) => file({ format: 'jugaad-progress', version: 1, revision: REVISION, save: record(more) })
async function openOptions(page: Page) {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').click()
  await page.locator('[data-do=level-shuru1]').click()
  await expect(page.locator('#stage>canvas')).toBeVisible()
  await button(page, 'Options').click()
}
async function pick(page: Page, chosen: ReturnType<typeof file> | string, open = () => button(page, 'Load progress from a file').click()) {
  const chooser = page.waitForEvent('filechooser')
  // Playwright sends that without waiting, so a bare key press can overtake it. One round trip lets it land first.
  await page.evaluate(() => 0)
  await open()
  await (await chooser).setFiles(chosen)
}

test('a real win moves to a cleared browser through the file, by keyboard', async ({ page, browser, watchConsole }) => {
  await skipShuru(page)
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.evaluate(() => window.qa.load('gali1', 'cheap'))
  await button(page, 'Chalo!').click()
  await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 25000 })
  await page.evaluate(() => window.qa.load('gali1', 'cheap'))
  await button(page, 'Options').click()
  const saving = page.waitForEvent('download')
  await button(page, 'Save progress to a file').focus()
  await page.keyboard.press('Enter')
  const download = await saving
  expect(download.suggestedFilename()).toMatch(/^jugaad-progress-\d{4}-\d\d-\d\d\.json$/)
  const text = await readFile(await download.path(), 'utf8')
  expect(JSON.parse(text)).toMatchObject({ format: 'jugaad-progress', version: 1, revision: REVISION, save: { best: { gali1: { stars: 3 } } } })
  await expect(page.getByRole('dialog', { name: 'Progress file' })).toContainText(download.suggestedFilename())
  await expect(page.getByRole('dialog', { name: 'Progress file' })).toContainText('choose Load progress on the first screen')
  await expect(button(page, 'Got it')).toBeFocused()

  const context = await browser.newContext({ viewport: { width: 1200, height: 700 }, reducedMotion: 'reduce' })
  const fresh = await context.newPage()
  watchConsole(fresh)
  await openOptions(fresh)
  await pick(fresh, file(text, download.suggestedFilename()))
  const add = button(fresh, 'Add to this device')
  await expect(add).toBeFocused()
  await expect(add).toHaveAccessibleDescription(/This file: 3 stars, 1 puzzle\. This device: 0 stars, 0 puzzles\. Together: 3 stars, 1 puzzle\./)
  await fresh.keyboard.press('Enter')
  await expect(fresh.locator('#toast')).toHaveText('Progress loaded: 3 stars, 1 puzzle')
  await expect(fresh.locator('[data-do=level-gali1]')).toHaveAccessibleName(/3 stars/)
  await fresh.reload()
  await button(fresh, 'Play').click()
  await expect(fresh.locator('[data-do=level-gali1]')).toHaveAccessibleName(/3 stars/)
  // The winning machine came too.
  await fresh.locator('[data-do=level-gali1]').click()
  await expect(fresh.getByRole('button', { name: /^Load my best build/ })).toBeVisible()
  await context.close()
})

test('at 640x320 a file merges with this device, and Cancel changes nothing', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 320 })
  await page.addInitScript(([save, revision]) => {
    if (!localStorage.getItem('jugaad.4')) localStorage.setItem('jugaad.4', JSON.stringify({ ...save as object, revision }))
  }, [record({ best: { gali1: score(40, 1), gali3: score(30, 3) }, muted: false }), REVISION] as const)
  await openOptions(page)
  for (const name of ['Save progress to a file', 'Load progress from a file']) {
    await button(page, name).scrollIntoViewIfNeeded()
    const box = (await button(page, name).boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(640)
  }
  await page.screenshot({ path: `screenshots/progress-options-640-${test.info().project.name}.png` })
  const before = await raw(page)
  await pick(page, good())
  await expect(page.locator('#progress-note')).toContainText('This file: 8 stars, 3 puzzles.')
  await expect(page.locator('#progress-note')).toContainText('This device: 4 stars, 2 puzzles.')
  await expect(page.locator('#progress-note')).toContainText('Together: 11 stars, 4 puzzles.')
  expect(await page.evaluate(() => { const d = document.querySelector('dialog')!; return d.scrollWidth <= d.clientWidth })).toBe(true)
  await page.screenshot({ path: `screenshots/progress-load-640-${test.info().project.name}.png` })
  await button(page, 'Cancel').click()
  expect(await raw(page)).toBe(before)
  await button(page, 'Options').click()
  await pick(page, good())
  await button(page, 'Add to this device').click()
  await expect(page.locator('#toast')).toHaveText('Progress loaded: 11 stars, 4 puzzles')
  await page.screenshot({ path: `screenshots/progress-loaded-640-${test.info().project.name}.png` })
  await expect(page.locator('.tally')).toHaveAccessibleName(/^11 out of/)
  // This device had been played on, so its sound setting stays.
  await expect(button(page, 'Mute sound')).toBeVisible()
  expect(JSON.parse((await raw(page))!).best).toMatchObject({ gali1: { rupees: 14, stars: 3 }, gali3: { stars: 3 } })
})

test('bad files are refused with a reason and no change, and never become HTML', async ({ page }) => {
  await openOptions(page)
  const before = await raw(page)
  const evil = '<img src=x onerror="window.pwned=1">'
  for (const [chosen, reason] of [
    [file(evil, `${evil}.json`), 'not a Jugaad progress file, or it is damaged'],
    [file(JSON.stringify({ format: 'jugaad-progress', version: 1, revision: REVISION, save: record() }).padEnd(5_242_881)), 'not a Jugaad progress file, or it is damaged'],
    [file({ format: 'jugaad-progress', version: 1, revision: REVISION + 1, save: {} }), 'newer version of Jugaad'],
  ] as const) {
    await pick(page, chosen)
    const note = page.getByRole('dialog', { name: 'Not loaded' })
    await expect(note).toContainText(reason)
    await expect(note).toContainText('Nothing on this device changed.')
    await expect(button(page, 'Got it')).toBeFocused()
    expect(await raw(page)).toBe(before)
    await button(page, 'Got it').click()
    await button(page, 'Options').click()
  }
  await pick(page, good({ best: { gali1: { ...score(14, 3), rupees: evil }, gali2: { ...score(60, 2), stars: evil } }, streak: evil, lastDaily: evil }))
  await expect(page.locator('#progress-note')).toContainText('This file: 0 stars, 0 puzzles.')
  await button(page, 'Add to this device').click()
  await expect(page.locator('#toast')).toHaveText('Progress loaded: 0 stars, 0 puzzles')
  expect(await raw(page)).not.toContain('<img')
  expect(await page.evaluate(() => 'pwned' in window)).toBe(false)
})

test('full storage is reported on load and on save, not hidden', async ({ page }) => {
  await openOptions(page)
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') } })
  const before = await raw(page)
  await pick(page, good())
  await button(page, 'Add to this device').click()
  await expect(page.getByRole('dialog', { name: 'Not loaded' })).toContainText('storage is blocked or full')
  expect(await raw(page)).toBe(before)
  await button(page, 'Got it').click()
  await button(page, 'Options').click()
  const saving = page.waitForEvent('download')
  await button(page, 'Save progress to a file').click()
  await saving
  await expect(page.getByRole('dialog', { name: 'Progress file' })).toContainText('this file is the only copy')
})

test('a phone gets the share sheet, a cancelled one says nothing, and a refused one downloads', async ({ page }) => {
  await page.addInitScript(() => {
    const real = window.matchMedia.bind(window)
    window.matchMedia = q => q === '(pointer:coarse)' ? { matches: true } as MediaQueryList : real(q)
    const w = window as unknown as { shares: { name: string, type: string, text: string, live: boolean }[], refuse: string }
    w.shares = []; w.refuse = ''
    Object.defineProperty(navigator, 'canShare', { value: () => true })
    Object.defineProperty(navigator, 'share', { value: async ({ files: [f] }: { files: File[] }) => {
      // Read before any wait: a real sheet only opens while the tap still counts.
      const live = navigator.userActivation?.isActive ?? true
      w.shares.push({ name: f.name, type: f.type, text: await f.text(), live })
      if (w.refuse) throw new DOMException('no', w.refuse)
    } })
  })
  const shares = () => page.evaluate(() => (window as unknown as { shares: { name: string, type: string, text: string, live: boolean }[] }).shares)
  const refuse = (name: string) => page.evaluate(n => { (window as unknown as { refuse: string }).refuse = n }, name)
  let downloads = 0
  page.on('download', () => downloads++)
  await openOptions(page)
  await refuse('AbortError')
  await button(page, 'Save progress to a file').click()
  await expect.poll(async () => (await shares()).length).toBe(1)
  await expect(button(page, 'Save progress to a file')).toBeVisible()
  await refuse('')
  await button(page, 'Save progress to a file').click()
  await expect(page.getByRole('dialog', { name: 'Progress file' })).toContainText('where you sent it')
  const [, sent] = await shares()
  expect(sent).toMatchObject({ type: 'application/json', live: true })
  expect(JSON.parse(sent.text).format).toBe('jugaad-progress')
  expect(downloads).toBe(0)
  await button(page, 'Got it').click()
  await button(page, 'Options').click()
  await refuse('NotAllowedError')
  const saving = page.waitForEvent('download')
  await button(page, 'Save progress to a file').click()
  await saving
  await expect(page.getByRole('dialog', { name: 'Progress file' })).toContainText('in your downloads')
})

for (const via of ['Load', 'Restore']) test(`at 640x320 a better score without its machine leaves a ${via} button that names the machine it loads`, async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 320 })
  const mine = gali1.solutions.obvious, price = cost(mine)
  await page.addInitScript(([save, revision]) => {
    if (!localStorage.getItem('jugaad.4')) localStorage.setItem('jugaad.4', JSON.stringify({ ...save as object, revision }))
  }, [record({ best: { gali1: score(price, 2) }, winners: { gali1: mine } }), REVISION] as const)
  await openOptions(page)
  await pick(page, good({ best: { gali1: score(14, 3) } }))
  await button(page, 'Add to this device').click()
  const gali = page.locator('[data-do=level-gali1]')
  await expect(gali).toHaveAccessibleName(/3 stars, best ₹14/)
  await gali.click()
  const load = button(page, `Load ₹${price} build`)
  await expect(load).toBeVisible()
  const box = (await load.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(640)
  await page.screenshot({ path: `screenshots/progress-machine-640-${test.info().project.name}.png` })
  await button(page, 'Options').click()
  await expect(page.getByRole('dialog')).toContainText('Best ₹14')
  await expect(button(page, `Restore ₹${price} build`)).toBeVisible()
  await expect(button(page, 'Restore best')).toHaveCount(0)
  // Another tab wins with the cheaper machine, and this tab's next save takes that in. Both buttons
  // still name the dearer one, so that is the one they must load.
  await page.evaluate(cheap => {
    const save = JSON.parse(localStorage.getItem('jugaad.4')!)
    save.winners.gali1 = cheap
    localStorage.setItem('jugaad.4', JSON.stringify(save))
  }, gali1.solutions.cheap)
  await page.getByRole('dialog').getByRole('button', { name: 'Turn sound on' }).click()
  await expect.poll(async () => { const s = JSON.parse((await raw(page))!); return [s.muted, s.winners.gali1] }).toEqual([false, gali1.solutions.cheap])
  if (via === 'Load') await button(page, 'Resume').click()
  await button(page, `${via} ₹${price} build`).click()
  await expect.poll(() => page.evaluate(() => window.qa.current())).toEqual(mine)
})

test('a new player loads a file from the first screen by touch, and Cancel changes nothing', async ({ browser, watchConsole }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' })
  const page = await context.newPage()
  watchConsole(page)
  await page.goto(process.env.JUGAAD_PREVIEW!)
  const before = await raw(page), load = () => button(page, 'Load progress').tap()
  // On disk, since browsers ignore the same real file chosen twice unless the input was emptied.
  const saved = test.info().outputPath('jugaad-progress.json')
  await writeFile(saved, good().buffer)
  await pick(page, saved, load)
  await expect(page.locator('#progress-note')).toContainText('This file: 8 stars, 3 puzzles.')
  await expect(page.locator('#progress-note')).toContainText('This device: 0 stars, 0 puzzles.')
  await button(page, 'Cancel').tap()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(button(page, 'Play')).toBeVisible()
  expect(await raw(page)).toBe(before)
  await pick(page, saved, load)
  await button(page, 'Add to this device').tap()
  await expect(page.locator('#toast')).toHaveText('Progress loaded: 8 stars, 3 puzzles')
  await expect(page.locator('.tally')).toHaveAccessibleName(/^8 out of/)
  await page.reload()
  await button(page, 'Play').tap()
  await expect(page.locator('.tally')).toHaveAccessibleName(/^8 out of/)
  await context.close()
})

test('by keyboard, a bad file on the first screen is refused there and the button keeps its place', async ({ page }) => {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  const before = await raw(page), load = button(page, 'Load progress'), enter = () => page.keyboard.press('Enter')
  await button(page, 'Sandbox').focus()
  await page.keyboard.press('Tab')
  await expect(load).toBeFocused()
  await pick(page, file('{"format":'), enter)
  const note = page.getByRole('dialog', { name: 'Not loaded' })
  await expect(note).toContainText('Nothing on this device changed.')
  await expect(button(page, 'Got it')).toBeFocused()
  await enter()
  await expect(note).toBeHidden()
  await expect(load).toBeFocused()
  expect(await raw(page)).toBe(before)
  await pick(page, good(), enter)
  await expect(button(page, 'Add to this device')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(load).toBeFocused()
  expect(await raw(page)).toBe(before)
})

test('Load progress fits the first screen at every size, clear of the other buttons and quieter than Play', async ({ page }) => {
  // A long streak makes the row beside it as wide as it gets.
  await page.clock.setFixedTime(new Date('2026-12-30T12:00:00Z'))
  await page.addInitScript(([save, revision]) => localStorage.setItem('jugaad.4', JSON.stringify({ ...save as object, revision })), [record({ streak: 128, lastDaily: 13 }), REVISION] as const)
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await expect(page.locator('.home .streak')).toHaveText('🔥 128')
  for (const [width, height] of [[640, 320], [568, 320], [844, 390], [390, 844], [320, 568], [1200, 700], [1920, 700]]) {
    await page.setViewportSize({ width, height })
    const seen = await page.evaluate(() => {
      const load = document.querySelector('.home [data-do=load-progress]')!, r = load.getBoundingClientRect()
      const others = [...document.querySelectorAll('.home button, .home h1, .home p, .home li')].filter(e => e !== load)
      return {
        over: others.filter(e => { const q = e.getBoundingClientRect(); return r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom }).map(e => e.getAttribute('aria-label') ?? e.textContent),
        inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
        finger: r.height >= 44 && load.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)),
        level: innerWidth < innerHeight || r.top === document.querySelector('.corners button')!.getBoundingClientRect().top,
      }
    })
    expect(seen, `${width}x${height}`).toEqual({ over: [], inside: true, finger: true, level: true })
    if (width === 640 || width === 390) await page.screenshot({ path: `screenshots/progress-home-${width}-${test.info().project.name}.png` })
  }
  await expect(page.locator('.home button.yellow')).toHaveCount(1)
})
