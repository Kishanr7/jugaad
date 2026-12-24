import { expect, test } from '../console'

for(const [width,height] of [[740,360],[1536,730]]){
  test('a path key explains the dots and the short or hidden previews at '+width, async({page})=>{
    await page.setViewportSize({width,height})
    await page.goto(process.env.JUGAAD_PREVIEW!+'?path=1')
    await page.getByRole('button',{name:'Play',exact:true}).waitFor()
    const cue=page.locator('#path-cue')
    for(const id of ['gali1','gali4','gali7','chhat1','chhat2','chhat3','chhat5','chhat6','rasoi1']){
      await page.evaluate(id=>window.qa.load(id),id)
      await expect(cue,id).toBeVisible()
      await expect(cue,id).toContainText(id==='gali1'?/Dots show.*1 s/:/Short path|Path hidden|barely moves/)
      expect(await cue.evaluate(el=>{
        const a=el.getBoundingClientRect()
        const board=document.getElementById('stage')!.getBoundingClientRect()
        return a.left>=board.left&&a.right<=board.right&&a.top>=board.top&&a.bottom<=board.bottom&&
          [...document.querySelectorAll('#goal-card,#tip,#handle')].every(v=>{
            const b=v.getBoundingClientRect()
            return !b.width||a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom
          })
      }),id).toBe(true)
    }
    await page.getByRole('button',{name:'Options'}).click()
    await expect(page.getByRole('dialog')).toContainText('one second of cargo travel')
    await page.getByRole('button',{name:'Hide path preview'}).click()
    await expect(cue).toHaveCount(0)
  })
}
