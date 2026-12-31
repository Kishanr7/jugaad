import { expect, test, type Page } from '../console'
import { levels } from '../../src/levels'
import type { Build, Level } from '../../src/types'

// After a miss, the card compares the try with the closest earlier one on the same puzzle. Gali 6
// runs for two seconds, and these four builds stop short of the bell by different amounts.
const gali6 = levels.find(l => l.id === 'gali6')!, rasoi3 = levels.find(l => l.id === 'rasoi3')!
const { cheap, obvious } = gali6.solutions
const moved = (b: Build, id: string, dx: number): Build => ({ ...b, parts: b.parts.map(p => p.id === id ? { ...p, x: p.x + dx } : p) })
const builds = { 32: moved(cheap, 'p4', 30), 67: moved(obvious, 'drop', -60), 74: { ...cheap, joints: cheap.joints.slice(1) }, 85: { ...obvious, joints: obvious.joints.slice(1) } }

type Qa = { qa: { open(l: Level, solution: 'cheap'): Promise<void>, link(): Promise<string> } }
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const compared = (page: Page) => page.locator('#report p', { hasText: /closest/i })
async function start(page: Page) {
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await button(page, 'Play').waitFor()
}
const open = (page: Page, build: Build, l = gali6) =>
  page.evaluate(([l, cheap]) => (window as unknown as Qa).qa.open({ ...l, solutions: { ...l.solutions, cheap } }, 'cheap'), [l, build] as const)
async function ends(page: Page, stamp = 'TRY AGAIN') {
  await expect(page.getByText(stamp, { exact: true })).toBeVisible({ timeout: 35000 })
}
async function miss(page: Page, build: Build, l = gali6) {
  await open(page, build, l)
  await button(page, 'Chalo!').click()
  await ends(page)
}

for (const [width, height] of [[1200, 700], [640, 320]]) test(`at ${width}×${height} each miss is compared with the closest one, once, on a card that fits`, async ({ page }) => {
  await page.setViewportSize({ width, height })
  await start(page)
  const fits = () => page.getByRole('dialog').evaluate(d => d.scrollHeight <= d.clientHeight)
  await miss(page, builds[32])
  await expect(page.locator('#report')).toContainText('32% of the way there')
  await expect(compared(page)).toHaveCount(0)
  await miss(page, builds[74])
  await expect(compared(page)).toHaveText('Closest yet: 74%')
  expect(await fits()).toBe(true)
  // Opening the card again shows the same run, not another try.
  await button(page, 'Close').click()
  await button(page, 'Options').click()
  await expect(compared(page)).toHaveText('Closest yet: 74%')
  await miss(page, builds[67])
  await expect(compared(page)).toHaveText('This try 67% · closest 74%')
  expect(await fits()).toBe(true)
  await miss(page, builds[74])
  await expect(compared(page)).toHaveText('Same as your closest: 74%')
  await miss(page, builds[85])
  await expect(page.locator('#report')).toContainText('stopped a finger short of the bell')
  await expect(compared(page)).toHaveText('Closest yet: 85%')
  expect(await fits()).toBe(true)
})

test('another puzzle and a win start afresh, and a first-steps puzzle never compares', async ({ page }) => {
  await start(page)
  await miss(page, builds[74])
  await miss(page, { ...rasoi3.solutions.cheap, joints: [] }, rasoi3)
  await expect(page.locator('#report')).toContainText('% of the way there')
  await expect(compared(page)).toHaveCount(0)
  await miss(page, builds[32], { ...gali6, tutorial: true })
  await expect(compared(page)).toHaveCount(0)
  await open(page, cheap)
  await button(page, 'Chalo!').click()
  await ends(page, 'JUGAAD!')
  // Tries at a cheaper fix compare with each other, not with the ones before the win.
  await miss(page, builds[32])
  await expect(compared(page)).toHaveCount(0)
  await miss(page, builds[74])
  await expect(compared(page)).toHaveText('Closest yet: 74%')
})

test('joint advice takes the place of the comparison, and that try still counts', async ({ page }) => {
  // The advice names the fix. With both, the buttons went past the edge of the smallest card.
  await page.setViewportSize({ width: 640, height: 320 })
  await start(page)
  const { cheap, obvious } = rasoi3.solutions
  await miss(page, { ...obvious, joints: [] }, rasoi3)
  await miss(page, { ...cheap, joints: [{ ...cheap.joints[0], kind: 'nail', bi: 4 }] }, rasoi3)
  await expect(page.locator('#report')).toContainText('it can’t tip')
  await expect(compared(page)).toHaveCount(0)
  await expect(button(page, 'See miss')).toBeInViewport({ ratio: 1 })
  await miss(page, { ...cheap, joints: [] }, rasoi3)
  await expect(compared(page)).toHaveText('This try 58% · closest 81%')
})

test('a shared build is not one of the player’s tries', async ({ page }) => {
  await start(page)
  await open(page, builds[32])
  const link = await page.evaluate(() => (window as unknown as Qa).qa.link())
  await page.goto('about:blank')
  await page.goto(process.env.JUGAAD_PREVIEW! + link)
  for (const last of [false, true]) {
    await button(page, 'Watch it run').click()
    await ends(page)
    await expect(page.locator('#report')).toContainText('32% of the way there')
    await expect(compared(page)).toHaveCount(0)
    if (!last) await page.getByRole('dialog').getByRole('button', { name: 'Replay', exact: true }).click()
  }
})
