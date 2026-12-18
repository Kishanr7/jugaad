import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { crc32, deflateSync } from 'node:zlib'
import { createServer } from 'vite'

// Use a poster-specific palette. Full RGB paper grain costs over a MB.
function indexedPNG(rgba, width, height) {
  const bins = new Map()
  const key = i => (rgba[i] >> 2) << 12 | (rgba[i + 1] >> 2) << 6 | (rgba[i + 2] >> 2)
  for (let i = 0; i < rgba.length; i += 4) {
    const k = key(i)
    if (!bins.has(k)) bins.set(k, { rgb: [0, 0, 0], count: 0 })
    const bin = bins.get(k)
    for (let j = 0; j < 3; j++) bin.rgb[j] += rgba[i + j]
    bin.count++
  }
  for (const bin of bins.values()) bin.rgb = bin.rgb.map(sum => sum / bin.count)

  // Median cut. Subdivide the most varied group along its longest axis.
  function group(colors) {
    const count = colors.reduce((n, color) => n + color.count, 0)
    const ranges = [0, 1, 2].map(j => {
      const channel = colors.map(c => c.rgb[j])
      return Math.max(...channel) - Math.min(...channel)
    })
    const span = Math.max(...ranges)
    return { colors, count, score: span * Math.sqrt(count), axis: ranges.indexOf(span) }
  }
  const groups = [group([...bins.values()])]
  while (groups.length < 256) {
    groups.sort((a, b) => a.score - b.score)
    const { colors, count, axis } = groups.pop()
    colors.sort((a, b) => a.rgb[axis] - b.rgb[axis])
    let n = 0, cut = 0
    while (cut < colors.length - 1 && n < count / 2) n += colors[cut++].count
    groups.push(group(colors.slice(0, cut)), group(colors.slice(cut)))
  }
  const palette = groups.flatMap(({ colors, count }) =>
    [0, 1, 2].map(j => Math.round(colors.reduce((sum, c) => sum + c.rgb[j] * c.count, 0) / count)))
  for (const color of bins.values()) {
    let best = Infinity
    const [r, g, b] = color.rgb
    for (let i = 0; i < palette.length; i += 3) {
      const d = (r - palette[i]) ** 2 + (g - palette[i + 1]) ** 2 + (b - palette[i + 2]) ** 2
      if (d < best) { best = d; color.index = i / 3 }
    }
  }
  const pixels = Buffer.alloc(height * (width + 1))
  let offset = 0
  for (let y = 0; y < height; y++) {
    offset++ // PNG filter 0
    for (let x = 0; x < width; x++) pixels[offset++] = bins.get(key(4 * (width * y + x))).index
  }
  const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b }
  function chunk(name, payload = Buffer.alloc(0)) {
    const body = Buffer.concat([Buffer.from(name), payload])
    return Buffer.concat([u32(payload.length), body, u32(crc32(body))])
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(width), u32(height), Buffer.from([8, 3, 0, 0, 0])])),
    chunk('PLTE', Buffer.from(palette)),
    chunk('IDAT', deflateSync(pixels, { level: 9 })), chunk('IEND'),
  ])
}

// Render in a real canvas so the game and the poster share every cut-out.
const server = await createServer({
  configFile: false, appType: 'custom', mode: 'production',
  server: { host: '127.0.0.1', hmr: false, port: 0 },
})
await server.listen()
let browser
try {
  browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })
  await page.route('**/poster', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8>' }))
  await page.goto(server.resolvedUrls.local[0] + 'poster')
  const rgba = await page.evaluate(async () => {
    const { background, partArt } = await import('/src/art/index.ts')
    const { Paper, ink, cream, teal } = await import('/src/art/paper.ts')
    const { PARTS } = await import('/src/parts.ts')
    const { site } = await import('/src/progress.ts')
    const { logo } = await import('/src/sign.ts')
    const cv = document.createElement('canvas')
    cv.width = 1200
    cv.height = 630
    const c = cv.getContext('2d')
    const p = new Paper(c)
    c.lineCap = c.lineJoin = 'round'
    c.textAlign = 'center'
    for (const layer of ['far', 'near']) c.drawImage(background('Gali', layer), 0, 0, 1200, 630)
    c.drawImage(logo(), 213, 0, 774, 209)
    p.at(600, 217, () => {
      p.shadow(() => p.path('M-248 -25 H247 L234 0 L250 25 L-249 24 L-235 0 Z', teal, ink, 3), 4)
      c.font = 'bold 29px Georgia, serif'
      c.fillStyle = cream
      c.fillText('Big fixes. Small change.', 0, 10)
    }, -.024)

    const part = (name, x, y, scale, angle = 0) => {
      const { w, h } = PARTS[name]
      p.at(x, y, () => c.drawImage(partArt(name), -w / 2 - 10, -h / 2 - 10, w + 20, h + 20), angle, scale)
    }
    p.oval(589, 572, 248, 13, '#4d231654')
    p.line('M802 451 Q849 390 873 334', ink, 4)
    p.line('M802 451 Q849 390 873 334', cream, 1.6)
    part('balloon', 898, 278, 1.7, .34)
    for (const x of [445, 720]) {
      p.line('M' + x + ' 500 v-48', ink, 25)
      p.line('M' + x + ' 500 v-48', '#d2ab6d', 18)
    }
    part('plank', 580, 449, 2.48)
    for (const x of [445, 720]) part('wheel', x, 504, 1.56)
    part('fan', 424, 352, 1.53)
    part('goat', 584, 345, 1.87)
    part('tiffin', 742, 353, 1.91, .08)
    for (const path of ['M330 445 h-72 m-19 0 h-13', 'M337 465 h-38', 'M325 487 h-52']) {
      p.line(path, cream, 10)
      p.line(path, ink, 4)
    }
    p.at(600, 596, () => {
      p.path('M-202 -20 H203 L194 0 L203 20 H-203 L-194 0 Z', ink)
      c.fillStyle = cream
      c.font = 'bold 23px Arial, sans-serif'
      c.fillText(site, 0, 8, 360)
    })
    const bytes = c.getImageData(0, 0, cv.width, cv.height).data
    let raw = ''
    for (let i = 0; i < bytes.length; i += 16384) raw += String.fromCharCode(...bytes.subarray(i, i + 16384))
    return btoa(raw)
  })
  await mkdir('public', { recursive: true })
  const data = indexedPNG(Buffer.from(rgba, 'base64'), 1200, 630)
  await writeFile('public/og.png', data)
  console.log('public/og.png · 1200 × 630 · ' + data.length + ' bytes')
} finally {
  await browser?.close()
  await server.close()
}
