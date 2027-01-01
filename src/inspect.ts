import {fixtureName,jointName,joints,objective,pieceTip,seconds} from './guide'
import type {Editor} from './editor'
import type {Stage} from './stage'
import { PARTS, JOINTS } from './parts'
import type {Kind} from './types'
import {copy} from './views'
import {jointVerb,verb,verbFor} from './verbs'
import {JOIN_RULE} from './joins'
import {partArt} from './art'
import {actsAllowed,playScene} from './acts'
import './guide.css'

type Note={id:string;heading:string;detail:string;tag?:string;kind?:Kind;verb?:string;anchor:DOMRect;scene?:boolean}
export function inspector(e:Editor,stage:Stage,signal:AbortSignal,active:()=>boolean){
  const root=document.getElementById('root')!,tray=document.getElementById('tray')!,l=e.level
  const note=document.createElement('div')
  note.id='piece-tip';note.setAttribute('role','tooltip');note.hidden=true;root.append(note)
  let endScene:(()=>void)|undefined
  const calm=matchMedia('(prefers-reduced-motion: reduce)')
  let pending=0,key='',held=false,lastSeen=-Infinity
  const hide=()=>{
    if(!note.hidden)lastSeen=performance.now()
    clearTimeout(pending);key='';note.hidden=true;held=false
    endScene?.();endScene=undefined
  }
  function show(item:Note){
    if(!active()||e.draft||e.start)return hide()
    const title=document.createElement('strong'),words=document.createElement('p')
    title.textContent=item.heading;words.textContent=item.detail
    note.replaceChildren(title,words)
    if(item.verb){
      // Round ten: the tray card's verb, so the side tray on a phone can show it here too.
      const job=document.createElement('em')
      job.className='verb';job.textContent=item.verb;title.after(job)
    }
    if(item.kind){
      const kind=item.kind,art=partArt(kind),img=copy(art)
      note.prepend(img)
      if(item.scene){
        // The card's scene, every time. The part's own picture is there before it and comes back after it.
        img.className='scene'
        const still=calm.matches
        endScene=playScene(img,kind,l.world,still,()=>!note.hidden&&active(),played=>{
          if(played)root.dispatchEvent(new CustomEvent('part-met',{detail:kind}))
          if(played&&still)return
          img.width=art.width;img.height=art.height
          img.getContext('2d')!.drawImage(art,0,0)
        })
      }
    }
    if(item.tag){
      const tag=document.createElement('b')
      tag.textContent=item.tag;note.append(tag)
    }
    note.classList.toggle('instant',performance.now()-lastSeen<360)
    note.hidden=false
    const a=item.anchor,w=note.offsetWidth,h=note.offsetHeight
    const clamp=(v:number,max:number)=>Math.min(max-9,Math.max(9,v))
    let x=a.left+(a.width-w)/2,y=a.top-h-16
    if(a.left>innerWidth*.78 && a.right>innerWidth-65){
      x=a.left-w-15;y=a.top+(a.height-h)/2
    }else if(y<9)y=a.bottom+16
    note.style.left=clamp(x,innerWidth-w)+'px'
    note.style.top=clamp(y,innerHeight-h)+'px'
  }
  function cardTip(card:HTMLElement):Note{
    const kind=card.dataset.kind as Kind,p=PARTS[kind]
    // A part that acts differently here, such as a fan with no power, keeps its still picture.
    return {id:'tray-'+kind,kind,verb:verbFor(kind,l),scene:actsAllowed&&verbFor(kind,l)===verb[kind],heading:p.name+' · ₹'+p.price,detail:pieceTip(kind,l),
      tag:p.mass+' kg · '+(e.canAdd(kind)||(e.slotted?'Drag onto a dashed spot':'Drag to place · Nail +₹'+JOINTS.nail)),anchor:card.getBoundingClientRect()}
  }
  function find(ev:PointerEvent):Note|undefined{
    const el=ev.target as HTMLElement
    const card=el.closest<HTMLElement>('[data-kind]')
    if(card)return cardTip(card)
    if(el!==stage.canvas)return
    const x=ev.clientX,y=ev.clientY,point=stage.point({x,y}),pad=(ev.pointerType==='touch'?17:8)/stage.factor
    const anchor=new DOMRect(x-12,y-12,24,24)
    const pin=e.nearest(e.points.map((p,i)=>({...p,i})),point,pad)
    if(pin){
      const {kind}=e.build.joints[pin.i]
      // A slot board makes its joins itself, so there is nothing to tap or change.
      return {id:'pin'+pin.i,heading:jointName(kind),verb:jointVerb[kind],detail:joints[kind],tag:e.slotted?'Made by its spot':JOIN_RULE,anchor}
    }
    const p=e.hit(point,pad,true),goal=l.goal
    if(p){
      const info=PARTS[p.kind],fixture=l.fixtures.find(f=>f.id===p.id)
      const post=!!fixture&&fixtureName(fixture,l)==='Post'
      const tag=fixture?.fixed?(e.slotted?'Fixed in place':'Fixed in place · use as an anchor'):p.id===goal?.target?'Cargo · '+info.mass+' kg':info.mass+' kg'
      const detail=p.id===goal?.target?objective(l):post?'A fixed post. It never moves, and a spot can pin a part to it.':pieceTip(p.kind,l)
      return {id:'part-'+p.id,heading:fixture?fixtureName(fixture,l):info.name,kind:p.kind,verb:fixture?.fixed?undefined:verbFor(p.kind,l),tag,anchor,detail}
    }
    if(goal && Math.abs(point.x-goal.x)<=goal.w/2 && Math.abs(point.y-goal.y)<=goal.h/2){
      return {id:'goal',heading:'Goal · '+(seconds(l.limit))+' s',detail:objective(l),anchor}
    }
  }
  function inspect(ev:PointerEvent,touch=false){
    if(!active()||e.start||e.draft)return hide()
    const item=find(ev)
    if(!item)return hide()
    if(item.id===key)return
    hide();key=item.id
    pending=window.setTimeout(()=>{
      show(item)
      held=touch&&!note.hidden
    },touch?420:performance.now()-lastSeen<360?0:ev.target===stage.canvas?300:180)
  }
  root.addEventListener('pointerleave',ev=>{if(ev.pointerType==='mouse')hide()},{signal})
  root.addEventListener('contextmenu',ev=>{
    if(ev.target===stage.canvas||tray.contains(ev.target as Node))ev.preventDefault()
  },{signal})
  root.addEventListener('focusin',ev=>{
    const card=(ev.target as HTMLElement).closest<HTMLElement>('[data-kind]')
    if(card?.matches(':focus-visible')){hide();show(cardTip(card))}
  },{signal})
  root.addEventListener('focusout',hide,{signal})
  tray.addEventListener('scroll',hide,{signal})
  window.addEventListener('resize',hide,{signal})
  window.addEventListener('blur',hide,{signal})
  window.addEventListener('keydown',ev=>{if(ev.key!=='Tab')hide()},{signal})
  signal.addEventListener('abort',()=>{hide();note.remove()},{once:true})
  return {hide,inspect,consumed(){
    if(!held){hide();return false}
    held=false
    pending=window.setTimeout(hide,5500)
    return true
  }}
}
