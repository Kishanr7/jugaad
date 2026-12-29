import type { Frame, Goal, Part, Point } from '../types'
import { HEIGHT, PARTS, WIDTH } from '../parts'
import { placeBounds, spotFor } from '../art/places'
import type { Box } from '../slots'

export function badgePosition(id:string, {x,y,w,h}:Goal) {
  const top=Math.max(35,y-h/2-35)
  // Leave the upright and the chai's flight across the top of the box clear.
  if(id==='gali7')return {x:x-w/2-165,y:Math.max(55,top)}
  // The kite floats directly above the chai. Leave room for it to drift right.
  if(id==='chhat5')return {x:x+w/2+110,y:top-20}
  // Keep the hook, rope and full leftward swing of the bucket clear.
  // Round fourteen: the tyre drops on the seesaw's left end, so the sign sits further left still.
  if(id==='rasoi7')return {x:x-w/2-235,y}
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

// The gap between a box centred on s and the nearest piece, negative when they overlap.
const room=(s:Point,hw:number,hh:number,pieces:readonly Part[])=>Math.min(...pieces.map(p=>{
  const {w,h}=PARTS[p.kind], a=p.rot*Math.PI/12, c=Math.abs(Math.cos(a)), n=Math.abs(Math.sin(a))
  return Math.max(Math.abs(p.x-s.x)-hw-(w*c+h*n)/2,Math.abs(p.y-s.y)-hh-(w*n+h*c)/2)
}))

/** The pieces where a frame left them. */
export const landed=(items:readonly Part[],f:Frame):Part[]=>items.filter(p=>f.poses[p.id]).map(p=>{
  const {x,y,angle}=f.poses[p.id]
  return {...p,x,y,rot:angle*12/Math.PI}
})

// A signless goal only shows its tick once it is won. Keep that off the drawing and the finished
// machine: above the drawing or beside it, whichever is clear first, or else has the most room.
export function tickPosition(badge:Point,art:ReturnType<typeof destinationLayout>['art'],pieces:readonly Part[]=[]):Point {
  if(!art)return badge
  const y=Math.max(45,art.t+30)
  const spots=[badge,{x:badge.x,y:art.t-30},{x:art.r+50,y},{x:art.l-50,y}].filter(s=>
    s.x>=50&&s.x<=WIDTH-50&&s.y>=35&&(s.y+28<=art.t||s.x+40<=art.l||s.x-40>=art.r))
  const free=spots.map(s=>room(s,40,28,pieces))
  return spots[free.findIndex(v=>v>=8)]??spots[free.indexOf(Math.max(...free))]??badge
}

/** The near-miss note goes beside the ghost: above it, else right, left or below, whichever first keeps off the pieces and their dots. */
export function notePosition({ x, y }: Point, r: number, hw: number, hh: number, avoid: readonly Part[] = []): Point {
  const spots = [[x, y - r - hh], [x + r + hw, y], [x - r - hw, y], [x, y + r + hh]]
    .map(([sx, sy], i) => ({ x: i % 3 ? sx : Math.max(hw + 6, Math.min(WIDTH - hw - 6, sx)), y: i % 3 ? Math.max(hh + 6, Math.min(HEIGHT - hh - 6, sy)) : sy }))
    .filter(s => s.x >= hw + 6 && s.x <= WIDTH - hw - 6 && s.y >= hh + 6 && s.y <= HEIGHT - hh - 6)
  return spots.find(s => room(s, hw, hh, avoid) >= 8) ?? spots[0] ?? { x: Math.max(hw + 6, Math.min(WIDTH - hw - 6, x)), y: Math.max(hh + 6, Math.min(HEIGHT - hh - 6, y + r + hh)) }
}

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

// Prefer the usual down arrow, off a slot board's empty `spots`. Leave room for the full 44 x 48 tab and its 3 px bob.
export function cargoPointer(part:Part,g:Goal,art:ReturnType<typeof destinationLayout>['art'],spots:readonly Box[]=[]){
  const {x,y}=part, {w,h}=PARTS[part.kind]
  const radius=Math.hypot(w,h)*.45+8, offset=radius+24
  const choices=[
    {x,y:y-offset,rotation:0},
    {x,y:y+offset,rotation:Math.PI},
    {x:x-offset,y,rotation:-Math.PI/2},
    {x:x+offset,y,rotation:Math.PI/2}
  ]
  const clear=choices.find(({x,y})=>
    spots.every(s=>x+24<s.l||x-24>s.r||y+27<s.t||y-27>s.b)&&
    x>=24&&x<=WIDTH-24&&y>=27&&y<=HEIGHT-27&&
    (Math.abs(x-g.x)>g.w/2+27||Math.abs(y-g.y)>g.h/2+30)&&
    (!art||x<art.l-24||x>art.r+24||y<art.t-27||y>art.b+27))
  return {radius,...(clear??choices[0])}
}
