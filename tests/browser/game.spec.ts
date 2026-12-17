import {test,expect} from '@playwright/test'
import {mkdirSync} from 'node:fs'
import {levels,dailies} from '../../src/levels'
import {GOLDEN} from '../../src/sim/golden'
import type {Build} from '../../src/types'

declare global {
  interface Window {
    qa: {
      hashes():Promise<string[]>
      load(id:string,solution?:'obvious'|'cheap'):Promise<void>
      at(step:number):string
      current():Build
      link():Promise<string>
    }
  }
}
const screens='screenshots/'
mkdirSync(screens,{recursive:true})
test.beforeEach(async({page})=>{
  page.on('pageerror',err=>{throw err})
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await expect(page.getByRole('button',{name:'Play',exact:true})).toBeVisible()
})

test('golden hashes after 600 steps',async({page})=>{
  expect(await page.evaluate(()=>window.qa.hashes())).toEqual(GOLDEN)
})
test('load level one, run its reference solution and save the bill',async({page})=>{
  await page.evaluate(()=>window.qa.load('gali1','cheap'))
  await page.getByRole('button',{name:'Chalo!'}).click()
  await expect(page.getByText('JUGAAD!',{exact:true})).toBeVisible({timeout:18000})
  await page.screenshot({path:screens+'success-'+test.info().project.name+'.png'})
  const download=page.waitForEvent('download',{timeout:4000})
  await page.getByRole('button',{name:'Bill PNG'}).click()
  expect((await download).suggestedFilename()).toBe('jugaad-gali1.png')
  const clip=page.getByRole('button',{name:'Save clip'})
  if(await clip.isVisible()){
    const saved=page.waitForEvent('download',{timeout:15000})
    await clip.click()
    const file=await saved
    expect(file.suggestedFilename()).toMatch(/\.(webm|mp4)$/)
    expect(await file.failure()).toBeNull()
  }
  await page.getByRole('button',{name:'Tweak'}).click()
  expect(await page.evaluate(()=>window.qa.current())).toEqual(levels[0].solutions.cheap)
})
test('build the tutorial by hand, undo, redo and replay its link',async({page,browserName})=>{
  await page.screenshot({path:screens+'home-'+browserName+'.png'})
  await page.getByRole('button',{name:'Play',exact:true}).click()
  await page.screenshot({path:screens+'levels-'+browserName+'.png'})
  await page.getByRole('button',{name:/Gali 1,/}).click()
  const board=page.locator('#stage>canvas')
  await expect(board).toBeVisible()
  await page.screenshot({path:screens+'tutorial-'+browserName+'.png'})
  const r=(await board.boundingBox())!,p=levels[0].solutions.cheap.parts[0]
  const card=(await page.getByRole('button',{name:/Plank,/}).boundingBox())!
  await page.mouse.move(card.x+card.width/2,card.y+card.height/2)
  await page.mouse.down()
  await page.mouse.move(r.x+r.width*p.x/1200,r.y+r.height*p.y/600,{steps:12})
  await page.mouse.up()
  expect((await page.evaluate(()=>window.qa.current())).joints[0]?.kind).toBe('nail')
  await page.getByRole('button',{name:'Undo'}).click()
  expect((await page.evaluate(()=>window.qa.current())).parts).toHaveLength(0)
  await page.getByRole('button',{name:'Redo'}).click()
  const hash=await page.evaluate(()=>window.qa.link())
  await page.goto(process.env.JUGAAD_PREVIEW!+hash)
  await page.getByRole('button',{name:'Watch it run'}).click({timeout:6000})
  await expect(page.getByText('JUGAAD!',{exact:true})).toBeVisible({timeout:18000})
})
test('keyboard build and landscape sandbox',async({page,browserName})=>{
  await page.setViewportSize({width:844,height:390})
  await page.getByRole('button',{name:'Sandbox',exact:true}).click()
  const card=page.getByRole('button',{name:/Bamboo,/})
  await expect(page.locator('#stage>canvas')).toBeInViewport({ratio:.99})
  await expect(page.getByRole('button',{name:'Chalo!'})).toBeInViewport({ratio:.95})
  await card.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('r')
  const build=await page.evaluate(()=>window.qa.current())
  expect(build.parts[0]).toMatchObject({rot:1,x:610})
  await page.screenshot({path:screens+'sandbox-'+browserName+'.png'})
  await page.keyboard.press('Space')
  await expect(page.getByRole('button',{name:'Reset',exact:true})).toBeVisible()
  await page.keyboard.press('Space')
  expect(await page.evaluate(()=>window.qa.current())).toEqual(build)
})
test('touch placement on a landscape phone',async({browser,browserName})=>{
  const page=await browser.newPage({hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:2,reducedMotion:'reduce'})
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.getByRole('button',{name:'Play',exact:true}).tap()
  await page.screenshot({path:screens+'phone-select-'+browserName+'.png'})
  await page.getByRole('button',{name:/Gali 1,/}).tap()
  const card=page.getByRole('button',{name:/Plank,/})
  await expect(card).toBeVisible()
  if(browserName==='chromium'){
    const c=(await card.boundingBox())!,r=(await page.locator('#stage>canvas').boundingBox())!
    const driver=await page.context().newCDPSession(page)
    const x=c.x+c.width/2, y=c.y+c.height/2
    const piece=levels[0].solutions.cheap.parts[0]
    for(let i=0;i<=12;i++){
      await driver.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{
        x:x+(r.x+r.width*piece.x/1200-x)*i/12,y:y+(r.y+r.height*piece.y/600-y)*i/12
      }]})
    }
    await driver.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    expect((await page.evaluate(()=>window.qa.current())).joints[0]?.kind).toBe('nail')
  }else await card.tap()
  expect((await page.evaluate(()=>window.qa.current())).parts[0]?.kind).toBe('plank')
  await page.close()
})
test('every puzzle at edit time and exactly 180 physics steps',async({page,browserName})=>{
  const phone=browserName==='webkit'
  const dir=phone?screens+'phone/':screens
  if(phone)await page.setViewportSize({width:844,height:390})
  test.setTimeout(150000)
  for(const level of [...levels,...dailies]){
    await page.evaluate(id=>window.qa.load(id,'cheap'),level.id)
    await expect(page.locator('#stage>canvas')).toBeInViewport({ratio:.99})
    await page.screenshot({path:dir+level.id+'-start.png'})
    await page.evaluate(()=>window.qa.at(180))
    await page.screenshot({path:dir+level.id+'-3s.png'})
  }
})
test('measure delivered frame rate with the fan cart running',async({page})=>{
  await page.setViewportSize({width:844,height:390})
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.evaluate(()=>window.qa.load('gali5','obvious'))
  await page.getByRole('button',{name:'Chalo!'}).click()
  const profile=await page.evaluate(async()=>{
    const gl=document.createElement('canvas').getContext('webgl2')!
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL'
    const raf=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))
    const t=await raf()
    let end=t, frames=0
    while(end-t<2500){end=await raf();frames++}
    return {gpu,fps:Math.round(frames*10000/(end-t))/10,frames}
  })
  console.log(profile)
})
