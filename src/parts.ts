import type { Anchor, Build, JointKind, Kind, Part, Point } from './types'

// Version 1. Mass in kg, size in stage pixels. Changes require replaying every solution.
function part(name: string, mass: number, w: number, h: number, friction: number, bounce: number, price: number, line: string) {
  return Object.freeze({name, mass, w, h, friction, bounce, price, line})
}
export const PARTS = Object.freeze({
  bamboo: part('Bamboo', 0.6, 216, 16, .58, .1, 8, 'Once held up a wedding.'),
  plank: part('Plank', 1.4, 180, 22, .55, .08, 12, 'A shelf with bigger plans.'),
  brick: part('Brick', 3.2, 66, 32, .85, .03, 5, 'Formerly a doorbell stand.'),
  crate: part('Crate', 2, 84, 80, .68, .07, 18, 'Mangoes sold separately.'),
  wheel: part('Cycle wheel', 1, 86, 86, .94, .12, 25, 'Spokes for itself.'),
  tyre: part('Scooter tyre', 2.5, 72, 72, 1, .36, 30, 'Retired at 40,000 km.'),
  roller: part('Belan', .8, 114, 26, .4, .08, 10, 'Roti duty ends at nine.'),
  marble: part('Kancha', .25, 30, 30, .36, .36, 2, 'Lane champion, 1996.'),
  fan: part('Table fan', 3, 76, 88, .9, .02, 55, 'Three speeds. All windy.'),
  cooker: part('Cooker', 2.8, 80, 64, .65, .08, 65, 'Punctual as a train should be.'),
  balloon: part('Balloon', .15, 60, 80, .28, .23, 15, 'Taking the upstairs route.'),
  umbrella: part('Umbrella', .5, 142, 80, .42, .1, 20, 'Open for slow business.'),
  bucket: part('Bucket', 1.1, 84, 76, .65, .05, 16, 'Holds water and grudges.'),
  mattress: part('Mattress', 5, 162, 46, .86, .98, 45, 'Five-star bounce.'),
  goat: part('Goat', 8, 96, 80, .9, 0, 40, 'Paid in coriander.'),
  ladoo: part('Ladoo', .45, 44, 44, .45, .18, 6, 'Round by popular demand.'),
  tiffin: part('Tiffin', 1.2, 52, 68, .52, .04, 22, 'Three floors of lunch.'),
  chai: part('Chai', .65, 44, 56, .68, .04, 7, 'Handle with biscuit.'),
  almirah: part('Almirah', 15, 98, 148, .84, .02, 115, 'Still has the spare key inside.'),
  charpai: part('Charpai', 3, 186, 38, .68, .68, 35, 'Built for naps and rebounds.'),
  tumbler: part('Tumbler', .48, 40, 64, .31, .15, 9, 'Proud of its polished slide.'),
  engine: part('Engine', 3.8, 86, 64, .72, .08, 130, 'Hinge a wheel to me for a spin.'),
  blade: part('Fan blade', .75, 152, 22, .42, .1, 18, 'Happiest in a breeze.'),
  stove: part('Stove', 3.4, 92, 42, .95, .03, 60, 'A little extra lift for balloons.')
} satisfies Record<Kind, ReturnType<typeof part>>)
export const JOINTS = Object.freeze({ nail: 2, hinge: 4, rope: 3, band: 5 } satisfies Record<JointKind, number>)
export function cost(b: Build) {
  return b.parts.reduce((n,p)=>n+PARTS[p.kind].price,0) + b.joints.reduce((n,j)=>n+JOINTS[j.kind],0)
}
export const SIN = [0,.25881904510252074,.5,.7071067811865476,.8660254037844386,.9659258262890683,1,.9659258262890683,.8660254037844386,.7071067811865476,.5,.25881904510252074,0,-.25881904510252074,-.5,-.7071067811865476,-.8660254037844386,-.9659258262890683,-1,-.9659258262890683,-.8660254037844386,-.7071067811865476,-.5,-.25881904510252074] as const
export function localAnchor(p: Part, i: Anchor): Point {
  const {w,h} = PARTS[p.kind]
  return {x: (p.flip ? -1 : 1) * (i===1 ? -w/2 : i===2 ? w/2 : 0), y: i===3 ? -h/2 : i===4 ? h/2 : 0}
}
export function anchor(p: Part, i: Anchor): Point {
  const {x,y} = localAnchor(p,i), c=SIN[(p.rot+6)%24], s=SIN[p.rot]
  return {x:p.x+x*c-y*s, y:p.y+x*s+y*c}
}
export const WIDTH = 1200, HEIGHT = 600, FLOOR = 550
