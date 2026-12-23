import { expect, test } from '../console'
import { released } from '../rasoi-replays'
import { replaced } from '../../src/levels/replaced'

for (const { title, hash } of released) {
  test(`released ${title} link plays its original winner without crediting the replacement`, async ({ page }) => {
    await page.goto(process.env.JUGAAD_PREVIEW! + hash)
    await expect(page.locator('dialog')).toContainText('Watch only')
    await expect(page.locator('.mission')).toContainText(title)
    await expect(page.getByRole('button',{name:'Try to beat it'})).toHaveCount(0)
    await page.getByRole('button',{name:'Watch it run'}).click()
    await expect(page.locator('.stamp.won')).toBeVisible({timeout:18000})
    await page.getByRole('button',{name:'Close',exact:true}).click()
    await expect(page.locator('footer .onward')).toBeHidden()
    await expect(page.locator('footer [data-do=reset]')).toHaveAccessibleName('Replay')
    const book = await page.evaluate(() => JSON.parse(localStorage.getItem('jugaad.3') || '{}'))
    expect(book.best ?? {}).toEqual({})
    expect(book.tries ?? {}).toEqual({})
  })
}

test('an old three-balloon win leaves Rassa-kashi empty, editable and unscored', async ({ page }) => {
  const machine = replaced.get(3)!.get('rasoi5')!.solutions.cheap
  await page.addInitScript(build => {
    localStorage.setItem('jugaad.2',JSON.stringify({
      builds:{rasoi5:build}, winners:{rasoi5:build}, tries:{rasoi4:5,rasoi5:1},
      best:{rasoi5:{rupees:51,count:3,stars:3,badge:true,champion:false}}
    }))
  },machine)
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.getByRole('button',{name:'Play',exact:true}).click()
  await expect(page.locator('[data-do=level-rasoi6]')).toBeEnabled()
  await page.getByRole('button',{name:/Rasoi 5, Rassa-kashi, 0 stars/}).click()
  await expect(page.locator('#stage>canvas')).toBeVisible()
  const parts = () => page.evaluate(() => window.qa.current().parts.map(p=>p.kind))
  expect(await parts()).toEqual([])
  await page.getByRole('button',{name:'Options'}).click()
  await expect(page.locator('dialog')).toBeVisible()
  await expect(page.getByRole('button',{name:'Restore best'})).toHaveCount(0)
  await page.getByRole('button',{name:'Close',exact:true}).click()
  await page.locator('#tray [data-kind=bamboo]').click()
  expect(await parts()).toEqual(['bamboo'])
  await page.getByRole('button',{name:'Delete',exact:true}).click()
  expect(await parts()).toEqual([])
})
