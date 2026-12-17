import { anchor, PARTS } from './parts'
import type { Anchor, Build, Frame, JointKind, Kind, Pose } from './types'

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

  // This loose tray rocks on the sloping shelf, then slides onto the train.
  put('basket', 'bamboo', 1008, 289, 22)
  fit('basket', 1, 'lip', 2, 'roller', 4)
  fit('basket', 2, 'rail', 2, 'bamboo', 6)

  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 6; x++) put('m' + y + x, 'marble', 332 + x * 32 + 6 * (y % 2), 392 - y * 31)
  }
  for (let x = 0; x < 4; x++) put('l' + x, 'ladoo', 332 + x * 53, 258)
  return build
}

function dabbaAirways() {
  const { build, put, fit, link } = workshop()
  // Four balloons balance both beams, both cookers and a swinging tiffin.
  put('leftWing', 'bamboo', 602, 103)
  fit('leftWing', 2, 'rightWing', 1, 'bamboo')
  fit('leftWing', 1, 'air1', 4, 'balloon')
  fit('leftWing', 3, 'air2', 4, 'balloon')
  fit('rightWing', 3, 'air3', 4, 'balloon')
  fit('rightWing', 2, 'air4', 4, 'balloon')
  fit('leftWing', 4, 'boiler', 2, 'cooker', 18)
  fit('rightWing', 4, 'pot', 2, 'cooker', 18)
  put('lunch', 'tiffin', 710, 245)
  link('leftWing', 2, 'lunch', 3, 'rope')

  put('table', 'almirah', 415, 476)
  put('desk', 'almirah', 589, 476)
  fit('table', 3, 'left', 4, 'plank')
  fit('left', 2, 'right', 1, 'plank')
  for (let i = 0; i < 7; i++) put('pin' + i, 'roller', 658 - i * 53, 323, 6)
  for (let i = 7; i < 10; i++) put('pin' + i, 'roller', 124 + (9 - i) * 82, 350, 6)
  put('sweet', 'ladoo', 116, 271)
  put('bowl', 'bucket', 67, 369)
  return build
}

export const inventions: { id: string; name: string; line: string; build: Build }[] = [
  { id: 'sky-catch', name: 'Ladoo League', line: 'One tyre bowls. A belan bats. Can the balloon catch it?', build: skyCatch() },
  { id: 'kancha-express', name: 'Kancha Express', line: 'Can the last coach blow all four ladoos into the tray?', build: kanchaExpress() },
  { id: 'dabba-air', name: 'Dabba Airways', line: 'Two cookers, ten belans and one flying lunch.', build: dabbaAirways() }
]

// Signed distance from a moving beam, positive on its top side.
function above(beam: Pose, p: Pose) {
  return (p.x - beam.x) * Math.sin(beam.angle) - (p.y - beam.y) * Math.cos(beam.angle)
}

export function trayLoad(poses:Frame['poses']){
  const { basket, lip, rail, hatch, l0, l1, l2, l3 } = poses
  if (!basket || !lip || !rail || !hatch) return {aboard:false,sweets:0,marbles:0}
  const clearance = above(hatch, basket)
  const aboard = Math.abs(basket.x - hatch.x) <= PARTS.bamboo.w / 2 && clearance >= 0 && clearance <= 62
  const inside = (p: Pose) => {
    if (!p) return false
    const height = above(basket, p)
    const floor = PARTS.bamboo.h / 2
    return height > floor && height < floor + PARTS.roller.w
      && above(lip, p) > PARTS.roller.h / 2 && above(rail, p) < -floor
  }
  const sweets = [l0,l1,l2,l3].filter(inside).length
  let marbles = 0
  for(const key in poses) if(/^m\d/.test(key) && inside(poses[key])) marbles++
  return {aboard,sweets,marbles}
}

// Look for the trick itself, even if a player has changed its timing.
export function trickWorked(id: string, { poses }: Frame): boolean {
  if (id === 'sky-catch' || id === 'dabba-air') {
    const ball = id === 'sky-catch' ? poses.ball : poses.sweet
    const basket = id === 'sky-catch' ? poses.basket : poses.bowl
    // A resting ladoo can sit 14 px off-centre and 10 px below the bucket's centre.
    return !!ball && !!basket && Math.hypot(ball.x - basket.x, ball.y - basket.y) < 19
  }
  if (id === 'kancha-express') {
    const {aboard,sweets,marbles}=trayLoad(poses)
    return aboard && sweets===4 && marbles>=3
  }
  return false
}
