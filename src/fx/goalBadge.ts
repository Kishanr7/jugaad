import type { Goal, Part, Point } from '../types'
import { HEIGHT, PARTS, WIDTH } from '../parts'
import { placeBounds, spotFor } from '../art/places'

export function badgePosition(id:string, {x,y,w,h}:Goal) {
  const top=Math.max(35,y-h/2-35)
  // Leave the upright and the chai's flight across the top of the box clear.
  if(id==='gali7')return {x:x-w/2-165,y:Math.max(55,top)}
  // The kite floats directly above the chai. Leave room for it to drift right.
  if(id==='chhat5')return {x:x+w/2+110,y:top-20}
  // Keep the hook, rope and full leftward swing of the bucket clear.
  if(id==='rasoi7')return {x:x-w/2-165,y}
  return {x,y:top}
}

// When the sign sits beside the box, keep the gauge under its pointer.
export function gaugePosition(g:Goal,badge:Point) {
  return {x:badge.x,y:badge.x===g.x?g.y-g.h/2:badge.y+46}
}

// The destination tells the story, so only a goal that has to be held or raced keeps its
// enamel sign: the clock and the gold bar under it are the hold-time feedback.
export const signKind=(g:Goal)=> (g.holdSteps??1)>1?'hold':g.kind
export const keepsSign=(g:Goal)=>!g.place||signKind(g)==='hold'||g.kind==='timed'

// The goal card and renderer need the same bounds. A doorway, stall or hoop
// can extend above the spot. Lift the clock and its bar together to clear it.
export function destinationLayout(id:string,g:Goal,cargoHeight:number){
  const b=g.place&&placeBounds(g.place,spotFor(g,cargoHeight))
  const art=b?{l:g.x+b.l,r:g.x+b.r,t:g.y+b.t,b:g.y+b.b}:undefined
  const badge=badgePosition(id,g), gauge=gaugePosition(g,badge)
  if(art&&keepsSign(g)&&badge.x===g.x&&art.t<gauge.y+6&&art.l<badge.x+50&&art.r>badge.x-50){
    badge.y=art.t-60
    gauge.y=badge.y+46
  }
  return {art,badge,gauge}
}

// Prefer the usual down arrow. Leave room for the full 44 x 48 tab and its 3 px bob.
export function cargoPointer(part:Part,g:Goal,art:ReturnType<typeof destinationLayout>['art']){
  const {x,y}=part, {w,h}=PARTS[part.kind]
  const radius=Math.hypot(w,h)*.45+8, offset=radius+24
  const choices=[
    {x,y:y-offset,rotation:0},
    {x,y:y+offset,rotation:Math.PI},
    {x:x-offset,y,rotation:-Math.PI/2},
    {x:x+offset,y,rotation:Math.PI/2}
  ]
  const clear=choices.find(({x,y})=>
    x>=24&&x<=WIDTH-24&&y>=27&&y<=HEIGHT-27&&
    (Math.abs(x-g.x)>g.w/2+27||Math.abs(y-g.y)>g.h/2+30)&&
    (!art||x<art.l-24||x>art.r+24||y<art.t-27||y>art.b+27))
  return {radius,...(clear??choices[0])}
}
