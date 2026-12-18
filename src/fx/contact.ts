import type { Frame } from '../types'

// Borrow the review's existing ring buffer. No extra pose history or Pixi dependency.
const history=new WeakMap<Frame,Frame[]>()
export function recordMotion(frame:Frame,frames:Frame[]){
  history.set(frame,frames)
}
export function earlier(frame:Frame,steps:number){
  const index=frame.step-steps
  const frames=history.get(frame)
  if(!frames || index<0) return
  const sample=frames[index%frames.length]
  return sample?.step===index?sample:undefined
}
