import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
// @ts-expect-error plain ESM script without types
import { expectedType, problem } from '../../scripts/check-assets.mjs'

test('built files are revalidated, so a wrong answer cached mid-deploy cannot stick for a year', () => {
  const headers = readFileSync('public/_headers', 'utf8')
  expect(headers).not.toMatch(/immutable/)
  expect(headers).toMatch(/\/assets\/\*\n  Cache-Control: public, max-age=0, must-revalidate/)
})
test('a missing file gets a real 404 page instead of the game page', () => {
  expect(existsSync('public/404.html')).toBe(true)
  expect(readFileSync('public/404.html', 'utf8')).not.toMatch(/style=|<script/)
})
test('a failed game load can be retried', () => {
  expect(readFileSync('src/main.ts', 'utf8')).toMatch(/import\('\.\/stage'\)\.then\(\(\{Stage\}\)=>new Stage\(\)\.init\(\)\)\.catch\(e=>\{loading=undefined;throw e\}\)/)
})
test('the asset check spots HTML served for a script', () => {
  expect(expectedType('stage-CXs5lG7t.js')).toBe('javascript')
  expect(problem('stage-CXs5lG7t.js', 200, 'text/html; charset=utf-8')).toMatch(/served as HTML/)
  expect(problem('stage-CXs5lG7t.js', 200, 'application/javascript')).toBe('')
  expect(problem('rapier.wasm', 200, 'application/wasm')).toBe('')
  expect(problem('index.css', 404, 'text/html')).toMatch(/status 404/)
})
