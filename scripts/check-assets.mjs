// Usage: node scripts/check-assets.mjs <https base URL>
// Checks that a deployment serves every built file as itself, never the HTML page,
// and that a missing file is a real 404. Run it after every deploy, on the deployment
// URL and on the custom domain, because a cached wrong answer can sit on one and not the other.
import { readdirSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const types = { '.js': 'javascript', '.css': 'text/css', '.wasm': 'application/wasm' }
export function expectedType(file) {
  const ext = file.slice(file.lastIndexOf('.'))
  return types[ext]
}
export function problem(file, status, type) {
  if (status !== 200) return `${file}: status ${status}`
  if (/text\/html/.test(type ?? '')) return `${file}: served as HTML (${type})`
  const want = expectedType(file)
  if (want && !(type ?? '').includes(want)) return `${file}: content-type ${type}, expected ${want}`
  return ''
}
export async function check(base, dist = 'dist') {
  const root = base.replace(/\/+$/, '')
  const problems = []
  const bust = `?check=${Date.now()}`
  const page = await fetch(root + '/' + bust, { redirect: 'follow' })
  const html = await page.text()
  const entry = readFileSync(`${dist}/index.html`, 'utf8').match(/assets\/index-[\w-]+\.js/)?.[0]
  if (!entry || !html.includes(entry)) problems.push(`index.html at ${root} does not load ${entry}: wrong or stale deployment`)
  for (const file of readdirSync(`${dist}/assets`)) {
    // No cache-busting here on purpose: the plain URL is what players fetch, and what a cache may hold.
    const res = await fetch(`${root}/assets/${file}`)
    const p = problem(file, res.status, res.headers.get('content-type'))
    if (p) problems.push(`${p} [cf-cache-status ${res.headers.get('cf-cache-status') ?? '-'}, age ${res.headers.get('age') ?? '-'}, cache-control ${res.headers.get('cache-control') ?? '-'}]`)
    await res.arrayBuffer()
  }
  const missing = await fetch(`${root}/assets/__missing__${Date.now()}.js`)
  if (missing.status !== 404) problems.push(`a missing asset returned ${missing.status} (${missing.headers.get('content-type')}), expected 404`)
  return problems
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const base = process.argv[2]
  if (!base) { console.error('Usage: node scripts/check-assets.mjs <base URL>'); process.exit(2) }
  const problems = await check(base)
  for (const p of problems) console.error('✗ ' + p)
  console.log(problems.length ? `${problems.length} problem(s) at ${base}` : `All assets served correctly at ${base}`)
  process.exit(problems.length ? 1 : 0)
}
