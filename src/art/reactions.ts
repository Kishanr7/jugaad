// Round eleven: how each destination answers a win, drawn over its flat art during the action
// replay. Pure geometry in the spot's own frame (see places.ts): the stage turns these marks into
// flat shapes. Decoration only, so nothing here reads or changes a run. A place with no simple
// reaction (the thali, the window, the stumps, the cat, the bed) has none.

import { bellSize, doorSize, hoopSize, stallSize, tempoSize, type Place, type Spot } from './places'

export type Mark =
  | { d: 'poly', pts: number[], fill: string, stroke?: string, width?: number, alpha?: number }
  | { d: 'line', pts: number[], stroke: string, width: number, alpha?: number }
  | { d: 'oval', x: number, y: number, rx: number, ry: number, fill: string, stroke?: string, width?: number, alpha?: number }
  | { d: 'arc', x: number, y: number, r: number, from: number, to: number, stroke: string, width: number, alpha?: number }

const ink = '#402319', cream = '#fff3cf', gold = '#ffbd25', marigold = '#f88612', skin = '#c98a5e'
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const ease = (t: number) => { const u = clamp(t); return u * u * (3 - 2 * u) }

// The front door swings shut behind the cargo. It waits open while the cargo's middle is still outside.
function doorway(s: Spot, t: number, _still: boolean, cargoX: number): Mark[] {
  const e = ease(t), { w, t: top } = doorSize(s)
  if (e <= 0 || Math.abs(cargoX) > w / 2 - 10) return []
  const g = s.ground, flip = s.side === 'left' ? -1 : 1
  const hinge = w / 2 - 4, free = (w / 2 - 30) + (-w / 2 + 3 - (w / 2 - 30)) * e
  const ty = top + 18 - 15 * e, by = g - 10 + 9 * e
  const pts = [hinge, top + 4, free, ty, free, by, hinge, g].map((v, i) => i % 2 ? v : v * flip)
  const knob = (free + 7) * flip
  return [
    { d: 'poly', pts, fill: '#a3603a', stroke: ink, width: 2 },
    { d: 'line', pts: [(free + (hinge - free) * .2) * flip, ty + 14, (free + (hinge - free) * .2) * flip, by - 14], stroke: '#7c4428', width: 2 },
    { d: 'oval', x: knob, y: (ty + by) / 2, rx: 2.5, ry: 2.5, fill: gold, stroke: ink, width: 1.2 }
  ]
}

// The waiting hand beckons twice and opens again: the cargo wins beside it, so it never grabs.
// Drawn reaching left from the spot's right edge, then turned to the level's side, exactly like
// the hand in places.ts.
function handPoint(s: Spot, x: number, y: number): [number, number] {
  if (s.side === 'left') return [-s.hw - 2 - x, y]
  if (s.side === 'bottom') return [-y, s.hh + 2 + x]
  if (s.side === 'top') return [-y, -s.hh - 2 - x]
  return [s.hw + 2 + x, y]
}
function hand(s: Spot, t: number, still: boolean): Mark[] {
  const e = still ? .5 : .8 * Math.sin(2 * Math.PI * clamp(t)) ** 2
  if (e <= .02) return []
  const at = (pts: number[]) => pts.flatMap((v, i) => i % 2 ? [] : handPoint(s, v, pts[i + 1]))
  // Cover the open fingertips, then curl one row of fingers up towards the thumb.
  const palm = at([-4, -10, 22, -11, 24, 11, -2, 9])
  const finger: number[] = [14, 4]
  let x = 14, y = 4
  for (let i = 1; i <= 3; i++) {
    const a = 2.3 * e * i / 3
    x -= 6 * Math.cos(a); y -= 6 * Math.sin(a)
    finger.push(x, y)
  }
  return [
    { d: 'poly', pts: palm, fill: skin },
    { d: 'line', pts: at(finger), stroke: ink, width: 13 },
    { d: 'line', pts: at(finger), stroke: skin, width: 8.5 },
    { d: 'line', pts: at([10, -4, 18, -3]), stroke: '#8a5638', width: 1.5 }
  ]
}

// The bell rings: two pairs of ring marks either side.
function bell(s: Spot, t: number, still: boolean): Mark[] {
  const { r } = bellSize(s)
  const alpha = still ? 1 : Math.abs(Math.sin(Math.PI * 2 * clamp(t)))
  if (alpha <= .02) return []
  const marks: Mark[] = []
  for (const side of [0, Math.PI]) for (const gap of [8, 16]) {
    marks.push({ d: 'arc', x: 0, y: r * .15, r: r + gap, from: side - .5, to: side + .5, stroke: ink, width: 3, alpha })
  }
  return marks
}

// Marigold petals drop from the bottom of the hoop.
function hoop(s: Spot, t: number, still: boolean): Mark[] {
  const { rx, ry } = hoopSize(s), u = still ? .4 : clamp(t)
  if (u <= 0 || u >= 1) return []
  const alpha = still ? 1 : Math.min(1, (1 - u) * 4)
  return [.36, .44, .5, .56, .64].map((k, i) => {
    const a = k * Math.PI
    return {
      d: 'oval', x: rx * Math.cos(a) + 5 * Math.sin(u * 7 + i), y: ry * Math.sin(a) + 10 + (60 + i * 6) * u,
      rx: 3.6, ry: 2.6, fill: i % 2 ? gold : marigold, stroke: ink, width: 1.2, alpha
    }
  })
}

// The first switch flips and its lamp lights.
function switchboard(s: Spot, t: number): Mark[] {
  if (t < .5) return []
  const w = 2 * s.hw + 12, h = 2 * s.hh + 12, l = -w / 2, top = -h / 2
  const count = w > 70 ? 3 : 2, sw = Math.min(14, (w - 16) / count - 4), sh = Math.min(22, h * .45)
  const x = l + 8 + .5 * (w - 16) / count
  const rect = (x0: number, y0: number, ww: number, hh: number) => [x0, y0, x0 + ww, y0, x0 + ww, y0 + hh, x0, y0 + hh]
  return [
    { d: 'poly', pts: rect(x - sw / 2 + 2, -sh / 2 + 2, sw - 4, sh / 2 - 2), fill: '#cfc3a5' },
    { d: 'poly', pts: rect(x - sw / 2 + 2, 0, sw - 4, sh / 2 - 2), fill: '#ffffff' },
    { d: 'oval', x: -l - 8, y: top + 8, rx: 3.4, ry: 3.4, fill: '#57d27a', stroke: ink, width: 1.2 }
  ]
}

// The tempo coughs two puffs of exhaust behind the bed.
function tempo(s: Spot, t: number, still: boolean): Mark[] {
  const { bed } = tempoSize(s), g = s.ground, flip = s.side === 'left' ? -1 : 1
  const marks: Mark[] = []
  for (let i = 0; i < 3; i++) {
    const u = still ? .5 - i * .15 : clamp((t - i * .22) / .5)
    if (u <= 0 || u >= 1) continue
    const alpha = still ? 1 : Math.min(1, (1 - u) * 3)
    marks.push({ d: 'oval', x: (-bed / 2 - 8 - 26 * u) * flip, y: g - 8 - 10 * u, rx: 4 + 6 * u, ry: 4 + 6 * u, fill: cream, stroke: ink, width: 2, alpha })
  }
  return marks
}

// Fresh steam rises from the chai on the stall's sign.
function stall(s: Spot, t: number, still: boolean): Mark[] {
  const { y } = stallSize(s), u = still ? .5 : clamp(t)
  const alpha = still ? 1 : Math.sin(Math.PI * u)
  if (alpha <= .02) return []
  const marks: Mark[] = []
  for (const i of [-1, 0, 1]) {
    const pts: number[] = []
    for (let k = 0; k <= 4; k++) pts.push(i * 6 + 2.5 * Math.sin(k * 1.6 + u * 6 + i), y - 36 - 6 * u - k * 4)
    marks.push({ d: 'line', pts, stroke: ink, width: 4.5, alpha }, { d: 'line', pts, stroke: cream, width: 2, alpha })
  }
  return marks
}

const reactions: Partial<Record<Place, (s: Spot, t: number, still: boolean, cargoX: number) => Mark[]>> = {
  doorway, hand, bell, hoop, switch: switchboard, tempo, stall
}
export const REACTS = Object.keys(reactions) as Place[]
export const reacts = (place?: Place) => !!place && place in reactions

/**
 * The marks for one moment of a place's reaction. `t` runs 0 to 1 over the reaction, and a
 * finished reaction (a shut door, a lit switch) stays put at 1. `still` is the reduced-motion
 * pose: one calm frame that shows the reaction without any movement. `cargoX` is where the cargo
 * came to rest across the spot.
 */
export function reaction(place: Place | undefined, s: Spot, t: number, still = false, cargoX = 0): Mark[] {
  const draw = place && reactions[place]
  return draw ? draw(s, still ? 1 : clamp(t), still, cargoX) : []
}
