import { anchor, cost, JOINTS } from './parts'
import type { Build, Joint, Level } from './types'

type Advice = {
  joint: Joint
  message: string
  preview?: string
} & (
  | { action: string, change: Build, confirmation: string }
  | { action?: never, change?: never }
)

export const canFreeLadoo = (id: string) => id === 'rasoi3' || id === 'rasoi7'

// Round fourteen: both boards turn on a bamboo seesaw. Dropped a few pixels off, its edge dot meets the
// brick instead of its middle, and Auto's nail locks it. Or its middle meets the brick's edge, and the
// hinge tips too high or too low to win Rasoi 3. Seat its middle on the brick's with a hinge.
function offPivot(level: Level, build: Build): Advice | undefined {
  const { parts, joints } = build, post = level.fixtures.find(f => f.id === 'post1')!
  for (const joint of joints) {
    if (joint.a !== post.id && joint.b !== post.id) continue
    const first = joint.b === post.id
    const pole = parts.find(p => p.kind === 'bamboo' && p.id === (first ? joint.a : joint.b))
    if (!pole) continue
    const [dot, spot] = first ? [joint.ai, joint.bi] : [joint.bi, joint.ai]
    const nailed = joint.kind === 'nail' && dot >= 3
    if (!nailed && (joint.kind !== 'hinge' || dot !== 0 || spot === 0)) continue
    const message = nailed ? 'The bamboo is nailed to the brick, so it can’t tip.' : 'The bamboo is hinged to the brick’s edge, not its centre.'
    const preview = nailed ? 'Auto-nail on drop · The bamboo can’t tip' : 'Auto-hinge on drop · Off the brick’s centre'
    const extra = nailed ? JOINTS.hinge - JOINTS.nail : 0
    if (cost(build) + extra > level.budget) return { joint, preview, message: message + ` Save ₹${extra} for a hinge.` }
    // Whatever is fixed to the pole moves with it.
    const held = new Set([pole.id])
    let stuck = false
    for (const id of held) for (const j of joints) {
      if (j === joint || j.kind !== 'nail' && j.kind !== 'hinge' || j.a !== id && j.b !== id) continue
      const other = j.a === id ? j.b : j.a
      if (parts.some(p => p.id === other)) held.add(other)
      else stuck = true
    }
    // Moving it would pull that other joint apart.
    if (stuck) return { joint, preview, message: message + ' Another joint holds it too. Untie that one first.' }
    const dx = post.x - pole.x, dy = post.y - pole.y
    const pivot: Joint = { a: pole.id, ai: 0, b: post.id, bi: 0, kind: 'hinge' }
    return {
      joint, preview, message, action: nailed ? `Hinge at centre +₹${extra}` : 'Centre the hinge',
      confirmation: 'Bamboo hinged to the brick',
      change: {
        parts: parts.map(p => held.has(p.id) ? { ...p, x: p.x + dx, y: p.y + dy } : p),
        joints: joints.map(j => j === joint ? pivot : j)
      }
    }
  }
}

// Only offer edits the player can make at the current dot positions. Keep the
// original parts and all other joints, including the axle on the cart deck.
export function jointAdvice(level: Level, build: Build): Advice | undefined {
  const { parts, joints } = build
  if (canFreeLadoo(level.id)) {
    const cargo = level.goal!.target
    const joint = joints.find(j => j.kind === 'nail' && (j.a === cargo || j.b === cargo)
      && parts.some(p => p.kind === 'bamboo' && p.id === (j.a === cargo ? j.b : j.a)))
    if (!joint) return offPivot(level, build)
    // Dropped a little high, the second pole meets only the ladoo. Freeing it would leave a loose pole
    // that looks joined, so slide its end onto the first pole instead.
    const pole = parts.find(p => p.id === (joint.a === cargo ? joint.b : joint.a))!
    if (!joints.some(j => j !== joint && (j.a === pole.id || j.b === pole.id)))
      for (const other of parts) if (other !== pole && other.kind === 'bamboo') for (const [ai, bi] of [[1, 2], [2, 1]] as const) {
        const from = anchor(pole, ai), to = anchor(other, bi), dx = to.x - from.x, dy = to.y - from.y
        if (Math.hypot(dx, dy) < 18) return {
          joint, message: 'The bamboo is nailed to the ladoo, not to the other bamboo.',
          preview: 'Auto-nail on drop · Ladoo to bamboo',
          action: 'Join the bamboos',
          confirmation: 'Bamboos joined, ladoo free',
          change: {
            parts: parts.map(p => p === pole ? { ...p, x: p.x + dx, y: p.y + dy } : p),
            joints: joints.map(j => j === joint ? { a: pole.id, ai, b: other.id, bi, kind: 'nail' } : j)
          }
        }
      }
    // Round thirteen's Rasoi 3 tyre build (now rasoi3-v6) used this nail. Let the player choose.
    return {
      joint, message: 'The ladoo is nailed to the bamboo. They move together.',
      preview: 'Auto-nail on drop · Ladoo to bamboo',
      action: `Free ladoo −₹${JOINTS.nail}`,
      confirmation: 'Ladoo released',
      change: { parts, joints: joints.filter(j => j !== joint) }
    }
  }
  if (level.id !== 'gali8') return
  const engine = parts.find(p => p.kind === 'engine')
  if (!engine) return
  for (const joint of joints) {
    if (joint.kind !== 'nail' && joint.kind !== 'hinge') continue
    const first = joint.a === engine.id
    if (!first && joint.b !== engine.id) continue
    const wheel = parts.find(p => p.kind === 'wheel' && p.id === (first ? joint.b : joint.a))
    if (!wheel) continue
    const hub = (first ? joint.bi : joint.ai) === 0
    if (hub && joint.kind === 'hinge') continue
    const message = joint.kind === 'hinge' ? 'The engine hinge is on the rim. It needs the wheel centre.'
      : hub ? 'The engine nail locks the wheel centre. Use a hinge.'
      : 'The engine is nailed to the rim. The wheel can’t spin.'
    // Engine width equals wheel diameter, so the rim and hub can line up at once.
    const end = ([1, 2] as const).find(i => {
      const p = anchor(engine, i)
      return Math.hypot(p.x - wheel.x, p.y - wheel.y) < 1
    })
    if (!end) return { joint, message: message + ' Line up an engine end with the wheel centre.' }
    const extra = JOINTS.hinge - JOINTS[joint.kind]
    if (cost(build) + extra > level.budget) return { joint, message: message + ` Save ₹${extra} for a hinge.` }
    const drive: Joint = { a: engine.id, ai: end, b: wheel.id, bi: 0, kind: 'hinge' }
    return {
      joint, message, action: 'Hinge at centre' + (extra ? ` +₹${extra}` : ''),
      confirmation: 'Engine hinged to the wheel centre',
      change: { parts, joints: joints.map(j => j === joint ? drive : j) }
    }
  }
}
