import type { JointKind, Kind, Part, Point } from './types'
import type { Stage } from './stage'
import { Editor, distance, dots, type Dot } from './editor'
import { hands } from './hands'
import { inspector } from './inspect'
import { slotControls } from './slotPlay'

export type Change='edit'|'view'|'drop'
type Gesture={
  down:Point; id:number; fromTray?:Kind; part?:Part; delta:Point; moving:boolean
  turning?:{offset:number;plan:ReturnType<Editor['rotation']>;back:boolean}; pan?:Point; scroll?:{vertical:boolean;from:number}
  aiming:boolean; touch:boolean; free:boolean
}
const midpoint=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
const coord=(ev:PointerEvent)=>({x:ev.clientX,y:ev.clientY})
const notch=(p:Point,o:Point)=>Math.atan2(p.y-o.y,p.x-o.x)*12/Math.PI
const arrow=(k:string)=>({x:Number(k==='arrowright')-Number(k==='arrowleft'),y:Number(k==='arrowdown')-Number(k==='arrowup')})
const same=(a?:Dot,b?:Dot)=>a?.id===b?.id&&a?.i===b?.i

// Pick in screen direction, independent of part insertion order and rotation.
function nextDot(list:Dot[],origin:Dot,dir:Point){
  let best:Dot|undefined,score=Infinity
  for(const d of list){
    const x=d.x-origin.x,y=d.y-origin.y,f=x*dir.x+y*dir.y
    if(f<=.01) continue
    const side=Math.abs(x*dir.y-y*dir.x)
    const s=f+side*2+side*side/f
    if(s<score){score=s;best=d}
  }
  return best
}

export function controls(e:Editor,stage:Stage,change:(what:Change)=>void,playing:()=>boolean,signal:AbortSignal){
  // Round twelve: a level with slots is played by filling them, with its own pointer and keys.
  if(e.slotted){slotControls(e,stage,change,playing,signal);return}
  const pointers=new Map<number,Point>()
  let drag:Gesture|undefined
  let pinch:{world:Point;scale:number}|undefined
  const root=document.querySelector<HTMLElement>('#root')!
  const tray=document.getElementById('tray')!
  const ui=hands(e,stage), guide=ui.state
  let handPress:{id:number;down:Point;cmd:string}|undefined
  const notify=(what:Change='view')=>{change(what);ui.render()}
  const active=()=>!playing() && !document.querySelector('dialog[open]')
  const info=inspector(e,stage,signal,active)
  const focus=()=>stage.canvas.focus({preventScroll:true})
  const add=(kind:Kind)=>{
    if(!e.begin(kind)) return
    const b=stage.bounds
    const centre=stage.point({x:b.left+b.width/2,y:b.top+b.height*.45})
    const step=e.build.parts.length%5
    e.move({x:centre.x+step*30,y:centre.y-step*15},0)
    notify(e.drop()?'drop':'view')
  }
  function cancel(){
    e.cancel();ui.clear()
    drag=undefined;pinch=undefined
    notify()
  }
  function pin(w:Point,touch:boolean){
    const r=(touch?22:15)/stage.factor
    const point=e.nearest(e.allDots,w,r)
    if(point) return point
    const part=e.hit(w,r)
    return part?e.nearest(dots(part),w,Infinity):undefined
  }
  function aim(w:Point,touch:boolean){
    guide.pointer=w
    guide.touch=touch?w:undefined
    const d=pin(w,touch)
    const dest=same(d,e.start)?undefined:d
    if(!same(e.cursor,dest)){e.cursor=dest;notify()}
    else ui.render()
  }
  function connect(d:Dot){
    guide.pointer=guide.touch=undefined
    const made=e.connect(d,guide.kind)
    notify(made?'edit':'view')
  }
  function joint(index:number,remove=false,pick?:JointKind){
    e.selected=''
    const changed=e.cycle(index,remove,pick)
    guide.joint=remove?undefined:index
    notify(changed?'edit':'view')
  }
  function command(cmd:string){
    if(cmd==='close') cancel()
    else if(cmd==='join'&&e.part&&e.part.kind!=='goat') connect(dots(e.part)[0])
    else if(guide.joint!==undefined){
      if(cmd==='untie')joint(guide.joint,true)
      else if(e.build.joints[guide.joint]?.kind!==cmd)joint(guide.joint,false,cmd as JointKind)
    }else{
      guide.kind=cmd==='auto'?undefined:cmd as JointKind
      ui.render()
    }
    focus()
  }
  function move(d:Gesture,p:Point){
    const w=stage.point(p)
    if(d.turning){
      const {plan,offset}=d.turning
      const angle=(24+Math.round(offset+notch(w,plan.centre)))%24
      guide.pivot=plan.centre
      e.turn(angle,plan)
    }else{
      guide.touch=d.touch?w:undefined
      e.move({x:w.x-d.delta.x,y:w.y-d.delta.y},Math.min(36,18/stage.factor),d.free)
    }
  }
  root.addEventListener('pointerdown',ev=>{
    info.hide()
    const target=ev.target as HTMLElement
    if(ev.button!==0)return
    const cmd=target.closest<HTMLElement>('[data-hand]')?.dataset.hand
    if(cmd){
      if(ev.pointerType==='touch' && !drag)handPress={id:ev.pointerId,down:coord(ev),cmd}
      return
    }
    const card=target.closest<HTMLElement>('[data-kind]'),fromTray=card?.dataset.kind as Kind|undefined
    // Both turn buttons: a tap steps 15° their way, a drag turns freely.
    const rotate=target.closest<HTMLElement>('[data-do=rotate],[data-do=rotate-back]')
    if(target!==stage.canvas && !rotate && (e.start||guide.joint!==undefined)) cancel()
    if(!fromTray&&!rotate&&target!==stage.canvas || !active()&&(fromTray||rotate)) return
    const p=coord(ev),w=stage.point(p)
    pointers.set(ev.pointerId,p)
    ;(rotate?root:target).setPointerCapture(ev.pointerId)
    if(pointers.size===2) {
      cancel()
      const [a,b]=[...pointers.values()]
      pinch={world:stage.point(midpoint(a,b)),scale:stage.zoom/Math.max(distance(a,b),1)}
      return
    }
    if(pointers.size>2) return
    if(guide.joint!==undefined)ui.clear()
    const touch=ev.pointerType==='touch'
    const part=active()&&!fromTray?rotate?e.part:e.hit(w,(touch?22:12)/stage.factor):undefined
    const delta=part?{x:w.x-part.x,y:w.y-part.y}:{x:0,y:0}
    drag={down:p,id:ev.pointerId,fromTray,part,delta,moving:false,aiming:!!e.start,touch,free:ev.altKey}
    if(rotate && e.part){
      const plan=e.rotation(e.part)
      drag.turning={plan,offset:e.part.rot-notch(w,plan.centre),back:rotate.dataset.do==='rotate-back'}
    }
    if(drag.aiming){
      const d=pin(w,touch)
      if(d?.id===e.start?.id&&d) e.connect(d)
      aim(w,touch)
    }else if(!part && !fromTray && !rotate && stage.zoom>1) drag.pan=w
    if(!fromTray && !rotate) focus()
    if(touch&&!rotate&&!drag.aiming)info.inspect(ev,true)
  },{signal})
  root.addEventListener('pointermove',ev=>{
    const p=coord(ev)
    if(!pointers.has(ev.pointerId)){
      if(ev.pointerType==='mouse'&&!ev.buttons&&!drag)info.inspect(ev)
      if(e.start&&!drag&&ev.target===stage.canvas&&active())aim(stage.point(p),false)
      return
    }
    pointers.set(ev.pointerId,p)
    if(pinch && pointers.size>=2){
      const [a,b]=[...pointers.values()]
      stage.pan(pinch.world,midpoint(a,b),distance(a,b)*pinch.scale)
      notify();return
    }
    if(!drag || ev.pointerId!==drag.id || (!drag.moving && distance(drag.down,p)<(drag.touch?5:3))) return
    info.hide()
    if(drag.aiming){drag.moving=true;aim(stage.point(p),drag.touch);return}
    // Lock the gesture to the scrolling axis only for a swipe along the tray.
    if(!drag.moving && drag.fromTray && drag.touch){
      const x=Math.abs(p.x-drag.down.x),y=Math.abs(p.y-drag.down.y)
      const vertical=tray.scrollHeight>tray.clientHeight+1
      if(vertical?y>1.6*x:tray.scrollWidth>tray.clientWidth&&x>2.5*y){
        drag.scroll={vertical,from:vertical?tray.scrollTop:tray.scrollLeft};drag.moving=true
      }
    }
    if(drag.scroll){
      if(drag.scroll.vertical)tray.scrollTop=drag.scroll.from+drag.down.y-p.y
      else tray.scrollLeft=drag.scroll.from+drag.down.x-p.x
      return
    }
    if(drag.pan){
      stage.pan(drag.pan,p,stage.zoom);drag.moving=true;notify();return
    }
    if(!active())return
    if(!drag.moving){
      const kind=drag.fromTray||drag.part?.kind
      if(!kind || !e.begin(kind,drag.part)) { drag=undefined;return }
      drag.moving=true
    }
    if(!e.draft)return
    drag.free=ev.altKey
    move(drag,p)
    notify()
  },{signal})
  root.addEventListener('pointerup',ev=>{
    // Browsers can suppress the compatibility click immediately after a touch drag.
    if(handPress?.id===ev.pointerId){
      const press=handPress;handPress=undefined
      if(active()&&distance(press.down,coord(ev))<15)command(press.cmd)
      return
    }
    if(!pointers.delete(ev.pointerId))return
    if(pinch){pinch=undefined;return}
    const d=drag;drag=undefined
    if(info.consumed())return
    if(!d || ev.pointerId!==d.id || !active() || d.scroll!==undefined) return
    const p=coord(ev),w=stage.point(p)
    if(d.aiming){
      const target=pin(w,d.touch)
      if(target)connect(target)
      else cancel()
      return
    }
    if(d.turning && !d.moving){notify(e.modify(d.turning.back?'rotate-back':'rotate')?'edit':'view');return}
    if(d.moving){
      if(d.pan) return
      if(!e.draft||!d.turning&&(w.x<0||w.y<0||w.x>1200||w.y>601)){cancel();return}
      d.free=ev.altKey
      move(d,p)
      ui.clear()
      notify(e.drop()?d.turning?'edit':'drop':'view')
      return
    }
    if(d.fromTray){add(d.fromTray);return}
    const r=(d.touch?22:14)/stage.factor
    const hit=e.nearest(e.points.map((p,index)=>({...p,index})),w,r)
    if(hit){joint(hit.index,ev.shiftKey);return}
    const point=e.nearest(e.allDots,w,r)
    if(point && (!d.part || d.part.id===e.selected)){
      connect(point);return
    }
    e.selected=d.part?.id||''
    notify()
  },{signal})
  root.addEventListener('pointercancel',ev=>{
    info.hide()
    if(handPress?.id===ev.pointerId)handPress=undefined
    if(pointers.delete(ev.pointerId))cancel()
  },{signal})
  window.addEventListener('blur',()=>{if(pointers.size){pointers.clear();cancel()}},{signal})
  window.addEventListener('resize',()=>ui.render(),{signal})
  stage.canvas.addEventListener('wheel',ev=>{
    ev.preventDefault()
    const p={x:ev.clientX,y:ev.clientY}
    stage.pan(stage.point(p),p,stage.zoom*(ev.deltaY<0?1.14:.88))
    if(drag?.moving&&e.draft)move(drag,p)
    notify()
  },{passive:false,signal})
  root.addEventListener('click',ev=>{
    if(!active())return
    const target=ev.target as HTMLElement
    const cmd=target.closest<HTMLElement>('[data-hand]')?.dataset.hand
    if(cmd){if((ev as PointerEvent).pointerType!=='touch') command(cmd);return}
    if(ev.detail===0){
      const card=target.closest<HTMLElement>('[data-kind]')
      if(card) add(card.dataset.kind as Kind)
      if(target.closest('[data-do=rotate]'))notify(e.modify('rotate')?'edit':'view')
      if(target.closest('[data-do=rotate-back]'))notify(e.modify('rotate-back')?'edit':'view')
    }
  },{signal})
  let index=-1
  window.addEventListener('keydown',ev=>{
    const key=ev.key.toLowerCase()
    if(key===' '){ui.clear();return}
    if(!active() || (ev.metaKey||ev.ctrlKey)&&!['z','y'].includes(key))return
    if(key==='escape'){
      ev.preventDefault();e.selected='';cancel();return
    }
    if(drag){
      if(key==='r'&&drag.moving&&!drag.turning&&e.draft){
        ev.preventDefault();e.rotateHeld(ev.shiftKey?-1:1)
        move(drag,pointers.get(drag.id)!);notify()
      }
      return
    }
    if(key==='j'&&e.allDots.length){
      const list=e.allDots
      const start=e.start?list.findIndex(d=>same(d,e.start)):list.findIndex(d=>d.id===e.selected)-1
      const d=list[(Math.max(-1,start)+1)%list.length]
      ui.clear()
      if(ev.shiftKey&&e.start)connect(d)
      else {e.start=d;e.cursor=undefined;notify()}
    }
    else if(key==='k'&&e.build.joints.length){
      if(!ev.shiftKey)index=(index+1)%e.build.joints.length
      joint(Math.max(0,index),ev.altKey)
    }
    else if((key==='delete'||key==='backspace')&&guide.joint!==undefined) joint(guide.joint,true)
    else if(key.startsWith('arrow')&&e.start){
      const other=e.allDots.filter(d=>d.id!==e.start!.id)
      const d=nextDot(other,e.cursor??e.start,arrow(key))
      e.cursor=d??e.cursor??e.nearest(other,e.start,Infinity)
      guide.pointer=undefined;notify()
    }
    else if(key==='enter'&&e.start&&e.cursor) connect(e.cursor)
    else if(key==='x'&&e.build.parts.length){
      e.cancel();ui.clear()
      e.selected=e.build.parts[(e.build.parts.findIndex(p=>p.id===e.selected)+1)%e.build.parts.length].id
      notify()
    }
    else {
      if(key==='z'&&(ev.ctrlKey||ev.metaKey))e.undo(ev.shiftKey)
      else if(key==='y'&&(ev.ctrlKey||ev.metaKey))e.undo(true)
      else if(key==='r'&&e.part)e.modify(ev.shiftKey?'rotate-back':'rotate')
      else if(key==='f'&&e.part)e.modify('flip')
      else if((key==='delete'||key==='backspace')&&e.part)e.modify('delete')
      else if(key.startsWith('arrow')&&e.part){
        const p=e.part,step=ev.shiftKey?1:ev.altKey?30:10,dir=arrow(key)
        e.begin(p.kind,p)
        e.move({x:p.x+step*dir.x,y:p.y+step*dir.y},ev.shiftKey?1:7)
        e.drop()
      }
      else return
      ui.clear();notify('edit')
    }
    ev.preventDefault();focus()
  },{signal})
}
