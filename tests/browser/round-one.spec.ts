import {test, expect} from '../console'
import {dailies,levels} from '../../src/levels'
import {PARTS} from '../../src/parts'
import {skipShuru} from './reference'

test.beforeEach(async({page})=>{
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await expect(page.getByRole('button',{name:'Play',exact:true})).toBeVisible()
})

test('one starting key, then three after Shuru, locked handler and next key after a win',async({page})=>{
  await page.getByRole('button',{name:'Play',exact:true}).click()
  const keys=page.locator('.numbers button')
  await expect(keys).toHaveCount(30)
  // Round twelve: a new player starts in Shuru. Shuru 6 opens the first key of every other world.
  const open=keys.and(page.locator(':not([aria-disabled=true])'))
  await expect(open).toHaveCount(1)
  await expect(page.locator('[data-do=level-shuru1]')).toBeEnabled()
  for(const world of ['gali','chhat','rasoi'])await expect(page.locator('[data-do=level-'+world+'1]')).toBeDisabled()
  await skipShuru(page)
  await page.reload()
  await page.getByRole('button',{name:'Play',exact:true}).click()
  await expect(open).toHaveCount(4)
  for(const world of ['gali','chhat','rasoi']){
    await expect(page.locator('[data-do=level-'+world+'1]')).toBeEnabled()
  }
  const locked=page.locator('[data-do=level-gali2]')
  await expect(locked).toBeDisabled()
  // A forged click must not bypass the action handler either.
  await locked.evaluate(el=>{
    el.removeAttribute('aria-disabled')
    if(el instanceof HTMLButtonElement)el.click()
  })
  await page.getByRole('button',{name:/Gali 1,/}).click()
  await expect(page.locator('.mission b')).toHaveText('Gali 1')
  await page.evaluate(()=>window.qa.load('gali1','cheap'))
  await page.getByRole('button',{name:'Chalo!'}).click()
  const dialog=page.getByRole('dialog')
  await expect(dialog.getByRole('button',{name:'Next'})).toBeVisible({timeout:20000})
  await expect(dialog.locator('[data-do=bill]')).toHaveCount(1)
  await expect(dialog.locator('[data-do=bill]')).toBeHidden()
  await dialog.getByRole('button',{name:'Next'}).click()
  await expect(page.locator('.mission b')).toHaveText('Gali 2')
  const stage=(await page.locator('#stage>canvas').boundingBox())!
  for(const part of levels.find(l=>l.id==='gali2')!.solutions.cheap.parts){
    const card=page.getByRole('button',{name:new RegExp('^'+PARTS[part.kind].name+',')})
    const box=(await card.boundingBox())!
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
    await page.mouse.down()
    await page.mouse.move(stage.x+stage.width*part.x/1200,stage.y+stage.height*part.y/600,{steps:10})
    await page.mouse.up()
  }
  expect(await page.evaluate(()=>window.qa.current().joints.map(j=>j.kind))).toEqual(['nail','hinge','hinge'])
  await page.getByRole('button',{name:'Chalo!'}).click()
  await expect(dialog.getByText('JUGAAD!',{exact:true})).toBeVisible({timeout:20000})
})

test('daily success opens the picker without starting Gali',async({page})=>{
  await page.getByRole('button',{name:'Daily Jugaad'}).click()
  const label=page.locator('.mission b')
  await expect(label).toHaveText(/^Daily #\d+$/)
  const n=Number((await label.innerText()).split('#')[1])
  const daily=dailies[(n-1)%dailies.length]
  await page.evaluate(id=>window.qa.load(id,'cheap'),daily.id)
  await page.getByRole('button',{name:'Chalo!'}).click()
  const dialog=page.getByRole('dialog')
  await expect(dialog.getByRole('button',{name:'Share score'})).toBeVisible({timeout:30000})
  await dialog.getByRole('button',{name:'Levels'}).click()
  await expect(page.locator('.numbers button')).toHaveCount(30)
})

test('dismiss a miss and open Hint from the bench without Reset',async({page})=>{
  await page.evaluate(()=>window.qa.load('gali1'))
  await page.getByRole('button',{name:'Chalo!'}).click()
  const dialog=page.getByRole('dialog')
  await expect(dialog.getByText('TRY AGAIN')).toBeVisible({timeout:35000})
  await dialog.getByRole('button',{name:'Close',exact:true}).click()
  await page.getByRole('button',{name:'Hint',exact:true}).click()
  await expect(dialog).toContainText('Where to start')
  await dialog.getByRole('button',{name:'Got it'}).click()
  await expect(page.getByRole('button',{name:'Chalo!'})).toBeVisible()
})
