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

// Only offer edits the player can make at the current dot positions. Keep the
// original parts and all other joints, including the axle on the cart deck.
export function jointAdvice(level: Level, build: Build): Advice | undefined {
  const { parts, joints } = build
  if (canFreeLadoo(level.id)) {
    const cargo = level.goal!.target
    const joint = joints.find(j => j.kind === 'nail' && (j.a === cargo || j.b === cargo)
      && parts.some(p => p.kind === 'bamboo' && p.id === (j.a === cargo ? j.b : j.a)))
    if (!joint) return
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
