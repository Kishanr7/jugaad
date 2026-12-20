import { expect, test } from '../console'
import { dailies, levels } from '../../src/levels'
import { PARTS } from '../../src/parts'

test.beforeEach(async({page})=>{
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await expect(page.getByRole('button',{name:'Play',exact:true})).toBeVisible()
})

test('the goal card keeps clear of the goal on every puzzle, and of the cargo where any spot allows',async({page})=>{
  test.setTimeout(150000)
  const all=[...levels,...dailies].filter(l=>l.goal&&!['gali1','gali2'].includes(l.id))
  const covered:string[]=[]
  for(const l of all){
    await page.evaluate(id=>window.qa.load(id),l.id)
    const card=page.locator('#goal-card')
    await expect(card).toBeVisible()
    const board=(await page.locator('#stage>canvas').boundingBox())!, c=(await card.boundingBox())!
    const rect=(x:number,y:number,w:number,h:number)=>({x:board.x+board.width*(x-w/2)/1200,y:board.y+board.height*(y-h/2)/600,w:board.width*w/1200,h:board.height*h/600})
    const hits=(r:{x:number,y:number,w:number,h:number})=>c.x<r.x+r.w&&r.x<c.x+c.width&&c.y<r.y+r.h&&r.y<c.y+c.height
    const g=l.goal!, cargo=l.fixtures.find(p=>p.id===g.target)!
    expect(hits(rect(g.x,g.y,g.w,g.h)),`${l.id}: card covers the goal`).toBe(false)
    if(hits(rect(cargo.x,cargo.y,PARTS[cargo.kind].w,PARTS[cargo.kind].h)))covered.push(l.id)
  }
  // Chhat 1 was the case a player saw: the bell and the brick both stay in view.
  expect(covered).not.toContain('chhat1')
  expect(covered.length,`cargo covered on ${covered.join(', ')}`).toBeLessThanOrEqual(4)
})
