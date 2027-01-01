import { PARTS } from './parts'
import type { Build, Fixture, Joint, Kind, Level, Part, Platform } from './types'
import { verb, verbFor } from './verbs'

// One tiny scene per part, run in the real sim, so a card never promises what the part can't do.
// tests/unit/scenes.test.ts holds each one to its word in src/verbs.ts.
// cam is the left, top and width of the view in stage pixels, framed for a 122 x 51 picture with the
// floor at 550. Halfway through, every scene tells its story as a still, for reduced motion.
// from skips the steps before a dropped ball reaches the picture.
type Scene = { cam: [number, number, number]; steps: number; from?: number; platforms?: Platform[]; power?: boolean; fixtures?: Fixture[]; parts: Part[]; joints?: Joint[] }
const bar = (id: string, x: number, y: number, w: number, rot = 0, h = 18): Platform => ({ id, x, y, w, h, rot })
const it = (id: string, kind: Kind, x: number, y: number, rot = 0): Part => ({ id, kind, x, y, rot })
const fix = (id: string, kind: Kind, x: number, y: number): Fixture => ({ ...it(id, kind, x, y), fixed: true })
const tie = (kind: Joint['kind'], a: string, ai: Joint['ai'], b: string, bi: Joint['bi']): Joint => ({ kind, a, ai, b, bi })
// A road with a hole a little wider than the beam, a shelf under each end, and a ladoo that has to get across.
const road = (kind: Kind, cx: number): Scene => {
  const { w, h } = PARTS[kind], top = 439, L = cx - w / 2 - 5, R = cx + w / 2 + 5
  return {
    cam: [62, 300, 490], steps: 150,
    platforms: [bar('slope', 150, 395, 170, 2), bar('lip', L - 30, top + 9, 60), bar('far', R + 90, top + 9, 180), bar('p1', L + 14, top + h + 6, 28, 0, 12), bar('p2', R - 14, top + h + 6, 28, 0, 12)],
    parts: [it('a', kind, cx, top + h / 2 - 90), it('b', 'ladoo', 110, 336)]
  }
}
// The part the card names is always 'a'.
export const scenes: Record<Kind, Scene> = {
  wheel: { cam: [110, 340, 390], steps: 120, platforms: [bar('r', 300, 470, 340, 1)], parts: [it('a', 'wheel', 185, 382)] },
  tyre: { cam: [90, 356, 480], steps: 130, platforms: [bar('r', 190, 470, 220, 2), bar('k', 400, 543, 46, 0, 14)], parts: [it('a', 'tyre', 143, 391)] },
  crate: { cam: [110, 335, 390], steps: 120, platforms: [bar('r', 300, 470, 340, 1)], parts: [it('a', 'crate', 345, 431, 1), it('b', 'ladoo', 180, 404)] },
  plank: road('plank', 334),
  bamboo: road('bamboo', 352),
  roller: road('roller', 301),
  brick: { cam: [110, 384, 440], steps: 100, fixtures: [fix('post', 'brick', 330, 534)], parts: [it('beam', 'plank', 330, 518), it('b', 'ladoo', 258, 485), it('a', 'brick', 400, 330)], joints: [tie('hinge', 'beam', 0, 'post', 3)] },
  goat: { cam: [100, 381, 420], steps: 150, parts: [it('a', 'goat', 165, 510), it('b', 'crate', 300, 510)] },
  balloon: { cam: [20, 322, 560], steps: 90, parts: [it('a', 'balloon', 300, 442), it('b', 'tiffin', 300, 516)], joints: [tie('nail', 'a', 4, 'b', 3)] },
  fan: { cam: [90, 373, 440], steps: 120, power: true, parts: [it('a', 'fan', 150, 506), it('b', 'crate', 262, 510)] },
  // A ladoo barely bounces off it (18 px), a kancha does (52).
  charpai: { cam: [90, 373, 440], steps: 160, from: 45, parts: [it('a', 'charpai', 310, 531), it('b', 'marble', 310, 150)] },
  engine: { cam: [100, 381, 430], steps: 100, power: true, parts: [it('a', 'engine', 215, 507), it('w1', 'wheel', 172, 507), it('w2', 'wheel', 258, 507)], joints: [tie('hinge', 'a', 1, 'w1', 0), tie('hinge', 'a', 2, 'w2', 0)] },
  cooker: { cam: [20, 322, 560], steps: 110, parts: [it('a', 'cooker', 300, 518), it('b', 'tiffin', 300, 452)] },
  stove: { cam: [70, 364, 460], steps: 140, parts: [it('a', 'stove', 400, 529), it('b', 'brick', 400, 492), it('c', 'balloon', 400, 436), it('d', 'brick', 200, 534), it('e', 'balloon', 200, 478)], joints: [tie('nail', 'c', 4, 'b', 3), tie('nail', 'e', 4, 'd', 3)] },
  bucket: { cam: [110, 389, 400], steps: 80, parts: [it('a', 'bucket', 310, 512), it('b', 'ladoo', 310, 330)] },
  marble: { cam: [110, 373, 440], steps: 120, platforms: [bar('r', 240, 470, 260, 1)], parts: [it('a', 'marble', 135, 410)] },
  ladoo: { cam: [110, 373, 440], steps: 120, platforms: [bar('r', 240, 470, 260, 1)], parts: [it('a', 'ladoo', 135, 405)] },
  tumbler: { cam: [110, 352, 490], steps: 110, platforms: [bar('r', 230, 466, 240, 2)], parts: [it('a', 'tumbler', 160, 378, 2)] },
  mattress: { cam: [60, 347, 500], steps: 150, from: 34, parts: [it('a', 'mattress', 310, 527), it('b', 'ladoo', 310, 200)] },
  umbrella: { cam: [40, 322, 560], steps: 90, parts: [it('a', 'umbrella', 420, 350), it('b', 'ladoo', 420, 412), it('c', 'ladoo', 190, 412)], joints: [tie('nail', 'a', 4, 'b', 3)] },
  blade: { cam: [80, 352, 490], steps: 130, power: true, fixtures: [fix('post', 'brick', 330, 455)], parts: [it('f', 'fan', 160, 506), it('a', 'blade', 330, 455)], joints: [tie('hinge', 'a', 0, 'post', 0)] },
  almirah: { cam: [60, 326, 540], steps: 110, parts: [it('g', 'goat', 130, 510), it('a', 'almirah', 300, 476)] },
  tiffin: { cam: [90, 373, 440], steps: 80, parts: [it('a', 'tiffin', 310, 400)] },
  chai: { cam: [90, 373, 440], steps: 110, platforms: [bar('s', 250, 520, 40, 0, 60)], parts: [it('p', 'plank', 290, 478), it('a', 'chai', 340, 439)] }
}
const none: Build = { parts: [], joints: [] }
/** The private level and build a part's scene runs on. It has no goal, no limit and no stock. */
export function stageFor(kind: Kind): { level: Level; build: Build } {
  const { platforms = [], fixtures = [], power = false, parts, joints = [] } = scenes[kind]
  return {
    level: { id: 'scene-' + kind, world: 'Gali', title: '', task: '', budget: 0, stock: {}, power, limit: 0, platforms, fixtures, goal: null, solutions: { obvious: none, cheap: none } },
    build: { parts, joints }
  }
}
/** The parts on this tray that the save hasn't met, in tray order. One that acts differently here (a fan with no power) waits. */
export const newParts = (l: Level, met: readonly Kind[] = []) =>
  l.goal ? (Object.keys(l.stock) as Kind[]).filter(k => !met.includes(k) && verbFor(k, l) === verb[k]) : []
