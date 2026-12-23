import type { Goal, Point } from '../types'

export function badgePosition(id:string, {x,y,w,h}:Goal) {
  const top=Math.max(35,y-h/2-35)
  // Leave the upright and the chai's flight across the top of the box clear.
  if(id==='gali7')return {x:x-w/2-165,y:Math.max(55,top)}
  // The kite floats directly above the chai. Leave room for it to drift right.
  if(id==='chhat5')return {x:x+w/2+90,y:top}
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
export const keepsSign=(g:Goal)=>!g.place||g.kind==='hold'||g.kind==='timed'||(g.holdSteps??1)>1
