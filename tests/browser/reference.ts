import {expect,type Page} from '@playwright/test'
import {levels} from '../../src/levels'
import {GOLDEN} from '../../src/sim/golden'

export async function checkGolden(page:Page){
  expect(await page.evaluate(()=>window.qa.hashes())).toEqual(GOLDEN)
}

export async function placeTutorialPlank(page:Page){
  const board=page.locator('#stage>canvas')
  const r=(await board.boundingBox())!,p=levels[0].solutions.cheap.parts[0]
  const card=(await page.getByRole('button',{name:/Plank,/}).boundingBox())!
  await page.mouse.move(card.x+card.width/2,card.y+card.height/2)
  await page.mouse.down()
  await page.mouse.move(r.x+r.width*p.x/1200,r.y+r.height*p.y/600,{steps:12})
  await page.mouse.up()
}
