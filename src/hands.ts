import { partArt } from './art'
import { distance, dots, type Editor } from './editor'
import { icon } from './icons'
import { anchor, JOINTS, PARTS } from './parts'
import type { Stage } from './stage'
import type { JointKind, Point } from './types'
import { drawAim } from './fx/aim'
import './hands.css'

// Round eleven: a chosen dot is a white ring, so gold on the board means a nail and nothing else.
const ink='#392315', cream='#fff0c8', ivory='#ffffff', teal='#07796f'
const joinColour={nail:'#ffb22e',hinge:'#58dbca',rope:'#eec07e',band:'#ff8277'} as const
const types=['nail','hinge','rope','band'] as const

// These drawing aids live over the bench, outside the simulation and its recordings.
export function hands(e:Editor,stage:Stage){
  const host=document.getElementById('stage')!
  const handle=document.getElementById('handle')!
  handle.querySelector('[data-do=rotate]')!.insertAdjacentHTML('afterend',
    `<button type="button" class="cut green" data-hand="join" title="Join two dots (J)">${icon('link')}Join</button>`)
  const layer=document.createElement('div')
  layer.className='hands'
  layer.innerHTML=`<canvas></canvas><div role="group" class="ties" hidden>
    <button data-hand="auto">Auto</button>
    ${types.map(k=>`<button data-hand="${k}">${k} <small>₹${JOINTS[k]}</small></button>`).join('')}
    <button data-hand="untie">Untie</button>
    <button data-hand="close" title="Cancel" aria-label="Cancel">${icon('close')}</button>
  </div>`
  host.append(layer)
  const cv=layer.querySelector('canvas')!,c=cv.getContext('2d')!
  const bar=layer.querySelector('div')!
  const buttons=bar.querySelectorAll('button')
  let menuKey=''
  const state:{kind?:JointKind;joint?:number;pointer?:Point;touch?:Point;pivot?:Point}={}
  function clear(){
    state.pointer=state.touch=state.pivot=undefined
    state.kind=state.joint=undefined
    menuKey=''
    bar.hidden=cv.hidden=true
  }
  function menu(at:Point,editing:boolean,pos:(p:Point)=>Point){
    bar.hidden=false
    const current=editing?e.build.joints[state.joint!]?.kind:state.kind??'auto'
    const kinds=e.kinds
    const key=[editing,current,kinds,at.x,at.y,host.clientWidth,host.clientHeight,stage.zoom].join('/')
    if(key===menuKey)return
    menuKey=key
    bar.setAttribute('aria-label',editing?'Edit joint':'Choose a joint')
    for(const b of buttons){
      const key=b.dataset.hand!
      // Only the kinds this puzzle offers. Choosing leaves nail and hinge to Auto.
      b.hidden=editing?key==='auto':key==='nail'||key==='hinge'||key==='untie'
      if((types as readonly string[]).includes(key)&&!kinds.includes(key as JointKind))b.hidden=true
      if(!b.hidden&&key!=='close'&&key!=='untie') b.setAttribute('aria-pressed',String(key===current))
    }
    const h=bar.offsetHeight,w=bar.offsetWidth,bw=host.clientWidth,bh=host.clientHeight
    const x=Math.max(2,Math.min(bw-w-2,at.x-w/2))
    const y=at.y>=h+32?at.y-h-28:at.y+28
    // Keep the attachment targets usable, even with two close, stacked parts.
    const spots=editing?[{x,y}]:[]
    for(const top of [6,bh-h-6])for(const left of [(bw-w)/2,bw-w-6,6])spots.push({x:left,y:top})
    const points=e.allDots.map(pos)
    let best=spots[0],score=Infinity
    for(const s of spots){
      let n=points.filter(p=>p.x>s.x-20&&p.x<s.x+w+20&&p.y>s.y-20&&p.y<s.y+h+20).length
      if(!e.level.goal&&s.x<104&&s.y<54)n+=2
      if(n<score){score=n;best=s}
      if(!n)break
    }
    bar.style.left=(w>bw?(bw-w)/2:best.x)+'px';bar.style.top=best.y+'px'
  }
  function ring(p:Point,r:number,fill?:string){
    c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2)
    if(fill){c.fillStyle=fill;c.fill()}
    c.strokeStyle=ink;c.lineWidth=2;c.stroke()
  }
  function guide(from:Point,to:Point,color:string){
    c.beginPath();c.moveTo(from.x,from.y);c.lineTo(to.x,to.y)
    c.lineWidth=5;c.strokeStyle=ink;c.stroke()
    c.setLineDash([6,4]);c.lineWidth=3;c.strokeStyle=color;c.stroke();c.setLineDash([])
  }
  // Repaint a small piece of the workbench with enlarged pins. Reading back
  // the live WebGL canvas here would stall the GPU during every touch move.
  function lens(p:Point,focus:Point,w:number,h:number){
    const r=Math.min(55,h*.21), centre={x:p.x>w/2?r+8:w-r-8,y:Math.max(r+8,Math.min(h-r-8,p.y))}
    const scale=Math.max(1.6,Math.min(3,stage.factor*2.7))
    c.save()
    ring(centre,r,cream);c.clip()
    c.translate(centre.x,centre.y)
    const parts=e.items.filter(q=>distance(focus,q)<r/scale+115)
    for(const q of parts){
      const {w,h}=PARTS[q.kind]
      c.save();c.translate((q.x-focus.x)*scale,(q.y-focus.y)*scale)
      c.rotate(q.rot*Math.PI/12);c.scale(q.flip?-scale:scale,scale)
      c.drawImage(partArt(q.kind,0,false,e.level.world),-w/2-10,-h/2-10,w+20,h+20)
      c.restore()
    }
    for(const q of parts) for(const d of dots(q)){
      const pos={x:(d.x-focus.x)*scale,y:(d.y-focus.y)*scale}
      ring(pos,5,distance(d,focus)<.1?ivory:cream)
    }
    ring({x:0,y:0},10)
    c.restore()
    ring(centre,r)
  }
  function render(){
    const start=e.start, editing=state.joint===undefined?undefined:e.points[state.joint]
    if(!start&&!editing&&!e.draft){clear();return}
    const b=stage.bounds,z=stage.zoom*b.width/1200
    const pos=(p:Point)=>({x:p.x*z+stage.offset.x*b.width/1200,y:p.y*z+stage.offset.y*b.height/600})
    const dpr=Math.min(devicePixelRatio,2),w=Math.round(b.width*dpr),h=Math.round(b.height*dpr)
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    cv.hidden=false
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,b.width,b.height)
    if((start||editing)&&!state.touch) menu(pos((start??editing)!),!!editing,pos)
    else bar.hidden=true
    if(start){
      const a=pos(start),to=e.cursor??state.pointer
      if(to) guide(a,pos(to),state.kind?joinColour[state.kind]:ivory)
      ring(a,12,ivory);ring(a,7);ring(a,3,ink)
      if(e.cursor){ring(pos(e.cursor),11,teal);ring(pos(e.cursor),4,cream)}
    }
    if(editing) ring(pos(editing),15)
    let focus=e.cursor??state.touch
    for(const j of e.snaps){
      const p=e.items.find(q=>q.id===j.a)!
      const a=anchor(p,j.ai)
      if(j===e.snap) focus=a
      ring(pos(a),15);c.strokeStyle=joinColour[j.kind];c.lineWidth=3;c.stroke()
    }
    // Round twelve: a held part that acts on its own shows which way, with its turn and flip.
    if(e.draft)drawAim(c,e.draft,e.level,pos,z)
    if(state.pivot&&e.draft){
      const o=pos(state.pivot),angle=e.draft.rot*Math.PI/12
      const r=46
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12
        ring({x:o.x+r*Math.cos(a),y:o.y+r*Math.sin(a)},i%6?1.5:3,cream)
      }
      const d={x:o.x+r*Math.cos(angle),y:o.y+r*Math.sin(angle)}
      ring(d,6,ivory)
      const x=Math.max(28,Math.min(b.width-28,o.x)),y=o.y>=84?o.y-66:o.y+66
      c.fillStyle=ink;c.beginPath();c.roundRect(x-26,y-13,52,26,8);c.fill()
      c.font='900 16px system-ui';c.fillStyle=cream;c.textAlign='center'
      c.fillText(e.draft.rot*15+'°',x,y+5)
    }
    if(state.touch&&focus) lens(pos(state.touch),focus,b.width,b.height)
    if(e.snap&&focus){
      const {kind}=e.snap,{x,y}=pos(focus)
      const cx=Math.max(46,Math.min(b.width-46,x)),cy=y>48?y-34:y+34
      c.fillStyle=ink;c.beginPath();c.roundRect(cx-42,cy-13,84,26,8);c.fill()
      c.font='bold 14px system-ui';c.fillStyle=cream;c.textAlign='center'
      c.fillText(kind+' ₹'+JOINTS[kind],cx,cy+5)
    }
  }
  clear()
  return {state,clear,render}
}
