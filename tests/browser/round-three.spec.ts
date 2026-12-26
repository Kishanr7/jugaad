import { expect, test } from '../console'
import { levels } from '../../src/levels'

test.beforeEach(async({page})=>{
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await expect(page.getByRole('button',{name:'Play',exact:true})).toBeVisible()
})

test('from Gali 3 on, the goal shows for a few seconds and comes back from the goal bar',async({page})=>{
  await page.evaluate(()=>window.qa.load('gali3'))
  const card=page.locator('#goal-card')
  await expect(card).toBeVisible()
  const task=await page.locator('.mission span').textContent()
  await expect(card).toContainText(task!)
  await expect(card).toBeHidden({timeout:6000})
  await page.locator('.mission').click()
  await expect(card).toBeVisible()
  await page.locator('#stage').dispatchEvent('pointerdown')
  await expect(card).toBeHidden()
  await expect(page.locator('#tip')).toBeEmpty()
  // Space on the goal bar shows the goal and must not press Chalo!
  await page.locator('.mission').focus()
  await page.keyboard.press('Space')
  await expect(card).toBeVisible()
  await expect(page.locator('.bench')).not.toHaveClass(/\brunning\b/)
})

test('the first two puzzles walk through the build and skip the goal card',async({page})=>{
  await page.evaluate(()=>window.qa.load('gali1'))
  await expect(page.locator('#goal-card')).toHaveCount(0)
  await expect(page.locator('#tip')).toHaveText('Drag the plank here')
  await page.evaluate(()=>window.qa.load('gali2'))
  await expect(page.locator('#goal-card')).toHaveCount(0)
  await expect(page.locator('#tip')).toHaveText('Drag a plank under the chai')
  await page.evaluate(()=>window.qa.load('gali2','cheap'))
  await expect(page.locator('#tip')).toContainText('Ready! Press Chalo!')
})

test('a win stamps JUGAAD! in green and a miss stamps TRY AGAIN in red',async({page})=>{
  await page.evaluate(()=>window.qa.load('gali1','cheap'))
  await page.getByRole('button',{name:'Chalo!'}).click()
  const won=page.locator('.stamp.won')
  await expect(won).toHaveText('JUGAAD!',{timeout:18000})
  await expect(won).toHaveCSS('color','rgb(35, 122, 59)')
  await page.evaluate(()=>window.qa.load('gali1'))
  await page.getByRole('button',{name:'Chalo!'}).click()
  const lost=page.locator('.stamp.lost')
  await expect(lost).toHaveText('TRY AGAIN',{timeout:35000})
  await expect(lost).toHaveCSS('color','rgb(190, 48, 30)')
})

test('the part toolbar never covers a walkthrough tip',async({page})=>{
  for(const size of [{width:1440,height:900},{width:844,height:390}]){
    await page.setViewportSize(size)
    await page.evaluate(()=>window.qa.load('gali2'))
    // Drop the plank on its outline under the chai, the way reference.ts places the Gali 1 plank.
    const board=(await page.locator('#stage>canvas').boundingBox())!
    const card=(await page.locator('#tray [data-kind=plank]').boundingBox())!
    const p=levels.find(l=>l.id==='gali2')!.solutions.cheap.parts.find(p=>p.kind==='plank')!
    await page.mouse.move(card.x+card.width/2,card.y+card.height/2)
    await page.mouse.down()
    await page.mouse.move(board.x+board.width*p.x/1200,board.y+board.height*p.y/600,{steps:12})
    await page.mouse.up()
    const handle=page.locator('#handle'), tip=page.locator('#tip')
    await expect(handle).toBeVisible()
    await expect(tip).not.toBeEmpty()
    const a=(await handle.boundingBox())!, b=(await tip.boundingBox())!
    const overlap=a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height
    expect(overlap,`toolbar ${JSON.stringify(a)} covers tip ${JSON.stringify(b)} at ${size.width}x${size.height}`).toBe(false)
  }
})

test('the first Gali 2 tip points down at the chai without covering it, then lets go',async({page})=>{
  const level=levels.find(l=>l.id==='gali2')!, chai=level.fixtures.find(f=>f.id==='cargo')!, tip=page.locator('#tip')
  const where=async()=>{
    const board=(await page.locator('#stage>canvas').boundingBox())!, box=(await tip.boundingBox())!, f=board.width/1200
    const aim=await tip.evaluate(el=>parseFloat((el as HTMLElement).style.getPropertyValue('--aim')))
    return {left:box.x-board.x,off:Math.abs(box.x+box.width/2+aim-(board.x+chai.x*f)),gap:board.y+chai.y*f-(box.y+box.height),f}
  }
  for(const size of [{width:1536,height:730},{width:1280,height:720},{width:844,height:390},{width:667,height:375},{width:568,height:320}]){
    await page.setViewportSize(size)
    await page.evaluate(()=>window.qa.load('gali2'))
    await expect(tip).toBeVisible()
    await expect(tip).toHaveClass(/\baim\b/)
    const {left,off,gap,f}=await where()
    expect(left,`${size.width} left`).toBeGreaterThanOrEqual(0)
    expect(off,`${size.width} arrow`).toBeLessThan(3)
    // Clear of the chai and its marker, but close enough to read as pointing at it.
    expect(gap,`${size.width} gap`).toBeGreaterThan(80*f)
    expect(gap,`${size.width} gap`).toBeLessThan(80*f+40)
  }
  // The heading can wrap after the tip is placed and shrink the board: the tip keeps to the chai.
  await page.setViewportSize({width:1280,height:720})
  await page.evaluate(()=>window.qa.load('gali2'))
  await page.locator('.mission span').evaluate(el=>{el.textContent+=' '+el.textContent+' '+el.textContent})
  expect((await where()).off,'after the heading wraps').toBeLessThan(3)
  // Once the plank is down the tip talks about the wheels, back in its usual place.
  await page.evaluate(()=>window.qa.load('gali2','cheap'))
  await expect(tip).not.toHaveClass(/\baim\b/)
})
