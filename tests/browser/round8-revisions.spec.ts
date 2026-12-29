import { expect, test } from '../console'
import { released } from '../round8-replays'
import { boardAt } from '../../src/levels/replaced'
import { levels } from '../../src/levels'
import { cost } from '../../src/parts'

test('muting a stale round-seven tab cannot roll back a new Gali 7 win', async ({ page, context }) => {
  const legacy = {
    rasoiRevision: 3, muted: false, tries: { gali6: 5 },
    best: { gali7: { rupees: 48, count: 4, stars: 3, badge: false, champion: false } },
    winners: { gali7: boardAt('gali7', 3)!.solutions.cheap },
  }
  const oldTab = await context.newPage()
  await oldTab.goto(process.env.JUGAAD_PREVIEW!)
  const writeOldBook = (muted: boolean) => oldTab.evaluate(book => {
    localStorage.setItem('jugaad.2', JSON.stringify(book))
  }, { ...legacy, muted })
  await writeOldBook(false)
  await page.bringToFront()
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  await page.evaluate(() => window.qa.load('gali7', 'cheap'))
  await page.getByRole('button', { name: 'Chalo!' }).click()
  await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 18000 })
  await writeOldBook(true)
  await page.reload()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('[data-do=level-gali7]')).toHaveAccessibleName(/3 stars/)
  const book = await page.evaluate(() => JSON.parse(localStorage.getItem('jugaad.4')!))
  // The live board's cheap build: round fourteen's one plank on the wall peg.
  expect(book.best.gali7.rupees).toBe(cost(levels.find(l => l.id === 'gali7')!.solutions.cheap))
  expect(book.best['gali7-v3']).toEqual(legacy.best.gali7)
  expect(book.muted).toBe(false)
})

test('a round-seven Gali 7 link replays its win on the original board without changing progress', async ({page}) => {
  const replay = released.find(r => r.id === 'gali7' && r.v === 3)!
  await page.goto(process.env.JUGAAD_PREVIEW! + replay.hash)
  await expect(page.locator('.mission')).toContainText(replay.title)
  await expect(page.locator('dialog')).toContainText('Watch only')
  await expect(page.getByRole('button',{name:'Try to beat it'})).toHaveCount(0)
  const save = () => page.evaluate(() => localStorage.getItem('jugaad.4'))
  const before = await save()
  await page.getByRole('button',{name:'Watch it run'}).click()
  await expect(page.locator('.stamp.won')).toBeVisible({timeout:18000})
  await page.getByRole('button',{name:'Close',exact:true}).click()
  await expect(page.locator('footer .onward')).toBeHidden()
  await expect(page.locator('footer [data-do=reset]')).toHaveAccessibleName('Replay')
  expect(await save()).toBe(before)
})
