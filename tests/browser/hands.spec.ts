import { expect, test, type Page } from '../console'

async function bench(page:Page){
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.getByRole('button',{name:'Sandbox',exact:true}).click()
  const stage=page.locator('#stage>canvas')
  await expect(stage).toBeVisible()
  const box=(await stage.boundingBox())!
  const xy=(x:number,y:number):[number,number]=>[box.x+x*box.width/1200,box.y+y*box.height/600]
  const add=async(kind:string,x:number,y:number)=>{
    const card=page.locator(`[data-kind="${kind}"]`)
    await card.scrollIntoViewIfNeeded()
    const b=(await card.boundingBox())!
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2)
    await page.mouse.down()
    await page.mouse.move(...xy(x,y),{steps:6})
    await page.mouse.up()
  }
  const build=()=>page.evaluate(()=>window.qa.current())
  return {xy,add,build}
}

test('join, retie and untie distant parts without disturbing a nearby nail',async({page})=>{
  const {xy,add,build}=await bench(page)
  await add('plank',450,320)
  await add('plank',630,320)
  await add('brick',830,360)
  const pair=await build()
  expect(pair.joints).toHaveLength(1)
  await page.getByRole('button',{name:'Join',exact:true}).click()
  await page.mouse.click(...xy(720,320))
  expect((await build()).joints[1]).toMatchObject({kind:'rope',ai:0,bi:2})
  await page.mouse.click(...xy(775,340))
  expect((await build()).joints[1].kind).toBe('band')
  await page.getByRole('button',{name:'Untie'}).click()
  expect(await build()).toEqual(pair)
})

test('drag-turn previews before release and arrows move a whole assembly',async({page})=>{
  const {xy,add,build}=await bench(page)
  await add('plank',450,320)
  await add('plank',630,320)
  const pair=await build()
  const button=(await page.getByRole('button',{name:/Rotate 15/}).boundingBox())!
  await page.mouse.move(button.x+button.width/2,button.y+button.height/2)
  await page.mouse.down()
  await page.mouse.move(...xy(730,380),{steps:8})
  await expect(page.locator('.hands canvas')).toBeVisible()
  expect(await build()).toEqual(pair)
  await page.mouse.up()
  expect((await build()).parts[1].rot).not.toBe(0)
  await page.keyboard.press('Control+z')
  expect(await build()).toEqual(pair)
  await page.keyboard.press('x')
  await page.keyboard.press('Shift+ArrowRight')
  expect((await build()).parts.map(p=>p.x)).toEqual([451,631])
  expect((await build()).joints).toEqual(pair.joints)
})

test('a touch drag can aim a band from one end of a small piece to another',async({browser,browserName,watchConsole})=>{
  test.skip(browserName!=='chromium','The touch driver uses CDP')
  const page=await browser.newPage({hasTouch:true,reducedMotion:'reduce',viewport:{width:844,height:390}})
  watchConsole(page)
  try{
    const {xy,build}=await bench(page)
    const driver=await page.context().newCDPSession(page)
    const drag=async(from:string|[number,number],to:[number,number],swipe=false)=>{
      if(typeof from==='string'){
        const item=page.locator(`[data-kind="${from}"]`)
        await item.scrollIntoViewIfNeeded()
        const card=(await item.boundingBox())!
        from=[card.x+card.width/2,card.y+card.height/2]
      }
      for(let i=0;i<=8;i++){
        const [x,y]=from.map((v,j)=>v+(to[j]-v)*i/8)
        await driver.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y}]})
      }
      if(!swipe)await expect(page.locator('.hands canvas')).toBeVisible()
      await driver.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }
    const tray=page.locator('#tray'),t=(await tray.boundingBox())!
    await drag([t.x+t.width/2,t.y+120],[t.x+t.width/2,t.y+20],true)
    expect(await tray.evaluate(el=>el.scrollTop)).toBeGreaterThan(60)
    expect((await build()).parts).toHaveLength(0)
    await drag('plank',xy(390,320))
    await drag('brick',xy(810,310))
    await page.getByRole('button',{name:'Join',exact:true}).tap()
    await page.locator('[data-hand="band"]').tap()
    await drag(xy(777,310),xy(480,320))
    expect((await build()).joints).toEqual([{a:'p1',ai:1,b:'p0',bi:2,kind:'band'}])
  }finally{await page.close()}
})
