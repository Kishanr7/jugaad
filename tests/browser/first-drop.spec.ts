import { expect, test } from '../console'

test('the first drop after Try to beat it teaches even when its ID matches a saved part',async({page})=>{
  const url=process.env.JUGAAD_PREVIEW!
  await page.goto(url)
  await page.evaluate(()=>window.qa.load('chhat1'))
  const link=await page.evaluate(()=>window.qa.link())
  const drop=async(kind:string)=>{
    const board=(await page.locator('#stage>canvas').boundingBox())!
    await page.locator('#tray [data-kind='+kind+']').dragTo(page.locator('#stage>canvas'),{
      targetPosition:{x:board.width/2,y:board.height*.45}
    })
  }
  await drop('bamboo')
  const old=await page.evaluate(()=>window.qa.current().parts[0])
  expect(old.kind).toBe('bamboo')
  await page.goto(url+link)
  await page.getByRole('button',{name:'Try to beat it'}).click()
  await drop('balloon')
  await expect(page.locator('#demo-verb')).toHaveText('floats up')
  expect(await page.evaluate(()=>window.qa.current().parts[0])).toMatchObject({id:old.id,kind:'balloon'})
  await page.mouse.click(1,1)
  await expect(page.locator('#demo-verb')).toHaveCount(0)
})
