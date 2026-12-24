import { expect, test } from '../console'

test('home and repeated board loads reuse the camera and play canvas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    const contexts = new Set<WebGLRenderingContext>()
    Object.assign(window, { glCount: () => contexts.size })
    const proto = HTMLCanvasElement.prototype
    proto.getContext = new Proxy(proto.getContext, {
      apply(target, canvas, args) {
        const result = Reflect.apply(target, canvas, args)
        if (result && /webgl/.test(args[0])) contexts.add(result)
        return result
      },
    })
  })
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
  const count = () => page.evaluate(() => (window as unknown as {glCount():number}).glCount())
  expect(await count()).toBe(1)
  await page.evaluate(() => window.qa.load('gali1','cheap'))
  const canvas = await page.locator('#stage>canvas').elementHandle()
  const initial = await count()
  for (const id of ['chhat1', 'rasoi1', 'gali1']) {
    await page.evaluate(id => window.qa.load(id), id)
    await expect(page.locator('#stage>canvas')).toHaveCount(1)
    expect(await canvas!.evaluate(el => el === document.querySelector('#stage>canvas'))).toBe(true)
    expect(await count()).toBe(initial)
  }
})
