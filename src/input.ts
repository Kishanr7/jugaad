import type { Kind, Part, Point } from './types'
import type { Stage } from './stage'
import { Editor, distance } from './editor'
import { SIN } from './parts'

export type Change='edit'|'view'|'drop'
type Gesture={ down:Point; id:number; fromTray?:Kind; part?:Part; delta:Point; moving:boolean; rotating?:number; pan?:Point; scroll?:number }
const midpoint=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
const coord=(ev:PointerEvent)=>({x:ev.clientX,y:ev.clientY})
function notch(p:Point,centre:Point){
  let best=-Infinity,index=0
  for(let i=0;i<24;i++){
    const score=(p.x-centre.x)*SIN[(i+6)%24]+(p.y-centre.y)*SIN[i]
    if(score>best){best=score;index=i}
  }
  return index
}

export function controls(e:Editor,stage:Stage,change:(what:Change)=>void,playing:()=>boolean,signal:AbortSignal){
  const pointers=new Map<number,Point>()
  let drag:Gesture|undefined
  let pinch:{world:Point;scale:number}|undefined
  const root=document.querySelector<HTMLElement>('#root')!
  const tray=document.getElementById('tray')!
  const notify=(what:Change='view')=>change(what)
  const active=()=>!playing() && !document.querySelector('dialog[open]')
  const add=(kind:Kind)=>{
    if(!e.begin(kind)) return
    const b=stage.bounds
    const centre=stage.point({x:b.left+b.width/2,y:b.top+b.height*.45})
    const step=e.build.parts.length%5
    e.move({x:centre.x+step*30,y:centre.y-step*15},0)
    if(e.drop()) notify('drop')
  }
  function cancel(){
    if(e.draft) e.cancel()
    drag=undefined;pinch=undefined
    notify()
  }
  root.addEventListener('pointerdown',ev=>{
    const target=ev.target as HTMLElement
    const card=target.closest<HTMLElement>('[data-kind]'),fromTray=card?.dataset.kind as Kind|undefined
    const rotate=target.closest('[data-do=rotate]')
    if(ev.button!==0 || (!fromTray && !rotate && target!==stage.canvas)) return
    if(!active() && (fromTray||rotate)) return
    const p=coord(ev),w=stage.point(p)
    pointers.set(ev.pointerId,p)
    target.setPointerCapture(ev.pointerId)
    if(pointers.size===2) {
      cancel()
      const [a,b]=[...pointers.values()]
      pinch={world:stage.point(midpoint(a,b)),scale:stage.zoom/Math.max(distance(a,b),1)}
      return
    }
    if(pointers.size>2) return
    const part=active()&&!fromTray?e.hit(w,22/stage.factor):undefined
    const delta=part?{x:w.x-part.x,y:w.y-part.y}:{x:0,y:0}
    drag={down:p,id:ev.pointerId,fromTray,part,delta,moving:false}
    if(rotate && e.part) drag.rotating=e.part.rot-notch(w,e.part)
    if(!part && !fromTray && !rotate && stage.zoom>1) drag.pan=w
    if(!fromTray && !rotate) stage.canvas.focus({preventScroll:true})
  },{signal})
  root.addEventListener('pointermove',ev=>{
    if(!pointers.has(ev.pointerId)) return
    const p=coord(ev)
    pointers.set(ev.pointerId,p)
    if(pinch && pointers.size>=2){
      const [a,b]=[...pointers.values()]
      stage.pan(pinch.world,midpoint(a,b),distance(a,b)*pinch.scale)
      notify();return
    }
    if(!drag || ev.pointerId!==drag.id || (!drag.moving && distance(drag.down,p)<5)) return
    const w=stage.point(p)
    // Native pan-x can cancel diagonal drags before the part reaches the stage.
    if(!drag.moving && drag.fromTray && ev.pointerType==='touch' && tray.scrollWidth>tray.clientWidth
        && Math.abs(p.x-drag.down.x)>2.5*Math.abs(p.y-drag.down.y)){
      drag.scroll=tray.scrollLeft;drag.moving=true
    }
    if(drag.scroll!==undefined){
      tray.scrollLeft=drag.scroll+drag.down.x-p.x;return
    }
    if(drag.pan){
      stage.pan(drag.pan,p,stage.zoom);drag.moving=true;notify();return
    }
    if(!active())return
    if(drag.rotating!==undefined){drag.moving=true;return}
    if(!drag.moving){
      const kind=drag.fromTray||drag.part?.kind
      if(!kind || !e.begin(kind,drag.part)) { drag=undefined;return }
      drag.moving=true
    }
    if(!e.draft)return
    e.move({x:w.x-drag.delta.x,y:w.y-drag.delta.y},Math.min(36,18/stage.factor),ev.altKey)
    notify()
  },{signal})
  root.addEventListener('pointerup',ev=>{
    if(!pointers.delete(ev.pointerId))return
    if(pinch){pinch=undefined;return}
    const d=drag;drag=undefined
    if(!d || ev.pointerId!==d.id || !active() || d.scroll!==undefined) return
    const w=stage.point(coord(ev))
    if(d.rotating!==undefined && e.part){
      e.modify('rotate',d.moving?(d.rotating+notch(w,e.part)+24)%24:undefined)
      notify('edit');return
    }
    if(d.moving){
      if(d.pan) return
      if(!e.draft||w.x<0||w.y<0||w.x>1200||w.y>601){cancel();return}
      e.move({x:w.x-d.delta.x,y:w.y-d.delta.y},Math.min(36,18/stage.factor),ev.altKey)
      notify(e.drop()?'drop':'view')
      return
    }
    if(d.fromTray){add(d.fromTray);return}
    const r=22/stage.factor
    const joint=e.nearest(e.points.map((p,index)=>({...p,index})),w,r)
    if(joint && !e.start){
      e.cycle(joint.index,ev.shiftKey)
      notify('edit');return
    }
    const point=e.nearest(e.allDots,w,r)
    if(point && (e.start || !d.part || d.part.id===e.selected)){
      e.connect(point);notify('edit');return
    }
    e.start=undefined;e.selected=d.part?.id||''
    notify()
  },{signal})
  root.addEventListener('pointercancel',ev=>{if(pointers.delete(ev.pointerId))cancel()},{signal})
  stage.canvas.addEventListener('wheel',ev=>{
    ev.preventDefault()
    const p={x:ev.clientX,y:ev.clientY}
    stage.pan(stage.point(p),p,stage.zoom*(ev.deltaY<0?1.14:.88));notify()
  },{passive:false,signal})
  root.addEventListener('click',ev=>{
    const card=(ev.target as HTMLElement).closest<HTMLElement>('[data-kind]')
    if(ev.detail===0 && active()) {
      if(card) add(card.dataset.kind as Kind)
      if((ev.target as HTMLElement).closest('[data-do=rotate]')){e.modify('rotate');notify('edit')}
    }
  },{signal})
  let dot=-1, joint=-1
  window.addEventListener('keydown',ev=>{
    if(!active() || drag || ev.metaKey && !['z','y'].includes(ev.key))return
    const key=ev.key.toLowerCase()
    if(key==='z' && (ev.ctrlKey || ev.metaKey)) e.undo(ev.shiftKey)
    else if(key==='y' && (ev.ctrlKey || ev.metaKey)) e.undo(true)
    else if(key==='r') e.modify('rotate')
    else if(key==='f') e.modify('flip')
    else if(key==='delete' || key==='backspace') e.modify('delete')
    else if(key==='escape'){e.cancel();e.selected='';cancel();return}
    else if(key==='j' && e.allDots.length){
      dot=(dot+1)%e.allDots.length
      const d=e.allDots[dot]
      if(ev.shiftKey && e.start){e.connect(d);dot=-1}
      else e.start=d
    }
    else if(key==='k' && e.build.joints.length){
      if(!ev.shiftKey) joint=(joint+1)%e.build.joints.length
      e.cycle(Math.max(joint,0),ev.altKey)
    }
    else if(key==='x' && e.build.parts.length){
      e.selected=e.build.parts[(e.build.parts.findIndex(p=>p.id===e.selected)+1)%e.build.parts.length].id
    }
    else if(key.startsWith('arrow') && e.start && e.allDots.length){
      const list=e.allDots
      dot=(dot+(key==='arrowleft'||key==='arrowup'?-1:1)+list.length)%list.length
      e.selected=list[dot].id
      e.cursor=list[dot]
    }
    else if(key==='enter' && e.start && e.cursor){e.connect(e.cursor);e.cursor=undefined;dot=-1}
    else if(key.startsWith('arrow') && e.part){
      const p=e.part, step=ev.shiftKey?1:ev.altKey?30:10
      e.begin(p.kind,p)
      e.move({x:p.x+step*(Number(key==='arrowright')-Number(key==='arrowleft')),y:p.y+step*(Number(key==='arrowdown')-Number(key==='arrowup'))},ev.shiftKey?1:7)
      e.drop()
      stage.canvas.focus({preventScroll:true})
    }
    else return
    ev.preventDefault()
    notify('edit')
  },{signal})
}
