import { afterAll, beforeAll, expect, test, vi } from 'vitest'

// Round eleven review fix: the near-miss note labels are baked once per text, and the cache is
// capped so a long session can't keep every texture it ever drew.
const destroyed: string[] = []
vi.mock('../../src/fx/paper', () => ({
  bake: () => {
    const texture = { label: '', destroy: vi.fn(() => destroyed.push(texture.label)) }
    return texture
  },
}))
vi.mock('../../src/art', () => ({ partArt: () => ({}) }))

// Loading Pixi can take longer than a test's 5 s on a cold start, so it happens here.
let miss: typeof import('../../src/fx/miss')
beforeAll(async () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ font: '', measureText: (t: string) => ({ width: t.length * 8 }) }) }) })
  miss = await import('../../src/fx/miss')
}, 60000)
afterAll(() => vi.unstubAllGlobals())

test('at most NOTE_CACHE labels stay baked; the oldest is destroyed, the newest kept', () => {
  const { slate, NOTE_CACHE, notesBaked } = miss
  expect(NOTE_CACHE).toBe(32)
  const made = (n: number) => { const s = slate(`${n} cm short`); (s.texture as unknown as { label: string }).label = `${n} cm short`; return s }
  const first = made(0)
  expect(slate('0 cm short')).toBe(first)
  for (let n = 1; n < NOTE_CACHE; n++) made(n)
  expect(notesBaked()).toBe(NOTE_CACHE)
  expect(destroyed).toEqual([])
  // Using the first label again makes it the newest, so 1 is the oldest now.
  expect(slate('0 cm short')).toBe(first)
  made(NOTE_CACHE)
  expect(notesBaked()).toBe(NOTE_CACHE)
  expect(destroyed).toEqual(['1 cm short'])
  expect(slate('0 cm short')).toBe(first)
  for (let n = NOTE_CACHE + 1; n < NOTE_CACHE + 40; n++) made(n)
  expect(notesBaked()).toBe(NOTE_CACHE)
  expect(destroyed.length).toBe(40)
  expect(new Set(destroyed).size).toBe(destroyed.length)
})
