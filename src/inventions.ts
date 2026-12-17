import { anchor } from './parts'
import type { Anchor, Build, JointKind, Kind } from './types'

// Use the editor's five snap points so every joint starts where a player could put it.
function workshop() {
  const build: Build = { parts: [], joints: [] }
  function put(id: string, kind: Kind, x: number, y: number, rot = 0, flip = false) {
    const part = { id, kind, x, y, rot, flip }
    build.parts.push(part)
    return part
  }
  function link(a: string, ai: Anchor, b: string, bi: Anchor, kind: JointKind = 'nail') {
    build.joints.push({ a, ai, b, bi, kind })
  }
  function fit(a: string, ai: Anchor, b: string, bi: Anchor, kind: Kind, rot = 0, joint: JointKind = 'nail') {
    const p = anchor(build.parts.find(part => part.id === a)!, ai)
    const part = put(b, kind, 0, 0, rot)
    const q = anchor(part, bi)
    part.x = p.x - q.x
    part.y = p.y - q.y
    link(a, ai, b, bi, joint)
  }
  return { build, put, fit, link }
}

function skyCatch() {
  const { build, put, fit, link } = workshop()
  put('base', 'almirah', 677, 476)
  fit('base', 3, 'pivot', 4, 'bamboo', 0, 'hinge')
  fit('pivot', 1, 'cup', 2, 'bamboo')
  fit('pivot', 2, 'tip', 1, 'roller')
  put('stop', 'almirah', 416, 476)
  put('ball', 'ladoo', 399, 364)
  put('tyre', 'tyre', 1086, 214)
  put('balloon', 'balloon', 736, 40)
  put('basket', 'bucket', 736, 300)
  link('basket', 1, 'balloon', 4, 'rope')
  link('basket', 2, 'balloon', 4, 'rope')
  return build
}

export const inventions: { id: string; name: string; line: string; build: Build }[] = [
  { id: 'sky-catch', name: 'Ladoo League', line: 'One tyre bowls. A belan bats. Can the balloon catch it?', build: skyCatch() }
]
