import type { Anchor, Build, Fixture, Joint, JointKind, Kind, Level, Part, Point } from './types'
import { anchor, cost, FLOOR, JOINTS, PARTS, SIN, WIDTH } from './parts'
import { legal } from './links'
import { autoKind, joinKinds, nextKind, NO_ROPE } from './joins'
import { fits, slotted } from './slots'

export interface Dot extends Point { id:string; i:Anchor }
export const SLOT_ONLY='Put parts on the dashed spots.'
// Auto's pick for two touching dots (src/joins.ts autoKind): a hinge at a wheel or tyre centre, or
// where a beam's middle meets a fixed piece; otherwise a nail.
const end=(p:Part|undefined,i:Anchor)=>({kind:p?.kind,fixed:!!(p as Fixture|undefined)?.fixed,i})
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
export function dots(p:Part):Dot[]{
  return p.kind==='goat'?[]:([0,1,2,3,4] as const).map(i=>({...anchor(p,i),id:p.id,i}))
}
const rigid=(j:Joint)=>j.kind==='nail'||j.kind==='hinge'
const touches=(j:Joint,id:string)=>j.a===id||j.b===id
function matches(j:Joint,a:Dot,b:Dot){
  return j.a===a.id && j.ai===a.i && j.b===b.id && j.bi===b.i ||
         j.b===a.id && j.bi===a.i && j.a===b.id && j.ai===b.i
}
function travel(p:Part) {
  const {w,h}=PARTS[p.kind], s=Math.abs(SIN[p.rot]), c=Math.abs(SIN[(p.rot+6)%24])
  const x=(w*c+h*s)/2, y=(w*s+h*c)/2
  return {left:x-p.x,right:WIDTH-x-p.x,top:y-p.y,bottom:FLOOR-y-p.y}
}
// Clamp the entire assembly with one translation so the pins stay aligned.
function clearance(parts:Part[]){
  const bounds=parts.map(travel)
  return {left:Math.max(...bounds.map(b=>b.left)),right:Math.min(...bounds.map(b=>b.right)),
    top:Math.max(...bounds.map(b=>b.top)),bottom:Math.min(...bounds.map(b=>b.bottom))}
}
const shift=(p:Part,x:number,y:number)=>({...p,x:p.x+x,y:p.y+y})
function rotateAround(p:Part,centre:Point,step:number){
  const s=SIN[step],c=SIN[(step+6)%24],dx=p.x-centre.x,dy=p.y-centre.y
  return {...p,rot:(p.rot+step)%24,x:centre.x+c*dx-s*dy,y:centre.y+s*dx+c*dy}
}
type Transfer={group:Part[];limits:ReturnType<typeof clearance>;targets:Dot[];keep:Joint[];pins:Joint[];solo:boolean}
export class Editor {
  past: Build[]=[]
  future: Build[]=[]
  selected=''
  start?:Dot
  cursor?:Dot
  draft?:Part
  snap?:Joint
  snaps:Joint[]=[]
  private source?:Part
  private transfer?:Transfer
  private twist=0
  private preview?:Build
  private blocked=''
  // The kinds the build held when the puzzle opened stay on offer even after a retie or an untie.
  private held:Joint[]
  constructor(public level:Level, public build:Build, readonly notify:(text:string)=>void){
    this.held=build.joints
  }
  /** The joint kinds this puzzle offers now, in nail, hinge, rope, band order. */
  get kinds(){ return joinKinds(this.level,{joints:[...this.held,...this.build.joints]}) }
  get items(){ return [...this.level.fixtures,...(this.preview??this.build).parts] }
  get previewJoints(){return (this.preview??this.build).joints}
  get part(){ return this.build.parts.find(p=>p.id===this.selected) }
  get allDots(){ return this.items.flatMap(dots) }
  get points(){
    const parts=new Map(this.items.map(p=>[p.id,p]))
    return this.build.joints.map(j=>{
      const from=anchor(parts.get(j.a)!,j.ai),to=anchor(parts.get(j.b)!,j.bi)
      return {x:(from.x+to.x)/2,y:(from.y+to.y)/2}
    })
  }
  nearest<T extends Point>(list:T[],p:Point,r:number){
    let best:T|undefined
    for(const pt of list){
      const d=distance(pt,p)
      if(d<r){r=d;best=pt}
    }
    return best
  }
  hit(pt:Point,pad:number,includeFixtures=false){
    return (includeFixtures?this.items:this.build.parts.slice()).reverse().find(p=>{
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
  // Round twelve: a level with slots is built only by filling them (src/slots.ts, src/slotPlay.ts).
  get slotted(){return slotted(this.level)}
  /** Show a build that is not committed, with one part held: slot levels drag and snap with this. */
  showPreview(next:Build,id:string){
    this.cancel()
    this.preview=next
    this.draft=next.parts.find(p=>p.id===id)
    this.selected=this.draft?id:''
  }
  begin(kind:Kind, existing?:Part){
    if(this.slotted){this.notify(SLOT_ONLY);return false}
    const reason=existing?'':this.canAdd(kind)
    if(reason){ this.notify(reason); return false }
    let n=this.build.parts.length
    while(this.items.some(p=>p.id==='p'+n)) n++
    this.cancel()
    this.source=existing??{id:'p'+n,kind,x:600,y:260,rot:0}
    this.draft={...this.source}
    this.selected=this.draft.id
    if(!existing) this.preview={parts:[...this.build.parts,this.draft],joints:this.build.joints}
    return true
  }
  // A rope can stretch. Nails and hinges carry their neighbours with them.
  private component(source:Part,solo=false,skip?:Joint){
    const parts=new Map(this.build.parts.map(p=>[p.id,p]))
    const moving=new Map([[source.id,source]])
    if(!solo) for(const id of moving.keys()){
      for(const j of this.build.joints){
        if(j===skip||!rigid(j)||!touches(j,id)) continue
        const p=parts.get(j.a===id?j.b:j.a)
        if(p) moving.set(p.id,p)
      }
    }
    const pins=this.build.joints.filter(j=>rigid(j)&&moving.has(j.a)!==moving.has(j.b))
    return {moving,pins}
  }
  private pickup(source:Part,solo:boolean):Transfer{
    const {moving,pins}=this.component(source,solo)
    const group=[...moving.values()].map(p=>this.twist?rotateAround(p,source,this.twist):p)
    const targets=[...this.level.fixtures,...this.build.parts].filter(p=>!moving.has(p.id)).flatMap(dots)
    const keep=this.build.joints.filter(j=>!pins.includes(j))
    return {group,limits:clearance(group),targets,keep,pins,solo}
  }
  rotateHeld(dir:number){
    if(!this.source||this.source.kind==='goat') return
    this.twist=(this.twist+dir+24)%24
    this.transfer=undefined
  }
  private show(group:Part[],joints:Joint[]){
    const moved=new Map(group.map(p=>[p.id,p]))
    this.draft=moved.get(this.selected)
    const parts=this.build.parts.map(p=>moved.get(p.id)??p)
    if(!this.part) parts.push(this.draft!)
    this.preview={parts,joints}
  }
  move(pt:Point,r:number,free=false){
    const source=this.source!
    if(!this.transfer||this.transfer.solo!==free) this.transfer=this.pickup(source,free)
    const {group,limits:l,targets,keep,pins}=this.transfer
    this.blocked=l.left>l.right||l.top>l.bottom?'No room to turn':''
    if(this.blocked) return
    const dx=Math.max(l.left,Math.min(l.right,Math.round(pt.x-source.x)))
    const dy=source.kind==='goat'?510-source.y:Math.max(l.top,Math.min(l.bottom,Math.round(pt.y-source.y)))
    let ox=0,oy=0
    const pairs:{a:Dot;b:Dot;x:number;y:number;d:number}[]=[]
    if(!free && r>0){
      for(const p of group) for(const a of dots(shift(p,dx,dy))) for(const b of targets){
        const x=b.x-a.x,y=b.y-a.y
        if(Math.abs(x)>=r||Math.abs(y)>=r||dx+x<l.left-.001||dx+x>l.right+.001||dy+y<l.top-.001||dy+y>l.bottom+.001) continue
        const d=Math.hypot(x,y)
        if(d<r&&!keep.some(j=>matches(j,a,b))) pairs.push({a,b,x,y,d})
      }
    }
    this.snaps=[]
    if(pairs.length){
      pairs.sort((a,b)=>a.d-b.d)
      ox=pairs[0].x;oy=pairs[0].y
      // Keep an existing hinge before spending spare budget on a second nail.
      const aligned=pairs.filter(({x,y})=>Math.hypot(x-ox,y-oy)<=.01)
      this.snaps=pins.filter(j=>aligned.some(({a,b})=>matches(j,a,b)))
      let left=this.level.budget-cost({parts:this.build.parts,joints:[...keep,...this.snaps]})
      if(!this.part) left-=PARTS[source.kind].price
      const parts=new Map<string,Part>([...this.level.fixtures,...this.build.parts,...(this.part?[]:[source])].map(p=>[p.id,p]))
      const offered=this.kinds
      for(const {a,b} of aligned){
        const kind=autoKind(end(parts.get(a.id),a.i),end(parts.get(b.id),b.i),offered)
        if(this.snaps.length&&(left<JOINTS[kind]||keep.length+this.snaps.length>=280))break
        if(this.snaps.some(j=>touches(j,a.id)&&touches(j,b.id)||
            j.a===a.id&&j.ai===a.i||j.b===a.id&&j.bi===a.i))continue
        this.snaps.push({a:a.id,ai:a.i,b:b.id,bi:b.i,kind})
        left-=JOINTS[kind]
      }
    }
    this.snap=this.snaps[0]
    const joints=this.build.joints.filter(j=>!pins.includes(j)||this.snaps.includes(j))
    this.show(group.map(p=>shift(p,dx+ox,dy+oy)),[...joints,...this.snaps.filter(j=>!pins.includes(j))])
  }
  cancel(){
    this.snap=this.draft=this.start=this.cursor=this.preview=this.source=this.transfer=undefined
    this.snaps=[];this.blocked='';this.twist=0
  }
  commit(next:Build){
    this.cancel()
    if(this.slotted&&!fits(this.level,next)){this.notify(SLOT_ONLY);return false}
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
  previewCost(){return cost(this.preview??this.build)}
  drop(){
    if(this.blocked){this.notify(this.blocked);this.cancel();return false}
    if(!this.preview){this.cancel();return false}
    const {parts,joints}=this.preview
    if(parts.length===this.build.parts.length&&joints.length===this.build.joints.length&&
        joints.every((j,i)=>j===this.build.joints[i])&&parts.every((p,i)=>{
          const q=this.build.parts[i]
          return p===q||p.rot===q.rot&&distance(p,q)<1e-8
        })){this.cancel();return false}
    return this.commit(this.preview)
  }
  rotation(p:Part){
    const pivot=this.build.joints.find(j=>rigid(j)&&touches(j,p.id))
    const branch=this.component(p,false,pivot)
    const {moving,pins}=branch.pins.length>1?this.component(p):branch
    const origin=(j:Joint)=>moving.has(j.a)?anchor(moving.get(j.a)!,j.ai):anchor(moving.get(j.b)!,j.bi)
    const centre=pins.length?origin(pins[0]):p
    return {centre,group:[...moving.values()],pinned:!!pins.length,locked:pins.some(j=>distance(origin(j),centre)>.01)}
  }
  turn(angle:number,plan=this.rotation(this.source!)){
    const {centre,group,pinned,locked}=plan
    const step=(angle-this.source!.rot+24)%24
    const turned=group.map(p=>rotateAround(p,centre,step))
    const l=clearance(turned), x=Math.max(l.left,Math.min(0,l.right)),y=Math.max(l.top,Math.min(0,l.bottom))
    this.blocked=locked&&step?'Untie one end to turn':l.left>l.right||l.top>l.bottom||pinned&&Math.hypot(x,y)>.01?'No room to turn':''
    this.show(this.blocked?group:turned.map(p=>shift(p,x,y)),this.build.joints)
  }
  modify(action:'flip'|'rotate'|'rotate-back'|'delete',angle?:number){
    const p=this.part
    if(!p||this.slotted&&action!=='delete') return
    if(action==='delete'){
      this.selected=''
      return this.commit({parts:this.build.parts.filter(q=>q!==p),joints:this.build.joints.filter(j=>j.a!==p.id && j.b!==p.id)})
    }
    if(action==='rotate'||action==='rotate-back'){
      if(p.kind==='goat') return
      this.begin(p.kind,p)
      this.turn(angle??(p.rot+(action==='rotate'?1:23))%24)
      return this.drop()
    }
    const swap=(i:Anchor):Anchor=>i===1?2:i===2?1:i
    const joints=this.build.joints.map(j=>j.a===p.id?{...j,ai:swap(j.ai)}:j.b===p.id?{...j,bi:swap(j.bi)}:j)
    return this.commit({parts:this.build.parts.map(b=>b===p?{...p,flip:!p.flip}:b),joints})
  }
  connect(d:Dot,kind?:JointKind){
    if(this.slotted){this.cancel();return false}
    const a=this.start
    if(!a || a.id===d.id){ this.start=d;this.cursor=undefined;return }
    if(this.build.joints.some(j=>matches(j,a,d))) {
      this.cancel();this.notify('Already joined');return
    }
    const partOf=(id:string)=>this.items.find(p=>p.id===id)
    const touching=autoKind(end(partOf(a.id),a.i),end(partOf(d.id),d.i),this.kinds)
    // Round eleven: where a puzzle has no rope, dots apart are never tied with one behind the player's back.
    if(!kind&&distance(a,d)>=1&&!this.kinds.includes('rope')){this.cancel();this.notify(NO_ROPE);return false}
    const j:Joint={a:a.id,ai:a.i,b:d.id,bi:d.i,kind:kind??(distance(a,d)<1?touching:'rope')}
    if(this.commit({...this.build,joints:[...this.build.joints,j]})){
      this.notify(`${j.kind} · ₹${JOINTS[j.kind]}`)
      return true
    }
  }
  cycle(i:number,remove=false,pick?:JointKind){
    if(this.slotted)return
    const joints=[...this.build.joints], j=joints[i]
    if(!j) return
    // A tap steps through the kinds this puzzle offers: nail, hinge, rope, band where all four are.
    const kind=pick??nextKind(j.kind,this.kinds)
    if(remove) joints.splice(i,1)
    else joints[i]={...j,kind}
    if(this.commit({...this.build,joints})){
      this.notify(remove?'Joint removed':`${kind} · ₹${JOINTS[kind]}`)
      return true
    }
  }
}
