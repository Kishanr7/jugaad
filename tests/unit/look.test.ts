import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const files = (dir: string): string[] => readdirSync(dir).flatMap(f => {
  const p = join(dir, f)
  return statSync(p).isDirectory() ? files(p) : /\.(ts|css)$/.test(p) ? [p] : []
})
const source = files('src').map(p => [p, readFileSync(p, 'utf8')] as const)
const hits = (re: RegExp) => source.flatMap(([p, s]) => (s.match(re) ?? []).map(m => `${p}: ${m}`))

test('no film grain on screens and controls', () => {
  expect(hits(/var\(--grain\)/g)).toEqual([])
})
test('no blur anywhere: no depth of field, no soft-focus scenery', () => {
  expect(hits(/BlurFilter|filter\s*=\s*[`'"][^`'"]*blur\(|filter\s*:\s*blur\(|backdrop-filter/g)).toEqual([])
})
test('the 3D renderer adds no film grain and no built-in softening', () => {
  expect(hits(/grainSheet|max\(\s*\.54\s*,\s*blur\s*\)/g)).toEqual([])
})
test('every 3D shot is in focus: no depth-of-field aperture other than 0', () => {
  expect(hits(/aperture\s*[:=]\s*(?!0(?:[,}\s)]|$))[^,}\s)]+/g)).toEqual([])
})
