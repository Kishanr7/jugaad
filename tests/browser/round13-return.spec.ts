import { expect, test, type Page } from '../console'
import { dailies, levels } from '../../src/levels'
import { cost } from '../../src/parts'
import { REVISION } from '../../src/levels/replaced'
import type { Build } from '../../src/types'

// Round thirteen: a solved puzzle reopens clean with its best as a ghost and a Load my best button,
// a draft that differs from the winner is kept, and a friend's daily link becomes a price to beat.
type Extra = {
  load(id: string, s?: 'obvious' | 'cheap'): Promise<void>, current(): Build, link(): Promise<string>,
  ghost(): boolean, rivals(): Record<string, { price: number, at: number }>
}
const qa = (page: Page) => ({
  load: (id: string, s?: 'obvious' | 'cheap') => page.evaluate(([id, s]) => (window as unknown as { qa: Extra }).qa.load(id!, s as 'cheap' | undefined), [id, s] as const),
  current: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.current()),
  link: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.link()),
  ghost: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.ghost()),
  rivals: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.rivals()),
})
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const EPOCH = Date.parse('2026-12-18T00:00:00Z')
const today = () => 1 + Math.floor((Date.now() - EPOCH) / 86400000)
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('jugaad.4') ?? '{}'))
// A save that has finished Shuru and tried Gali 3 out, so every world's first puzzle and Gali 4 are open.
function seed(page: Page, extra: Record<string, unknown> = {}) {
  return page.addInitScript(([extra, revision]) => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem('jugaad.4', JSON.stringify({ builds: {}, best: {}, winners: {}, tries: { shuru6: 5, gali3: 5 }, lastDaily: 0, streak: 0,
      muted: true, wind: false, rain: false, revision, ...extra }))
  }, [extra, REVISION] as const)
}
async function pick(page: Page, id: string) {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').click()
  await page.locator(`[data-do=level-${id}]`).click()
  await expect(page.locator('#stage>canvas')).toBeVisible()
}

test('win Gali 1, reopen it clean with the ghost and the best line, then Load my best wins again', async ({ page }) => {
  await seed(page)
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await qa(page).load('gali1', 'cheap')
  await button(page, 'Chalo!').click()
  await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 25000 })
  const cheap = levels.find(l => l.id === 'gali1')!.solutions.cheap
  await expect.poll(async () => (await saved(page)).best?.gali1?.rupees).toBe(cost(cheap))
  const before = await saved(page)
  await pick(page, 'gali1')
  expect(await qa(page).current()).toEqual({ parts: [], joints: [] })
  expect(await qa(page).ghost()).toBe(true)
  await expect(page.locator('#best-note')).toContainText(`Your best ₹${cost(cheap)} ★★★`)
  const load = page.getByRole('button', { name: new RegExp(`^Load my best build, ₹${cost(cheap)}, 3 of 3 stars$`) })
  await expect(load).toBeVisible()
  // Keyboard: focus it and press Enter. The win comes back, the ghost and the button go, focus moves to Chalo!.
  await load.focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => qa(page).current()).toEqual(cheap)
  expect(await qa(page).ghost()).toBe(false)
  await expect(load).toHaveCount(0)
  await expect(button(page, 'Chalo!')).toBeFocused()
  const after = await saved(page)
  expect(after.best).toEqual(before.best)
  expect(after.winners).toEqual(before.winners)
  await button(page, 'Chalo!').click()
  await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 25000 })
  // The picker names the best price.
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').click()
  await expect(page.locator('[data-do=level-gali1]')).toHaveAccessibleName(new RegExp(`3 stars, best ₹${cost(cheap)}$`))
})

test('a goal card puzzle shows the best line and ✦ challenge; a slot board reopens with empty slots', async ({ page }) => {
  const gali4 = levels.find(l => l.id === 'gali4')!, three = cost(gali4.solutions.cheap), shuru3 = levels.find(l => l.id === 'shuru3')!
  const obvious = gali4.solutions.obvious
  await seed(page, {
    best: { gali4: { rupees: cost(obvious), count: obvious.parts.length, stars: 2, badge: false, champion: false },
      shuru3: { rupees: cost(shuru3.solutions.cheap), count: 2, stars: 3, badge: false, champion: false } },
    winners: { gali4: obvious, shuru3: shuru3.solutions.cheap }, builds: { gali4: obvious }
  })
  await pick(page, 'gali4')
  expect(await qa(page).current()).toEqual({ parts: [], joints: [] })
  const card = page.locator('#goal-card')
  await expect(card).toBeVisible()
  await expect(card).toContainText(`Your best ₹${cost(obvious)} ★★☆`)
  await expect(card).toContainText(cost(obvious) > three ? `★★★ at ₹${three} or less` : 'solve it alone for ★★★')
  await expect(card).toContainText('✦ Win with the goat for Pure Jugaad')
  await page.getByRole('button', { name: /^Load my best/ }).click()
  expect(await qa(page).current()).toEqual(obvious)
  await button(page, 'Undo').click()
  expect(await qa(page).current()).toEqual({ parts: [], joints: [] })
  await pick(page, 'shuru3')
  expect((await qa(page).current()).parts).toEqual([])
  expect(await qa(page).ghost()).toBe(true)
  await page.getByRole('button', { name: /^Load my best/ }).click()
  expect(await qa(page).current()).toEqual(shuru3.solutions.cheap)
})

for (const [width, height] of [[844, 390], [740, 360], [667, 375]]) test(`at ${width}×${height} the best note keeps off the ladoo and the goal card keeps off Shuru 5's spots`, async ({ page }) => {
  await page.setViewportSize({ width, height })
  const cheap = levels.find(l => l.id === 'gali1')!.solutions.cheap, five = levels.find(l => l.id === 'shuru5')!
  await seed(page, { best: { gali1: { rupees: cost(cheap), count: 1, stars: 3, badge: false, champion: false } }, winners: { gali1: cheap } })
  await pick(page, 'gali1')
  const note = (await page.locator('#best-note').boundingBox())!
  // One line, or two even ones on the narrowest board, where a single line would reach the ladoo.
  expect(note.height).toBeLessThan(width < 700 ? 60 : 40)
  const one = levels.find(l => l.id === 'gali1')!, ladoo = one.fixtures.find(p => p.id === one.goal!.target)!
  const b = (await page.locator('#stage>canvas').boundingBox())!, k = b.width / 1200
  expect(note.x > b.x + (ladoo.x + 30) * k || note.y > b.y + (ladoo.y + 30) * k).toBe(true)
  await pick(page, 'shuru5')
  await expect(page.locator('#goal-card')).toBeVisible()
  const card = (await page.locator('#goal-card').boundingBox())!, r = (await page.locator('#stage>canvas').boundingBox())!, z = r.width / 1200
  for (const s of five.slots!) {
    const x = r.x + s.x * z, y = r.y + s.y * z, half = 30 * z
    expect(card.x + card.width < x - half || card.x > x + half || card.y + card.height < y - half || card.y > y + half, s.id).toBe(true)
  }
})

test('an unfinished draft that differs from the winner is kept as before', async ({ page }) => {
  const gali4 = levels.find(l => l.id === 'gali4')!, cheap = gali4.solutions.cheap
  const draft: Build = { parts: gali4.solutions.obvious.parts.slice(0, 1), joints: [] }
  await seed(page, {
    best: { gali4: { rupees: cost(cheap), count: cheap.parts.length, stars: 3, badge: false, champion: false } },
    winners: { gali4: cheap }, builds: { gali4: draft }
  })
  await pick(page, 'gali4')
  expect(await qa(page).current()).toEqual(draft)
  expect(await qa(page).ghost()).toBe(false)
  await expect(page.getByRole('button', { name: /^Load my best/ })).toHaveCount(0)
  await expect(page.locator('#goal-card')).toContainText(`Your best ₹${cost(cheap)} ★★★`)
  // Options still offers Restore best.
  await button(page, 'Options').click()
  await expect(button(page, 'Restore best')).toBeVisible()
})

test('a friend daily link becomes a rival: the cheapest of several, on the goal card, result card and share', async ({ page, browser }) => {
  const n = today(), level = dailies[(n - 1) % dailies.length]
  const { cheap, obvious } = level.solutions
  const low = Math.min(cost(cheap), cost(obvious)), high = Math.max(cost(cheap), cost(obvious))
  // The friend makes two links in their own browser.
  const friendContext = await browser.newContext()
  const friend = await friendContext.newPage()
  await friend.goto(process.env.JUGAAD_PREVIEW!)
  await button(friend, 'Play').waitFor()
  const links: string[] = []
  for (const s of ['obvious', 'cheap'] as const) { await qa(friend).load(level.id, s); links.push(await qa(friend).link()) }
  await friendContext.close()

  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: async (data: { text: string }) => {
    document.body.dataset.shared = data.text
  } }))
  for (const fragment of links) {
    await page.goto(process.env.JUGAAD_PREVIEW! + fragment)
    await expect(page.getByRole('dialog')).toContainText('A shared daily', { timeout: 30000 })
    await expect.poll(async () => (await qa(page).rivals())[`day${n}`]?.price ?? 0, { timeout: 20000 }).toBeGreaterThan(0)
  }
  await expect.poll(async () => (await qa(page).rivals())[`day${n}`]?.price).toBe(low)
  await page.getByRole('dialog').getByRole('button', { name: 'Try this daily' }).click()
  await expect(page.locator('#goal-card')).toContainText(`Friend's best: ₹${low}`)
  // Win with the dearer machine: the result card says how far off, and the share passes the challenge on.
  await qa(page).load(level.id, high === cost(obvious) ? 'obvious' : 'cheap')
  await button(page, 'Chalo!').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('button', { name: 'Share score' })).toBeVisible({ timeout: 30000 })
  await expect(dialog.locator('.rival')).toHaveText(`You ₹${high} · your friend ₹${low} — ${high > low ? `₹${high - low} to beat` : 'a tie!'}`)
  await dialog.getByRole('button', { name: 'Share score' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-shared', new RegExp(`\\nBeat my ₹${high}\\nhttps?://\\S+/#c=[zu][A-Za-z0-9_-]+$`))

  // Damaged and month-old entries go on load; the rest stays.
  await page.evaluate(n => {
    const book = JSON.parse(localStorage.getItem('jugaad.4')!)
    book.rivals = { ...book.rivals, [`day${n - 40}`]: { price: 5, at: 1 }, junk: { price: 5, at: 1 }, [`day${n - 1}`]: { price: 'x', at: 1 } }
    localStorage.setItem('jugaad.4', JSON.stringify(book))
  }, n)
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').waitFor()
  expect(Object.keys(await qa(page).rivals())).toEqual([`day${n}`])
})

test('a second tab keeps the friend price another tab saw', async ({ page, context }) => {
  const n = today(), level = dailies[(n - 1) % dailies.length]
  await seed(page)
  const other = await context.newPage()
  await other.goto(process.env.JUGAAD_PREVIEW!)
  await button(other, 'Play').waitFor()
  await page.bringToFront()
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await qa(page).load(level.id, 'cheap')
  const fragment = await qa(page).link()
  // This tab learns the price from the link (its own win is not saved, so it counts as a friend's).
  await page.goto(process.env.JUGAAD_PREVIEW! + fragment)
  await expect.poll(async () => (await qa(page).rivals())[`day${n}`]?.price ?? 0, { timeout: 20000 }).toBe(cost(level.solutions.cheap))
  await other.bringToFront()
  // Any write from the other tab, here the sound setting, must keep it.
  await other.locator('[data-do=sound]').first().click()
  await expect.poll(async () => (await saved(other)).rivals?.[`day${n}`]?.price).toBe(cost(level.solutions.cheap))
})
