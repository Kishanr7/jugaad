import { expect, test } from '../console'
import { dailies, levels } from '../../src/levels'
import { cost } from '../../src/parts'

test.beforeEach(async({page})=>{
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await expect(page.getByRole('button',{name:'Play',exact:true})).toBeVisible()
})
const button=(page:import('@playwright/test').Page,name:string)=>page.getByRole('button',{name,exact:true})

test('the goal card names the three-star price and keeps clear of the goal on every puzzle',async({page})=>{
  test.setTimeout(120000)
  const ids=[...levels.map(l=>l.id).filter(id=>id!=='gali1'&&id!=='gali2'),...Array.from({length:14},(_,i)=>'daily'+(i+1))]
  for(const id of ids){
    await page.evaluate(id=>window.qa.load(id),id)
    const l=dailies.find(l=>l.id===id)??levels.find(l=>l.id===id)!, g=l.goal!
    const card=page.locator('#goal-card')
    await expect(card).toBeVisible()
    // Round twelve: any win in Shuru earns three stars, so its card names no price.
    if(!l.slots?.length)await expect(card).toContainText(`★★★ at ₹${cost(l.solutions.cheap)} or less`)
    const board=(await page.locator('#stage>canvas').boundingBox())!, c=(await card.boundingBox())!
    const goal={x:board.x+board.width*(g.x-g.w/2)/1200,y:board.y+board.height*(g.y-g.h/2)/600,w:board.width*g.w/1200,h:board.height*g.h/600}
    const overlap=c.x<goal.x+goal.w&&goal.x<c.x+c.width&&c.y<goal.y+goal.h&&goal.y<c.y+c.height
    expect(overlap,`${id}: card ${JSON.stringify(c)} covers goal ${JSON.stringify(goal)}`).toBe(false)
  }
})

test('the cost bar shows the star target, then the stars a build would earn',async({page})=>{
  await page.evaluate(()=>window.qa.load('chhat1'))
  const l=levels.find(l=>l.id==='chhat1')!
  await expect(page.locator('#money em')).toHaveText(`★★★ ≤ ₹${cost(l.solutions.cheap)}`)
  await expect(page.locator('#money i b.three')).toHaveCount(1)
  await expect(page.locator('#money')).toHaveAttribute('title',/^₹0 \/ ₹\d+ · ★★★ at ₹\d+ or less, ★★ at ₹\d+ or less$/)
  await page.evaluate(()=>window.qa.load('chhat1','cheap'))
  await expect(page.locator('#money em')).toHaveText('★★★')
  await page.evaluate(()=>window.qa.load('chhat1','obvious'))
  await expect(page.locator('#money em')).toHaveText(/^★★[★☆]$/)
})

test('a stuck run skips ahead, says how close it came, and focuses Tweak',async({page})=>{
  await page.evaluate(()=>window.qa.load('chhat1'))
  const started=Date.now()
  await button(page,'Chalo!').click()
  await expect(page.getByText('Nothing is moving. Skipping to the end.')).toBeVisible({timeout:4000})
  await expect(page.getByText('TRY AGAIN',{exact:true})).toBeVisible({timeout:6000})
  // Chhat 1 allows 5.5 s; skipping ahead should end it well before that.
  expect(Date.now()-started).toBeLessThan(5000)
  await expect(page.locator('#report')).toContainText('hardly moved toward the goal')
  await expect(button(page,'Tweak')).toBeFocused()
})

test('a win pops three stars and focuses Next',async({page})=>{
  await page.evaluate(()=>window.qa.load('gali1','cheap'))
  await button(page,'Chalo!').click()
  await expect(page.locator('.stamp.won')).toBeVisible({timeout:18000})
  await expect(page.locator('.result .stars.pop b.on')).toHaveCount(3)
  await expect(page.locator('#report')).toContainText('Best price matched')
  await expect(button(page,'Next')).toBeFocused()
})

test('the specific hint caps the win at two stars, also on a second win',async({page})=>{
  await page.evaluate(()=>window.qa.load('gali3'))
  await button(page,'Hint').click()
  await expect(page.getByRole('dialog')).toContainText('The next hint and the sketch cap this puzzle at ★★ on this visit.')
  await button(page,'Next hint').click()
  await expect(page.getByRole('dialog')).toContainText('With this hint, this puzzle can earn up to ★★ on this visit.')
  await button(page,'Got it').click()
  await page.evaluate(()=>window.qa.load('gali3','cheap'))
  await button(page,'Chalo!').click()
  await expect(page.locator('.stamp.won')).toBeVisible({timeout:18000})
  await expect(page.locator('.result .stars.pop b.on')).toHaveCount(2)
  await expect(page.locator('#report')).toContainText('Hint used')
  // Winning again with the same build on this visit stays at two stars.
  await button(page,'Tweak').click()
  await button(page,'Chalo!').click()
  await expect(page.locator('.stamp.won')).toBeVisible({timeout:18000})
  await expect(page.locator('.result .stars.pop b.on')).toHaveCount(2)
})

test('the Pure Jugaad part is marked in the tray',async({page})=>{
  await page.evaluate(()=>window.qa.load('chhat1'))
  const silly=levels.find(l=>l.id==='chhat1')!.silly
  await expect(page.locator(`#tray .part.silly[data-kind=${silly}] .badge-mark`)).toHaveText('✦')
  await expect(page.locator('#tray .part.silly')).toHaveCount(1)
})
