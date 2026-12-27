// Shuru is the first-steps world. It borrows Gali's street art (see look() in src/art/index.ts).
export type WorldName = 'Shuru' | 'Gali' | 'Chhat' | 'Rasoi'
export type ArtWorld = Exclude<WorldName, 'Shuru'>
export type Kind = 'bamboo' | 'plank' | 'brick' | 'crate' | 'wheel' | 'tyre' | 'roller' | 'marble'
  | 'fan' | 'cooker' | 'balloon' | 'umbrella' | 'bucket' | 'mattress' | 'goat' | 'ladoo' | 'tiffin' | 'chai'
  | 'almirah' | 'charpai' | 'tumbler' | 'engine' | 'blade' | 'stove'
export type JointKind = 'nail' | 'hinge' | 'rope' | 'band'
export interface Point { x: number; y: number }
// All coordinates are centres, in a 1200 x 600 stage. Positive y goes down.
// rot is a clockwise step (0..23). flip mirrors in local X before rotation.
export interface Part extends Point { id: string; kind: Kind; rot: number; flip?: boolean }
export interface Fixture extends Part { fixed?: boolean }
// Anchor 0 centre, 1 left, 2 right, 3 top, 4 bottom, in unflipped local space.
export type Anchor = 0 | 1 | 2 | 3 | 4
export interface Joint { a: string; b: string; ai: Anchor; bi: Anchor; kind: JointKind }
export interface Build { parts: Part[]; joints: Joint[] }
// Round twelve: a slot is a fixed spot where a part snaps in. The part takes the slot's id and pose,
// and each slot joint is made as soon as both of its ends exist. `to` names a fixture or another slot.
export interface SlotJoint { kind: JointKind; dot: number; to: string; toDot: number }
export interface Slot { id: string; kinds: Kind[]; x: number; y: number; rot: number; flip?: boolean; joints?: SlotJoint[]; hint?: string }
export interface Rect extends Point { w: number; h: number }
export interface Platform extends Rect { id: string; rot?: number }
export type GoalKind = 'deliver' | 'hold' | 'bell' | 'switch' | 'carry' | 'timed'
export type Place = 'thali' | 'stall' | 'hand' | 'doorway' | 'bell' | 'window' | 'tempo'
  | 'switch' | 'stumps' | 'hoop' | 'cat' | 'bed'
// place, ground, side and shift only decorate the goal: the drawn destination, the surface it
// stands on and the side it faces or reaches in from. The simulation never reads them.
export interface Goal extends Rect {
  kind: GoalKind; target: string; holdSteps?: number
  place?: Place; ground?: number; side?: 'left' | 'right' | 'top' | 'bottom'; shift?: number
}
// Round twelve: a slot is a fixed spot for one part, drawn as a dashed outline at its real size
// and pose. In a level with slots the player only fills or empties slots: no free placement, no
// turning or flipping, no manual joins. A filled slot's part has id = slot id and the slot's pose,
// and its joints are made for it once both ends exist, so a build is still an ordinary Build.
// `dot` and `toDot` are anchors (0 centre, 1 left, 2 right, 3 top, 4 bottom). `to` is a fixture id
// or another slot's id: a joint to a slot is made when both slots are filled.
export interface Level {
  id: string
  world: WorldName
  title: string
  task: string
  budget: number
  stock: Partial<Record<Kind,number>>
  // The ✦ Pure Jugaad part. Gali 1 to 3 have none: a goat can't help build a bridge.
  silly?: Kind
  power: boolean
  powerAfter?: number
  limit: number
  platforms: Platform[]
  fixtures: Fixture[]
  goal: Goal | null
  solutions: { obvious: Build; cheap: Build }
  slots?: Slot[]
  // A first-steps puzzle: exempt from the depth floor, and hints never cap its stars (round
  // thirteen: its stars follow the usual price bands).
  tutorial?: boolean
  // Round thirteen: keep the ★★★ price back until the first run of this puzzle (any result), where
  // the price would otherwise give away the only working build. Runs are free, so trying is cheap.
  starsAfterRun?: true
}
export interface Pose extends Point { angle: number }
export type Sound = 'thud' | 'clack' | 'whistle' | 'bleat' | 'bell'
export interface Impact extends Point { sound: Sound }
export interface Frame {
  step: number
  poses: Record<string, Pose>
  status: 'running' | 'success' | 'failure'
  reason?: string
  held: number
  impacts: Impact[]
}
export interface Run {
  frame(): Frame
  // Continue stepping past a terminal outcome for deterministic tests.
  step(): Frame
  free(): void
}
