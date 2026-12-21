import { expect, test } from '../console'
import { released } from '../round8-replays'

test('a round-seven Gali 7 link replays its win on the original board without changing progress', async ({page}) => {
  const replay = released.find(r => r.id === 'gali7' && r.v === 3)!
  await page.goto(process.env.JUGAAD_PREVIEW! + replay.hash)
  await expect(page.locator('.mission')).toContainText(replay.title)
  await expect(page.locator('dialog')).toContainText('Watch only')
  await expect(page.getByRole('button',{name:'Try to beat it'})).toHaveCount(0)
  const save = () => page.evaluate(() => localStorage.getItem('jugaad.2'))
  const before = await save()
  await page.getByRole('button',{name:'Watch it run'}).click()
  await expect(page.locator('.stamp.won')).toBeVisible({timeout:18000})
  await page.getByRole('button',{name:'Close',exact:true}).click()
  await expect(page.locator('footer .onward')).toBeHidden()
  await expect(page.locator('footer [data-do=reset]')).toHaveAccessibleName('Replay')
  expect(await save()).toBe(before)
})
