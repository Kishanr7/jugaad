import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '../console'
import type { Build, Level, Point } from '../../src/types'

// Round twelve: a slot board. The fixture (tests/unit/fixtures/slot-level.json) is Gali 1's street
// with one plank spot that bridges the gap, nailed to the brick post, and a brick spot on the plank.
// qa.open loads a level that is not in the game's own lists.
const level = JSON.parse(readFileSync('tests/unit/fixtures/slot-level.json', 'utf8')) as Level
const solved = level.solutions.cheap
type Extra = { open(l: Level, s?: 'obvious' | 'cheap'): Promise<void>, current(): Build, book(): { tries: number } }
const qa = (page: Page) => ({
  open: (s?: 'obvious' | 'cheap') => page.evaluate(([l, s]) => (window as unknown as { qa: Extra }).qa.open(l as Level, s as 'cheap' | undefined), [level, s] as const),
  current: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.current()),
  tries: () => page.evaluate(() => (window as unknown as { qa: Extra }).qa.book().tries)
})
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function open(page: Page, s?: 'obvious' | 'cheap') {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').waitFor()
  await qa(page).open(s)
}
async function board(page: Page, { x, y }: Point) {
  const box = (await page.locator('#stage>canvas').boundingBox())!
  return { x: box.x + box.width * x / 1200, y: box.y + box.height * y / 600 }
}
async function centre(page: Page, selector: string) {
  const box = (await page.locator(selector).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
async function drag(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) await page.mouse.move(from.x + (to.x - from.x) * i / 8, from.y + (to.y - from.y) * i / 8)
  await page.mouse.up()
}
const plank = '#tray [data-kind=plank]', brick = '#tray [data-kind=brick]'

test('a slot board draws its spots, hides turning and joining, and marks Chalo! as free', async ({ page }) => {
  await open(page)
  await expect(page.locator('#root')).toHaveClass(/slotted/)
  await expect(page.locator('#stage .slot-layer canvas')).toBeVisible()
  await expect(page.locator('#tray .joins')).toBeHidden()
  await expect(page.locator('#handle')).toBeHidden()
  await expect(button(page, 'Chalo!').locator('.free')).toHaveText('free')
  // The Joins card is hidden here, so its shortcut must stay away: it takes the sticker's place.
  await page.waitForTimeout(300)
  await expect(button(page, 'Chalo!').locator('.free')).toBeVisible()
  await expect(page.locator('.join-help')).toHaveAttribute('hidden', '')
  await expect(button(page, 'Chalo!')).toHaveAttribute('title', /Runs are free/)
})

test('dragging the plank near its spot snaps it in at the spot with its nail', async ({ page }) => {
  await open(page)
  await drag(page, await centre(page, plank), await board(page, { x: 630, y: 320 }))
  await expect.poll(() => qa(page).current()).toEqual(solved)
  // Handle, rotate and joins stay out of the way after the drop.
  await expect(page.locator('#handle')).toBeHidden()
})

test('a drop away from every spot puts nothing on the board', async ({ page }) => {
  await open(page)
  await drag(page, await centre(page, plank), await board(page, { x: 1000, y: 120 }))
  await expect(page.locator('#toast')).toHaveText('Drop it on a dashed spot')
  expect(await qa(page).current()).toEqual({ parts: [], joints: [] })
})

test('a tap on the tray part with one spot puts it there; the next tap on it keeps it, one more takes it off; undo puts it back', async ({ page }) => {
  await open(page)
  await page.locator(plank).click()
  await expect.poll(() => qa(page).current()).toEqual(solved)
  const at = await board(page, { x: 540, y: 290 })
  await page.mouse.click(at.x, at.y)
  await expect(page.locator('#toast')).toHaveText('It’s in place. Tap it again to take it off.')
  expect(await qa(page).current()).toEqual(solved)
  await page.mouse.click(at.x, at.y)
  await expect.poll(() => qa(page).current()).toEqual({ parts: [], joints: [] })
  await button(page, 'Undo').click()
  await expect.poll(() => qa(page).current()).toEqual(solved)
})

test('the spot on the plank joins itself to the plank once both are filled', async ({ page }) => {
  await open(page)
  await page.locator(brick).click()
  await expect.poll(async () => (await qa(page).current()).joints).toEqual([])
  await page.locator(plank).click()
  await expect.poll(async () => (await qa(page).current()).joints).toEqual([
    { a: 'deck', ai: 1, b: 'post1', bi: 2, kind: 'nail' },
    { a: 'bump', ai: 4, b: 'deck', bi: 3, kind: 'nail' }
  ])
})

test('keyboard: Tab to a part, Enter, Enter places it; X picks it and Delete takes it off', async ({ page }) => {
  await open(page)
  await page.locator(plank).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#toast')).toHaveText('Arrows pick a spot. Enter puts it there.')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect.poll(() => qa(page).current()).toEqual(solved)
  await page.locator('#stage>canvas').focus()
  await page.keyboard.press('x')
  await page.keyboard.press('Delete')
  await expect.poll(() => qa(page).current()).toEqual({ parts: [], joints: [] })
})

test('the filled board wins; the result card counts no runs', async ({ page }) => {
  await open(page, 'cheap')
  await button(page, 'Chalo!').click()
  await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 35000 })
  await expect(page.locator('#report')).not.toContainText(/\btr(y|ies)\b/)
  expect(await qa(page).tries()).toBe(1)
})

test('a miss offers Tweak at once and says runs are free; Tweak goes straight back to building', async ({ page }) => {
  await open(page)
  await button(page, 'Chalo!').click()
  await expect(page.getByText('TRY AGAIN', { exact: true })).toBeVisible({ timeout: 35000 })
  await expect(page.locator('#report .free-runs')).toHaveText('Runs are free. Tweak it and press Chalo! again.')
  await expect(page.locator('#report')).not.toContainText(/\b\d+ tr(y|ies)\b/)
  await page.getByRole('dialog').getByRole('button', { name: 'Tweak', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(button(page, 'Chalo!')).toBeVisible()
  await page.locator(plank).click()
  await expect.poll(() => qa(page).current()).toEqual(solved)
})
