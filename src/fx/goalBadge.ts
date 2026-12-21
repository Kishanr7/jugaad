import type { Goal } from '../types'

// Keep the hold gauge on the box. Only the enamel sign needs to move.
export function badgePosition(id:string, {x,y,w,h}:Goal) {
  const top=Math.max(35,y-h/2-35)
  // The kite floats directly above the chai. Leave room for it to drift right.
  if(id==='chhat5')return {x:x+w/2+90,y:top}
  // Keep the hook, rope and full leftward swing of the bucket clear.
  if(id==='rasoi7')return {x:x-w/2-165,y}
  return {x,y:top}
}
