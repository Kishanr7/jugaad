import { expect, test, type Page } from '../console'
import { dailies, levels } from '../../src/levels'
import { REVISION } from '../../src/levels/replaced'
import { SPARE } from '../../src/spare'
import type { Build, Level } from '../../src/types'

// After a win the game quietly reruns the machine without each part and joint. When one wasn't needed
// the win card says so, but never which. Gali 1's obvious bridge has a spare crate, Daily 4's a spare hinge.
const gali1 = levels.find(l => l.id === 'gali1')!, daily4 = dailies.find(l => l.id === 'daily4')!
const without = (b: Build, i: number): Build => ({ ...b, joints: b.joints.filter((_, n) => n !== i) })
const hinge = daily4.solutions.obvious.joints.findIndex(j => j.kind === 'hinge' && j.a === 'post1' && j.b === 'p1')

type Qa = { qa: { open(l: Level, solution: 'cheap'): Promise<void>, current(): Build, link(): Promise<string> }, letGo(): void, quiet(): boolean }
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const inCard = (page: Page, name: string) => page.getByRole('dialog').getByRole('button', { name, exact: true })
const clue = (page: Page) => page.locator('#spare')
const current = (page: Page) => page.evaluate(() => (window as unknown as Qa).qa.current())
/** The page's idle moments, where the check works. Held, they wait for letGo(). */
async function start(page: Page, held = false) {
  await page.addInitScript(held => {
    const waiting: (() => void)[] = []
    let last = 0
    const run = (f: () => void) => setTimeout(() => { last = performance.now(); f() }, 0)
    Object.assign(window, {
      requestIdleCallback: (f: () => void) => { last = performance.now(); if (held) waiting.push(f); else run(f); return 1 },
      letGo: () => { held = false; for (const f of waiting.splice(0)) run(f) },
      quiet: () => !waiting.length && performance.now() - last > 400,
    })
  }, held)
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').waitFor()
}
const letGo = (page: Page) => page.evaluate(() => (window as unknown as Qa).letGo())
/** The check is over: it has asked for no idle moment for a while. */
const checked = (page: Page) => page.waitForFunction(() => (window as unknown as Qa).quiet())
const open = (page: Page, l: Level, build: Build) =>
  page.evaluate(([l, cheap]) => (window as unknown as Qa).qa.open({ ...l, solutions: { ...l.solutions, cheap } }, 'cheap'), [l, build] as const)
async function win(page: Page) {
  await button(page, 'Chalo!').click()
  await expect(page.getByText('JUGAAD!', { exact: true })).toBeVisible({ timeout: 35000 })
}

test('a spare part is told, not named. Taken out by hand, the machine wins again and the clue is gone', async ({ page }) => {
  await start(page)
  await open(page, gali1, gali1.solutions.obvious)
  await win(page)
  await expect(clue(page)).toHaveText(SPARE)
  await expect(page.locator('#report')).not.toContainText(/crate|plank|nail/i)
  await inCard(page, 'Tweak').click()
  // X walks through the parts, in the order they were placed.
  const crate = gali1.solutions.obvious.parts.findIndex(p => p.kind === 'crate')
  for (let i = 0; i <= crate; i++) await page.keyboard.press('x')
  await page.keyboard.press('Delete')
  expect((await current(page)).parts.map(p => p.kind)).toEqual(['plank'])
  await win(page)
  await checked(page)
  await expect(clue(page)).toBeAttached()
  await expect(clue(page)).toHaveText('')
})

test('a spare joint counts too, and untying it by hand wins', async ({ page }) => {
  await start(page)
  await open(page, daily4, daily4.solutions.obvious)
  await win(page)
  await expect(clue(page)).toHaveText(SPARE)
  await inCard(page, 'Tweak').click()
  for (let i = 0; i <= hinge; i++) await page.keyboard.press('k')
  await page.keyboard.press('Delete')
  expect((await current(page)).joints).toEqual(without(daily4.solutions.obvious, hinge).joints)
  await win(page)
  await checked(page)
  await expect(clue(page)).toHaveText('')
})

test('the card never waits for the check. The line joins it once proven, with the buttons still in view', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 320 })
  await start(page, true)
  await open(page, daily4, daily4.solutions.obvious)
  await win(page)
  await expect(clue(page)).toHaveText('')
  await letGo(page)
  await expect(clue(page)).toHaveText(SPARE)
  await expect(clue(page)).toBeInViewport({ ratio: 1 })
  for (const name of ['Next', 'Tweak', 'Share link', 'More']) await expect(inCard(page, name)).toBeInViewport({ ratio: 1 })
  // Opening the card again shows the same win, with its clue.
  await inCard(page, 'Close').click()
  await button(page, 'Options').click()
  await expect(clue(page)).toHaveText(SPARE)
})

test('a check left behind never speaks on another build’s card', async ({ page }) => {
  await start(page, true)
  await open(page, daily4, daily4.solutions.obvious)
  await win(page)
  await open(page, daily4, without(daily4.solutions.obvious, hinge))
  await win(page)
  await letGo(page)
  await checked(page)
  await expect(clue(page)).toBeAttached()
  await expect(clue(page)).toHaveText('')
})

test('first steps and shared machines keep quiet, until the machine is the player’s own', async ({ page }) => {
  await start(page)
  await open(page, { ...daily4, tutorial: true }, daily4.solutions.obvious)
  await win(page)
  await checked(page)
  await expect(page.locator('#report')).not.toContainText(SPARE)
  await open(page, gali1, gali1.solutions.obvious)
  const link = await page.evaluate(() => (window as unknown as Qa).qa.link())
  await page.goto('about:blank')
  await page.goto(process.env.JUGAAD_PREVIEW! + link)
  await button(page, 'Watch it run').click()
  await expect(page.getByText('JUGAAD!', { exact: true })).toBeVisible({ timeout: 35000 })
  await checked(page)
  await expect(page.locator('#report')).not.toContainText(SPARE)
  // Taking a campaign machine over keeps it on the board.
  await inCard(page, 'Try to beat it').click()
  await win(page)
  await expect(clue(page)).toHaveText(SPARE)
})

test('at 640×320 the fullest daily card has room for the clue: every main button is in view', async ({ page, browserName }) => {
  // Day 17 plays Daily 17, whose obvious build has a spare fan.
  await page.clock.setFixedTime('2027-01-03T09:00:00Z')
  await page.addInitScript(revision => {
    const best = { rupees: 400, count: 9, stars: 1, badge: false, champion: false }
    localStorage.setItem('jugaad.4', JSON.stringify({ builds: {}, best: { day17: best }, winners: {}, tries: { day17: 4 }, lastDaily: 16, streak: 11,
      muted: true, wind: false, rain: false, rivals: { day17: { price: 12, at: Date.now() } }, revision }))
  }, REVISION)
  await page.setViewportSize({ width: 640, height: 320 })
  await start(page)
  await page.evaluate(() => window.qa.load('daily17', 'obvious'))
  await expect(page.locator('.mission b')).toHaveText('Daily #17')
  await win(page)
  // WebKit can take 20 seconds to finish checking the daily build after the win.
  await expect(clue(page)).toHaveText(SPARE, browserName === 'webkit' ? { timeout: 25000 } : {})
  const report = page.locator('#report')
  for (const line of ['New best!', 'your friend ₹12', 'Daily streak · 12', 'Tomorrow:']) await expect(report).toContainText(line)
  for (const name of ['Tweak', 'Share score', 'Levels']) await expect(inCard(page, name)).toBeInViewport({ ratio: 1 })
  await expect(clue(page)).toBeInViewport({ ratio: 1 })
})
