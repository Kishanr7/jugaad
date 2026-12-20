import { PARTS } from './parts'
import type { Kind, Level, Rect } from './types'

// Anything the physics treats as solid wears one look, so a painted counter never passes for a ledge.
export const SOLID={outline:4,ink:0x2b1a12,top:0xfff0c4,topHeight:4,shadow:{x:6,y:7,alpha:.42}}
// The painted set sits further back than in round two (light .72, grey .3, veil .3). Flat tone only, never a blur.
// The haze pulls every painted colour towards one warm mid tone, the way far things look in a dusty street,
// so a painted counter loses the contrast that made it read as a shelf. It lifts the shadows as well as
// dimming the highlights, so the scene stays warm instead of going dark.
export const BACKDROP={light:.7,grey:.4,veil:.45,haze:0x9c8b78}
// The wall around the board on wide screens is the backdrop again, much darker still.
export const SURROUND=.26

export interface Solid extends Rect { rot:number; fixture?:Kind; flip?:boolean }
export function solids(l:Level):Solid[]{
  return [
    ...l.platforms.map(p=>({x:p.x,y:p.y,w:p.w,h:p.h,rot:p.rot??0})),
    ...l.fixtures.filter(f=>f.fixed).map(f=>({x:f.x,y:f.y,w:PARTS[f.kind].w,h:PARTS[f.kind].h,rot:f.rot,fixture:f.kind,flip:f.flip}))
  ]
}
// The flat drop shadow always falls down and to the right on screen, whatever the slab's tilt.
// Returns that offset in the slab's own turned frame.
export function shadowOffset(rot:number,{x,y}=SOLID.shadow){
  const a=-rot*Math.PI/12
  return {x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)}
}
