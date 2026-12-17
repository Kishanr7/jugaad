import type { Collider, ColliderDesc, RigidBody, World } from '@dimforge/rapier2d-deterministic-compat'
import { anchor, FLOOR, localAnchor, PARTS, SIN, WIDTH } from '../parts'
import type { Build, Fixture, Frame, Impact, Joint, Level, Point, Run } from '../types'

let R: typeof import('@dimforge/rapier2d-deterministic-compat').default
let loading: Promise<void> | undefined

export function initPhysics(): Promise<void> {
  return loading ??= import('@dimforge/rapier2d-deterministic-compat').then(async module => {
    await module.default.init()
    R = module.default
  })
}

const PX = 60 // stage px per metre
const DT = 1 / 60
const G = 9.8
const TURN = 6.283185307179586
const NOTCH = TURN / 24
const MAX_TILT = TURN * 35 / 360
const metres = ({ x, y }: Point) => ({ x: x / PX, y: y / PX })
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0
const byId = (a: { id: string }, b: { id: string }) => compare(a.id, b.id)
const byJoint = (a: Joint, b: Joint) => compare(a.a, b.a) || compare(a.b, b.b)
  || a.ai - b.ai || a.bi - b.bi || compare(a.kind, b.kind)

// Rapier returns radians in [-π, π]. Read a snapped direction for the
// thrusters without rounding or restricting the body's actual motion.
function facing(angle: number): Point {
  let step = 0
  while (angle > NOTCH / 2) { step++; angle -= NOTCH }
  while (angle < -NOTCH / 2) { step--; angle += NOTCH }
  if (step < 0) step += 24
  return { x: SIN[(step + 6) % 24], y: SIN[step] }
}

type Piece = {
  part: Fixture
  body: RigidBody
  shapes: Collider[]
  position: Point
  speed2: number
}

function shapes(kind: Fixture['kind']): ColliderDesc[] {
  const w = PARTS[kind].w / (2 * PX), h = PARTS[kind].h / (2 * PX)
  const box = R.ColliderDesc.cuboid
  switch (kind) {
    case 'tyre': case 'wheel': case 'marble': case 'ladoo':
      return [R.ColliderDesc.ball(w)]
    case 'balloon':
      return [R.ColliderDesc.capsule(h - w, w)]
    case 'bucket': {
      const t = 3 / PX // half thickness
      return [
        box(w, t).setTranslation(0, h - t),
        box(t, h - t).setTranslation(t - w, -t),
        box(t, h - t).setTranslation(w - t, -t),
      ]
    }
    case 'umbrella':
      return [box(w, h * .33).setTranslation(0, -.67 * h), box(.05, h * .67).setTranslation(0, h * .33)]
    case 'goat':
      // A cardboard bumper takes all the contacts. The puppet inside is
      // always upright, on the floor and set back from the edges by 6px.
      return [box(w + .1, h + .05).setTranslation(0, -.05)]
    default: return [box(w, h)]
  }
}

function addPiece(world: World, part: Fixture): Piece {
  const spec = PARTS[part.kind]
  const desc = part.fixed ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic().setCcdEnabled(true)
  if (part.kind === 'goat') desc.enabledTranslations(true, false).lockRotations().setGravityScale(0)
  if (part.kind === 'blade') desc.setAngularDamping(2)
  const position = metres(part)
  const body = world.createRigidBody(desc.setTranslation(position.x, position.y).setRotation(part.rot * NOTCH))
  const pieces = shapes(part.kind)
  const colliders = pieces.map(shape => {
    shape.setMass(spec.mass / pieces.length).setFriction(spec.friction).setRestitution(spec.bounce)
    if (part.kind === 'mattress') shape.setRestitutionCombineRule(R.CoefficientCombineRule.Max)
    if (!part.fixed && part.kind !== 'goat') shape.setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
    return world.createCollider(shape, body)
  })
  return { part, body, shapes: colliders, position, speed2: 0 }
}

function join(world: World, a: Piece, b: Piece, j: Joint) {
  const p = metres(localAnchor(a.part, j.ai)), q = metres(localAnchor(b.part, j.bi))
  const left = anchor(a.part, j.ai), right = anchor(b.part, j.bi)
  const dx = left.x - right.x, dy = left.y - right.y
  const distance = Math.sqrt(dx * dx + dy * dy)
  let data
  switch (j.kind) {
    case 'nail': data = R.JointData.fixed(p, -a.part.rot * NOTCH, q, -b.part.rot * NOTCH); break
    case 'hinge': data = R.JointData.revolute(p, q); break
    case 'rope': data = R.JointData.rope((distance < 72 ? 72 : distance) / PX, p, q); break
    case 'band': data = R.JointData.spring((distance * .7 < 32 ? 32 : distance * .7) / PX, 70, 6, p, q); break
  }
  const joint = world.createImpulseJoint(data, a.body, b.body, true)
  if (j.kind === 'nail' || j.kind === 'hinge') joint.setContactsEnabled(false)
  if (joint instanceof R.RevoluteImpulseJoint) {
    const [motor, rim] = a.part.kind === 'engine' ? [a, b] : [b, a]
    if (motor.part.kind === 'engine' && (rim.part.kind === 'wheel' || rim.part.kind === 'tyre')) {
      const speed = motor.part.flip ? -8 : 8
      joint.configureMotorVelocity(motor === a ? speed : -speed, 8)
    }
  }
}

function breeze(item: Piece, direction: Point, impulse: number) {
  item.body.applyImpulse({ x: direction.x * impulse, y: direction.y * impulse }, true)
  if (item.part.kind === 'blade') {
    item.body.applyTorqueImpulse(impulse * (item.part.flip ? -.55 : .55), true)
  }
}

function blow(fan: Piece, mobile: Piece[]) {
  const dir = facing(fan.body.rotation())
  const sign = fan.part.flip ? -1 : 1
  for (const item of mobile) {
    if (item === fan || item.part.kind === 'goat') continue
    const dx = (item.position.x - fan.position.x) * PX
    const dy = (item.position.y - fan.position.y) * PX
    const reach = sign * (dx * dir.x + dy * dir.y)
    const side = dy * dir.x - dx * dir.y
    const halfWidth = 46 + .35 * reach
    if (reach <= 0 || reach >= 520 || side < -halfWidth || side > halfWidth) continue
    const impulse = sign * 24 * (1 - reach / 520) * DT
    breeze(item, dir, impulse)
  }
}

function updateForces(pieces: Piece[], mobile: Piece[], stoves: Piece[], step: number, power: boolean, wind: boolean, impacts: Impact[]) {
  for (const item of pieces) {
    const { body, part, position } = item
    const { kind } = part
    const v = body.linvel()
    item.speed2 = v.x * v.x + v.y * v.y
    if (kind === 'fan' && power) blow(item, mobile)
    if (part.fixed) continue
    if (kind === 'goat') {
      if (step === 1 || step % 300 === 0) impacts.push({ sound: 'bleat', x: position.x * PX, y: position.y * PX })
      const target = (part.flip ? -82 : 82) / PX
      body.applyImpulse({ x: (target - v.x) * PARTS.goat.mass * .3, y: 0 }, true)
      continue
    }
    if (wind) breeze(item, { x: 1, y: 0 }, DT * 3)
    if (kind === 'cooker' && step >= 30 && (step - 30) % 180 < 10) {
      if ((step - 30) % 180 === 0) impacts.push({ sound: 'whistle', x: position.x * PX, y: position.y * PX })
      const dir = facing(body.rotation())
      body.applyImpulse({ x: dir.y * 170 * DT, y: -dir.x * 170 * DT }, true)
    }
    if (kind === 'balloon' || kind === 'umbrella') {
      const balloon = kind === 'balloon'
      // Quadratic drag, limited to avoid reversing a light part in one step.
      const drag = (balloon ? .8 : 2.4) * Math.sqrt(item.speed2) * DT
      const factor = drag > PARTS[kind].mass ? PARTS[kind].mass : drag
      const heated = balloon && stoves.some(stove => {
        const dx = (position.x - stove.position.x) * PX
        const dy = (stove.position.y - position.y) * PX
        return dy > 0 && dy <= 330 && dx >= -80 && dx <= 80
      })
      const lift = balloon ? G * ((heated ? 3.5 : 2) + PARTS.balloon.mass) * DT : 0
      body.applyImpulse({ x: -factor * v.x, y: -factor * v.y - lift }, true)
    }
  }
}

export function createRun(level: Level, build: Build, wind = false): Run {
  if (!R) throw new Error('Call initPhysics first.')
  // One fixed body holds all walls and platforms.
  if (level.fixtures.length + build.parts.length + 1 > 150) throw new Error('Too many parts.')
  const parts: Fixture[] = [...level.fixtures, ...build.parts].sort(byId).map(p =>
    p.kind === 'goat' ? { ...p, rot: 0, y: FLOOR - PARTS.goat.h / 2 } : p)
  const ids = new Set(parts.map(p => p.id))
  if (ids.size !== parts.length || (level.goal && !ids.has(level.goal.target))) throw new Error('Invalid part IDs.')
  const goats = new Set(parts.filter(p => p.kind === 'goat').map(p => p.id))
  for (const { a, b } of build.joints) {
    if (a === b || !ids.has(a) || !ids.has(b) || goats.has(a) || goats.has(b)) throw new Error('Invalid connection.')
  }
  const world = new R.World({ x: 0, y: G })
  world.timestep = DT
  world.numSolverIterations = 6
  const stage = world.createRigidBody(R.RigidBodyDesc.fixed())
  function platform(x: number, y: number, w: number, h: number, rot = 0) {
    world.createCollider(R.ColliderDesc.cuboid(w / (2 * PX), h / (2 * PX))
      .setTranslation(x / PX, y / PX).setRotation(rot * NOTCH).setFriction(.6), stage)
  }
  platform(WIDTH / 2, FLOOR + 50, WIDTH, 100)
  platform(WIDTH / 2, -50, WIDTH, 100)
  platform(-50, FLOOR / 2, 100, FLOOR)
  platform(WIDTH + 50, FLOOR / 2, 100, FLOOR)
  for (const p of [...level.platforms].sort(byId)) platform(p.x, p.y, p.w, p.h, p.rot)
  const pieces = parts.map(p => addPiece(world, p))
  const mobile = pieces.filter(p => !p.part.fixed)
  const stoves = pieces.filter(p => p.part.kind === 'stove')
  const byName = new Map(pieces.map(p => [p.part.id, p]))
  const byCollider = new Map<number, Piece>()
  for (const p of pieces) for (const c of p.shapes) byCollider.set(c.handle, p)
  for (const j of [...build.joints].sort(byJoint)) join(world, byName.get(j.a)!, byName.get(j.b)!, j)

  const goal = level.goal
  const target = goal && byName.get(goal.target)!
  const touchZone = goal && (goal.kind === 'bell' || goal.kind === 'switch')
    ? new R.Cuboid(goal.w / (2 * PX), goal.h / (2 * PX)) : null
  const queue = new R.EventQueue(true)
  let released = false
  let frame: Frame = { status: 'running', step: 0, poses: {}, held: 0, impacts: [] }
  function readPoses() {
    for (const piece of pieces) {
      const { x, y } = piece.position = piece.body.translation()
      frame.poses[piece.part.id] = { x: x * PX, y: y * PX, angle: piece.body.rotation() }
    }
  }
  function collision(h1: number, h2: number, started: boolean) {
    if (!started || frame.impacts.length >= 8) return
    const a = byCollider.get(h1), b = byCollider.get(h2)
    if (a?.part.kind === 'goat' || b?.part.kind === 'goat') return
    const piece = (a?.speed2 ?? 0) > (b?.speed2 ?? 0) ? a : b
    if (!piece || piece.speed2 < .9) return
    const { x, y } = frame.poses[piece.part.id]
    const bamboo = a?.part.kind === 'bamboo' || b?.part.kind === 'bamboo'
    frame.impacts.push({ x, y, sound: bamboo ? 'clack' : 'thud' })
  }
  function evaluate() {
    if (!goal || !target || frame.status !== 'running') return
    const { x, y, angle } = frame.poses[goal.target]
    if (goal.kind === 'carry' && (angle > MAX_TILT || angle < -MAX_TILT)) {
      frame.status = 'failure'
      frame.reason = 'Chai tipped past 35°. Try a steadier ride!'
      return
    }
    const inside = touchZone
      ? target.shapes.some(shape => shape.intersectsShape(touchZone, metres(goal), 0))
      : x >= goal.x - goal.w / 2 && x <= goal.x + goal.w / 2
        && y >= goal.y - goal.h / 2 && y <= goal.y + goal.h / 2
    frame.held = inside ? frame.held + 1 : 0
    if (frame.held >= (goal.holdSteps ?? 1)) {
      frame.status = 'success'
      if (goal.kind === 'bell') frame.impacts.push({ sound: 'bell', x: goal.x, y: goal.y })
    } else if (frame.step >= level.limit) {
      frame.status = 'failure'
      frame.reason = 'Time’s up. One more tweak?'
    }
  }
  readPoses()
  return {
    frame: () => frame,
    step() {
      if (released) throw new Error('Run is already freed.')
      frame = { ...frame, step: frame.step + 1, poses: {}, impacts: [] }
      const power = level.power || (level.powerAfter !== undefined && frame.step >= level.powerAfter)
      updateForces(pieces, mobile, stoves, frame.step, power, wind, frame.impacts)
      world.step(queue)
      readPoses()
      queue.drainCollisionEvents(collision)
      evaluate()
      return frame
    },
    free() {
      if (released) return
      queue.free()
      world.free()
      released = true
    },
  }
}
