import { expect, test } from '../console'

test('ring a painted or physical bell once on success, but never a light switch', async ({ page }) => {
  // Observe the bell's three upper partials. The ordinary win tune shares its base note.
  await page.goto(process.env.JUGAAD_PREVIEW!)
  await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
  const tones = await page.evaluateHandle(() => {
    const heard: number[] = []
    const note = (hz: number) => { if ([1577, 2391, 3360].includes(hz)) heard.push(hz) }
    // Playwright's Windows WebKit has no Web Audio. Record the same oscillator calls there.
    if (typeof AudioParam === 'undefined') {
      const param = { setValueAtTime: note, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }
      const node = () => ({ gain: param, frequency: param, start() {}, stop() {}, connect(dest: AudioNode) { return dest } })
      Object.assign(window, { AudioContext: class {
        currentTime = 0
        sampleRate = 44100
        createBuffer() { return { getChannelData: () => new Float32Array(1) } }
        createOscillator = node
        createGain = node
        createBufferSource = node
        createBiquadFilter = node
      } })
      return heard
    }
    const set = AudioParam.prototype.setValueAtTime
    AudioParam.prototype.setValueAtTime = function (value, start) {
      note(value)
      return set.call(this, value, start)
    }
    return heard
  })
  for (const id of ['rasoi2', 'rasoi6', 'rasoi3']) {
    await page.evaluate(id => window.qa.load(id, 'cheap'), id)
    await page.getByRole('button', { name: 'Chalo!' }).click()
    await expect(page.locator('.stamp.won')).toBeVisible({ timeout: 18000 })
    expect(await tones.evaluate(notes => notes.splice(0)), id).toEqual(id === 'rasoi3' ? [] : [1577, 2391, 3360])
  }
})
