import { anchor } from './parts'
import type { Anchor, Build, Frame, JointKind, Kind } from './types'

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
  // With the blade as ballast, the balloon lifts an empty bucket but not a full one.
  put('balloon', 'balloon', 676, 40)
  put('basket', 'bucket', 676, 160)
  fit('basket', 4, 'foot', 3, 'blade')
  link('basket', 1, 'balloon', 4, 'rope')
  link('basket', 2, 'balloon', 4, 'rope')
  return build
}

function kanchaExpress() {
  const { build, put, fit, link } = workshop()
  // The counterweight keeps the hinged lid on the bench when the fans lift it.
  put('wardrobe', 'almirah', 258, 333)
  fit('wardrobe', 1, 'brace', 2, 'almirah')
  fit('wardrobe', 3, 'tower', 4, 'almirah')
  fit('tower', 2, 'roof', 1, 'bamboo', 0, 'hinge')
  fit('roof', 2, 'wall', 1, 'bamboo', 6)
  fit('tower', 3, 'blower', 4, 'fan')

  // The train's roof doubles as the hopper floor. Its last carriage blows upwards.
  put('motor', 'engine', 662, 514)
  fit('motor', 1, 'rear', 0, 'tyre', 0, 'hinge')
  fit('motor', 2, 'front', 0, 'tyre', 0, 'hinge')
  fit('motor', 3, 'mast', 2, 'brick', 6)
  fit('mast', 1, 'pull', 2, 'roller')
  fit('pull', 1, 'hatch', 2, 'bamboo')
  put('driver', 'engine', 332, 514)
  fit('driver', 3, 'support', 2, 'brick', 6)
  link('support', 1, 'hatch', 1)
  fit('driver', 1, 'aft', 0, 'tyre', 0, 'hinge')
  fit('driver', 2, 'fore', 0, 'tyre', 0, 'hinge')
  put('trailer', 'plank', 126, 514)
  fit('trailer', 1, 'tail', 0, 'tyre', 0, 'hinge')
  fit('trailer', 2, 'head', 0, 'tyre', 0, 'hinge')
  fit('trailer', 0, 'fan', 1, 'fan', 18)
  link('head', 0, 'aft', 0, 'rope')

  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 6; x++) put('m' + y + x, 'marble', 332 + x * 32 + 6 * (y % 2), 392 - y * 31)
  }
  for (let x = 0; x < 4; x++) put('l' + x, 'ladoo', 332 + x * 53, 258)
  return build
}

export const inventions: { id: string; name: string; line: string; build: Build }[] = [
  { id: 'sky-catch', name: 'Ladoo League', line: 'One tyre bowls. A belan bats. Can the balloon catch it?', build: skyCatch() },
  { id: 'kancha-express', name: 'Kancha Express', line: 'The train pulls out. The last coach blows the roof off.', build: kanchaExpress() }
]

// Look for the trick itself, even if a player has changed its timing.
export function trickWorked(id: string, { poses }: Frame): boolean {
  if (id === 'sky-catch') {
    const { ball, basket } = poses
    return !!ball && !!basket && Math.hypot(ball.x - basket.x, ball.y - basket.y) < 15
  }
  if (id === 'kancha-express') {
    let airborne = 0
    for (const key in poses) {
      const p = poses[key]
      if (/^[lm]\d/.test(key) && p.x > 730 && p.y < 180 && ++airborne >= 8) return true
    }
  }
  return false
}
