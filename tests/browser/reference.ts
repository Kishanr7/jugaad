import {expect,type Page} from '@playwright/test'
import {levels} from '../../src/levels'
import {GOLDEN} from '../../src/sim/golden'

export async function checkGolden(page:Page){
  expect(await page.evaluate(()=>window.qa.hashes())).toEqual(GOLDEN)
}

// Round twelve: a new player starts in Shuru, and Gali 1 opens after Shuru 6. Checks about Gali 1
// give the page a save that has tried Shuru 6 five times. Call before the page (re)loads.
export async function skipShuru(page:Page){
  await page.addInitScript(()=>{if(!localStorage.getItem('jugaad.4'))localStorage.setItem('jugaad.4',JSON.stringify({tries:{shuru6:5}}))})
}
export const gali1=levels.find(l=>l.id==='gali1')!

export async function placeTutorialPlank(page:Page){
  const board=page.locator('#stage>canvas')
  const r=(await board.boundingBox())!,p=gali1.solutions.cheap.parts[0]
  const card=(await page.getByRole('button',{name:/Plank,/}).boundingBox())!
  await page.mouse.move(card.x+card.width/2,card.y+card.height/2)
  await page.mouse.down()
  await page.mouse.move(r.x+r.width*p.x/1200,r.y+r.height*p.y/600,{steps:12})
  await page.mouse.up()
}
