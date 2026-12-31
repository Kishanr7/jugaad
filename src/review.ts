import type { Frame, Goal, Point, Pose, Run } from './types'
import { recordMotion } from './fx/contact'

/** One piece's pose at every step of a run, and whether that run got to its end. */
export interface Track { poses: readonly (Pose | undefined)[], ended: boolean }

// Keep exact frames. Looking back never mutates, clones or fast-forwards a Rapier World.
// Limit sandbox history by both time and body count so a large build stays inexpensive.
export class Review {
  private frames:Frame[]=[]
  private capacity:number
  cursor=0
  constructor(private run:Run) {
    const frame=run.frame()
    this.capacity=Math.min(1081,Math.floor(45000/Math.max(1,Object.keys(frame.poses).length)))
    this.frames[0]=frame
  }
  get latest(){return this.run.frame().step}
  get earliest(){return Math.max(0,this.latest-this.capacity+1)}
  get view(){return this.frames[this.cursor%this.capacity]}
  /** A recorded frame, without moving the cursor. */
  at(step:number){return this.frames[Math.max(this.earliest,Math.min(this.latest,Math.round(step)))%this.capacity]}
  /** Every frame still held, oldest first. */
  all(){
    const out:Frame[]=[]
    for(let i=this.earliest;i<=this.latest;i++)out.push(this.frames[i%this.capacity])
    return out
  }
  seek(step:number){
    this.cursor=Math.max(this.earliest,Math.min(this.latest,Math.round(step)))
    return this.view
  }
  next(){
    if(this.cursor<this.latest)return this.seek(this.cursor+1)
    if(this.view.status!=='running')return this.view
    const frame=this.run.step()
    this.frames[++this.cursor%this.capacity]=frame
    recordMotion(frame,this.frames)
    return frame
  }
  // Return the longest uninterrupted hold, or the first closest pass on a miss.
  highlight(goal:Goal){
    let best=this.frames[this.earliest%this.capacity],distance=Infinity
    for(let i=this.earliest;i<=this.latest;i++){
      const frame=this.frames[i%this.capacity],p=frame.poses[goal.target]
      if(!p)continue
      if(goal.kind==='carry' && Math.abs(p.angle)>35*Math.PI/180)return frame
      const dx=Math.max(0,Math.abs(p.x-goal.x)-goal.w/2)
      const dy=Math.max(0,Math.abs(p.y-goal.y)-goal.h/2)
      const gap=dx*dx+dy*dy
      if(frame.held>best.held || (frame.held===best.held && gap<distance)){
        best=frame;distance=gap
      }
    }
    return best
  }
  // How far the cargo got: its starting gap to the goal box and the smallest gap it reached.
  progress(goal:Goal){
    const gap=(p:{x:number,y:number})=>Math.hypot(Math.max(0,Math.abs(p.x-goal.x)-goal.w/2),Math.max(0,Math.abs(p.y-goal.y)-goal.h/2))
    const first=this.frames[this.earliest%this.capacity].poses[goal.target]
    if(!first)return
    const start=gap(first)
    let best=start
    for(let i=this.earliest;i<=this.latest;i++){
      const p=this.frames[i%this.capacity].poses[goal.target]
      if(p)best=Math.min(best,gap(p))
    }
    return {start,best}
  }
  // A puzzle's run is shorter than the tape, so the first pose is step 0.
  track(id:string):Track{
    return {poses:this.all().map(f=>f.poses[id]),ended:this.run.frame().status!=='running'}
  }
  path(id:string){
    const points:Point[]=[]
    const stride=Math.max(1,Math.ceil((this.latest-this.earliest)/28))
    for(let i=this.latest;i>=this.earliest;i-=stride){
      const p=this.frames[i%this.capacity].poses[id]
      if(!p)continue
      if(!points.length || Math.hypot(p.x-points[0].x,p.y-points[0].y)>9)points.unshift({x:p.x,y:p.y})
    }
    return points
  }
}
