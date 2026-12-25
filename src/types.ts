export type WorldName = 'Gali' | 'Chhat' | 'Rasoi'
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
