import type { Anchor, Build, Joint, Kind, Level, Part, Point } from './types'
import { anchor, cost, FLOOR, JOINTS, PARTS, SIN, WIDTH } from './parts'
import { legal } from './links'

export interface Dot extends Point { id:string; i:Anchor }
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
export function dots(p:Part):Dot[]{
  return p.kind==='goat'?[]:([0,1,2,3,4] as const).map(i=>({...anchor(p,i),id:p.id,i}))
}
function clamp(p:Part) {
  const {w,h}=PARTS[p.kind], s=Math.abs(SIN[p.rot]), c=Math.abs(SIN[(p.rot+6)%24])
  const x=(w*c+h*s)/2, y=(w*s+h*c)/2
  p.x=Math.max(x,Math.min(WIDTH-x,p.x))
  p.y=p.kind==='goat'?510:Math.max(y,Math.min(FLOOR-y,p.y))
}
export class Editor {
  past: Build[]=[]
  future: Build[]=[]
  selected=''
  start?:Dot
  cursor?:Dot
  draft?:Part
  snap?:Joint
  constructor(public level:Level, public build:Build, private notify:(text:string)=>void){}
  get items(){ return [...this.level.fixtures,...this.build.parts] }
  get previewJoints(){return this.draft?this.placement().joints:this.build.joints}
  get part(){ return this.build.parts.find(p=>p.id===this.selected) }
  get allDots(){ return this.items.flatMap(dots) }
  get points(){ return this.build.joints.map(j=>{
    const a=this.items.find(p=>p.id===j.a)!, b=this.items.find(p=>p.id===j.b)!
    const from=anchor(a,j.ai),to=anchor(b,j.bi)
    return {x:(from.x+to.x)/2,y:(from.y+to.y)/2}
  }) }
  nearest<T extends Point>(list:T[],p:Point,r:number){
    let best:T|undefined
    for(const pt of list){
      const d=distance(pt,p)
      if(d<r){r=d;best=pt}
    }
    return best
  }
  hit(pt:Point,pad:number){
    return this.build.parts.slice().reverse().find(p=>{
      const dx=pt.x-p.x,dy=pt.y-p.y,c=SIN[(p.rot+6)%24],s=SIN[p.rot],a=PARTS[p.kind]
      return Math.abs(c*dx+s*dy)<Math.max(pad,a.w/2) && Math.abs(c*dy-s*dx)<Math.max(pad,a.h/2)
    })
  }
  canAdd(kind:Kind) {
    if(this.items.length>=149) return 'The stage is full!'
    if(this.build.parts.filter(p=>p.kind===kind).length>=(this.level.stock[kind]||0)) return 'Out of stock'
    if(cost(this.build)+PARTS[kind].price>this.level.budget) return 'Over budget!'
    return ''
  }
  begin(kind:Kind, existing?:Part){
    const reason=existing?'':this.canAdd(kind)
    if(reason){ this.notify(reason); return false }
    let n=this.build.parts.length
    while(this.items.some(p=>p.id==='p'+n)) n++
    this.draft=existing?{...existing}:{id:'p'+n,kind,x:600,y:260,rot:0}
    this.selected=this.draft.id
    this.start=undefined
    return true
  }
  move(pt:Point,r:number,free=false){
    const p=this.draft!
    p.x=Math.round(pt.x); p.y=Math.round(pt.y)
    clamp(p)
    this.snap=undefined
    if(free) return
    const other=this.allDots.filter(d=>d.id!==p.id)
    let dx=0,dy=0
    for(const a of dots(p)){
      const b=this.nearest(other,a,r)
      if(b){
        r=distance(a,b); dx=b.x-a.x; dy=b.y-a.y
        this.snap={a:p.id,ai:a.i,b:b.id,bi:b.i,kind:'nail'}
      }
    }
    if(this.snap){
      const x=p.x+dx,y=p.y+dy
      p.x=x;p.y=y;clamp(p)
      if(distance(p,{x,y})>.01) this.snap=undefined
    }
  }
  cancel(){ this.snap=this.draft=this.start=this.cursor=undefined }
  commit(next:Build){
    this.cancel()
    if(!legal(this.level,next)){this.notify(next.joints.length>280?'Too many joints':'Over budget!');return false}
    this.past.push(this.build)
    if(this.past.length>80) this.past.shift()
    this.future=[]; this.build=next
    return true
  }
  undo(redo=false) {
    const prev=(redo?this.future:this.past).pop()
    if(!prev) return
    this.cancel(); this.selected=''
    ;(redo?this.past:this.future).push(this.build)
    this.build=prev
  }
  private placement():Build{
    const p=this.draft!
    const parts=[...this.build.parts.filter(x=>x.id!==p.id),p]
    const joints=this.build.joints.filter(j=>j.a!==p.id && j.b!==p.id)
    if(this.snap) joints.push(this.snap)
    return {parts,joints}
  }
  previewCost(){return cost(this.draft?this.placement():this.build)}
  drop(){return this.commit(this.placement())}
  modify(action:'flip'|'rotate'|'delete',angle?:number){
    const p=this.part
    if(!p) return
    if(action==='delete'){
      this.selected=''
      return this.commit({parts:this.build.parts.filter(q=>q!==p),joints:this.build.joints.filter(j=>j.a!==p.id && j.b!==p.id)})
    }
    if(action==='rotate' && p.kind==='goat') return
    const q={...p}
    if(action==='rotate') q.rot=angle??(q.rot+1)%24
    else q.flip=!q.flip
    const j=this.build.joints.find(j=>j.a===q.id || j.b===q.id)
    if(j){
      const i=j.a===q.id?j.ai:j.bi
      const a=anchor(p,i), b=anchor(q,i)
      q.x+=a.x-b.x; q.y+=a.y-b.y
    }
    clamp(q)
    return this.commit({...this.build,parts:this.build.parts.map(b=>b===p?q:b)})
  }
  connect(d:Dot){
    const a=this.start
    if(!a || a.id===d.id){ this.start=d;this.notify('Tap a dot on another piece'); return }
    if(this.build.joints.some(j=>(j.a===a.id && j.b===d.id && j.ai===a.i && j.bi===d.i)||(j.a===d.id && j.b===a.id && j.ai===d.i && j.bi===a.i))) {
      this.start=undefined;this.notify('Already joined');return
    }
    const j:Joint={a:a.id,ai:a.i,b:d.id,bi:d.i,kind:distance(a,d)<1?'nail':'rope'}
    if(this.commit({...this.build,joints:[...this.build.joints,j]})) this.notify(`${j.kind} · ₹${JOINTS[j.kind]}`)
  }
  cycle(i:number,remove=false){
    const joints=[...this.build.joints], j=joints[i]
    if(!j) return
    const kind=({nail:'hinge',hinge:'rope',rope:'band',band:'nail'} as const)[j.kind]
    if(remove) joints.splice(i,1)
    else joints[i]={...j,kind}
    if(this.commit({...this.build,joints})) this.notify(remove?'Joint removed':`${kind} · ₹${JOINTS[kind]}`)
  }
}
