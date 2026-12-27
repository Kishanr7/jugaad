import { Container, Texture, type Sprite } from 'pixi.js'
import { partArt } from '../art'
import { PARTS } from '../parts'
import type { Box } from '../slots'
import type { Frame, Goal, Part, Point } from '../types'
import { bake, cream, ink, sticker, teal } from './paper'
import { cargoPointer, destinationLayout, keepsSign, landed, signKind, tickPosition } from './goalBadge'
import { drawPlace, drawSpot, placeBounds, spotFor } from '../art/places'
import { holdShare } from './hold'

const badges=new Map<string,Texture>()
const gold='#ffbd25'
// Radius of the start ring inside its 128 px texture.
const RING=50

// A little enamel sign, with space below the point for a hold-time gauge.
function sign(kind:Goal['kind']|'done'){
  const cached=badges.get(kind)
  if(cached) return cached
  const texture=bake(100,70,c=>{
    c.translate(50,33)
    const paint=(d:string,fill:string,width=3,color=ink)=>{
      const p=new Path2D(d)
      if(fill){c.fillStyle=fill;c.fill(p)}
      if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke(p)}
    }
    const panel='M-30 -20 Q-25 -20 -24 -26 L24 -26 Q24 -20 30 -20 V13 Q24 13 24 19 H10 L0 29 -10 19 H-24 Q-24 13 -30 13Z'
    c.translate(1,3);paint(panel,ink,8,cream);c.translate(-1,-3)
    paint(panel,cream,8,cream);paint(panel,kind==='done'?teal:gold,4)
    paint('M-21 -20 H21 M-24 -16 V3','',2,'#fff398')
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      paint('M36 -11L43 -17L46 -13L37 -8Z M37 -2L46 -2L46 2L37 1Z',gold,2)
      c.restore()
    }
    if(kind==='done') paint('M-14 -4L-4 6L14 -13','',7,cream)
    else if(kind==='bell'){
      paint('M-15 5C-6 -2 -15 -15 0 -15C15 -15 6 -2 15 5Z','#e35a29')
      paint('M-2 10H2M0 -18V-15','',4)
      paint('M-6 -4Q-6 -10 -3 -10','',2,cream)
    }else if(kind==='switch'){
      paint('M-11 1V-9Q-11 -12 -8 -12H8Q11 -12 11 -9V1Z','#ee4226')
      paint('M-16 2H16V8H-16Z',cream)
    }else if(kind==='hold' || kind==='timed'){
      c.beginPath();c.arc(0,-2,13,0,7)
      c.fillStyle=cream;c.fill();c.lineWidth=3;c.strokeStyle=ink;c.stroke()
      paint('M-3 -18H3 M0 -10V-2L6 2','',4)
    }else{
      paint('M-12 -16V11 M-16 11H-8','',4)
      paint('M-11 -16L15 -14L12 -5L15 3L-11 1Z',cream)
      paint('M-11 -16L-2 -15V-7H-11Z M6 -15L15 -14L12 -5H6Z M-2 -7L6 -6V2H-2Z','#de3d1f',0)
    }
  })
  badges.set(kind,texture)
  return texture
}

// The spot: a quiet mint wash with a dashed edge inside the destination drawing.
function gate(g:Goal,open=false){
  const {w,h}=g
  return bake(w+20,h+20,c=>{c.translate(10,10);drawSpot(c,w,h,open)})
}

// The destination drawn around the spot: decoration only, baked once per layout.
const places=new Map<string,Texture>()
function destination(parent:Container,g:Goal,cargoHeight:number){
  if(!g.place)return undefined
  const spot=spotFor(g,cargoHeight), b=placeBounds(g.place,spot)
  const key=JSON.stringify([g.place,spot])
  if(!places.has(key))places.set(key,bake(b.r-b.l,b.b-b.t,c=>{c.translate(-b.l,-b.t);drawPlace(c,g.place!,spot)}))
  return sticker(parent,places.get(key)!,b.r-b.l,b.b-b.t,g.x+(b.l+b.r)/2,g.y+(b.t+b.b)/2)
}
const SIGN=.8

export class GoalSign {
  private static gates=new Map<string,Texture>()
  private badge:Sprite
  private place?:Sprite
  private zone:Sprite
  private rim:Sprite
  private stencil:Sprite
  private ring:Sprite
  private here:Sprite
  private hereY:number
  private ringSize:number
  private fill?:Sprite
  private top:number
  private rest:Point
  private art:ReturnType<typeof destinationLayout>['art']
  private won=false
  private finishedAt=0
  constructor(parent:Container,private g:Goal,part:Part,levelId:string,spots:readonly Box[]=[]){
    const {x,y,w,h}=g
    this.place=destination(parent,g,PARTS[part.kind].h)
    const key=[w,h].join('/')
    if(!GoalSign.gates.has(key)) GoalSign.gates.set(key,gate(g))
    this.zone=sticker(parent,GoalSign.gates.get(key)!,w+20,h+20,x,y)
    if(!GoalSign.gates.has(key+'rim'))GoalSign.gates.set(key+'rim',gate(g,true))
    this.rim=sticker(parent,GoalSign.gates.get(key+'rim')!,w+20,h+20,x,y)
    const a=PARTS[part.kind]
    const k=Math.min((w-23)/a.w,(h-19)/a.h,1.2)
    this.stencil=sticker(parent,Texture.from(partArt(part.kind)),(a.w+20)*k,(a.h+20)*k,x,y)
    const {art,badge,gauge}=destinationLayout(levelId,g,a.h)
    this.art=art
    this.top=badge.y
    this.rest=badge
    this.badge=sticker(parent,sign(signKind(g)),100*SIGN,70*SIGN,badge.x,badge.y)
    this.badge.visible=keepsSign(g)
    if((g.holdSteps??1)>1){
      sticker(parent,Texture.WHITE,76,10,gauge.x,gauge.y).tint=ink
      this.fill=sticker(parent,Texture.WHITE,0,6,gauge.x-36,gauge.y)
      this.fill.anchor.x=0
      this.fill.tint=0xffc326
    }
    // The cargo's start: a marigold ring with a pointer tab, like the goal's enamel sign, not a sunburst.
    const pointer=cargoPointer(part,g,art,spots)
    if(!badges.has('ring')) badges.set('ring',bake(128,128,c=>{
      c.translate(64,64)
      const circle=()=>{c.beginPath();c.arc(0,0,RING,0,Math.PI*2)}
      circle();c.lineWidth=13;c.strokeStyle=ink;c.stroke()
      circle();c.lineWidth=8;c.strokeStyle=gold;c.stroke()
      c.setLineDash([9,7]);circle();c.lineWidth=2;c.strokeStyle=cream;c.stroke();c.setLineDash([])
    }))
    if(!badges.has('pointer')) badges.set('pointer',bake(44,48,c=>{
      const tab=new Path2D('M8 4H36Q40 4 40 8V24Q40 28 36 28H29L22 41 15 28H8Q4 28 4 24V8Q4 4 8 4Z')
      c.translate(3,4);c.fillStyle=ink;c.fill(tab);c.translate(-3,-4)
      c.fillStyle=gold;c.fill(tab);c.lineWidth=3;c.strokeStyle=ink;c.stroke(tab)
      c.stroke(new Path2D('M15 12L22 19L29 12'))
    }))
    const size=this.ringSize=Math.min(210,pointer.radius*2*64/RING)
    this.ring=sticker(parent,badges.get('ring')!,size,size,part.x,part.y)
    this.hereY=pointer.y
    this.here=sticker(parent,badges.get('pointer')!,44,48,pointer.x,this.hereY)
    this.here.rotation=pointer.rotation
  }
  sync(frame?:Frame,zoom=1,items:readonly Part[]=[]){
    this.ring.visible=this.here.visible=!frame
    const p=frame?.poses[this.g.target]
    const gap=p?Math.max(Math.abs(p.x-this.g.x)-this.g.w/2,Math.abs(p.y-this.g.y)-this.g.h/2):120
    const near=Math.max(0,Math.min(1,1-gap/55))
    this.rim.visible=!!frame
    this.rim.alpha=.78+.22*near
    this.zone.alpha=!frame ? 1 : frame.held ? .66 : .06+.3*near
    this.stencil.alpha=frame?0:.32
    const size=frame?Math.max(.45,1/zoom):1
    this.badge.width=100*SIGN*size;this.badge.height=70*SIGN*size
    // Round thirteen: the same share as the ring round the cargo (fx/hold.ts).
    if(this.fill) this.fill.width=72*holdShare(frame?.held||0,this.g.holdSteps)
    const won=frame?.status==='success'
    if(won!==this.won){
      this.won=won
      this.finishedAt=performance.now()
      this.badge.texture=sign(won?'done':signKind(this.g))
      // Signless goals still show the tick when they are won.
      this.badge.visible=won||keepsSign(this.g)
      const at=won&&!keepsSign(this.g)?tickPosition(this.rest,this.art,landed(items,frame!)):this.rest
      this.badge.x=at.x;this.badge.y=this.top=at.y
    }
  }
  emphasis(strength:number){
    if(this.place)this.place.alpha=strength
    this.rim.alpha*=strength
    this.badge.alpha=strength
    this.zone.alpha*=strength
  }
  animate(now:number,still:boolean){
    const pulse=still?0:Math.sin(now*.0039)
    const bounce=this.won&&!still?Math.max(0,1-(now-this.finishedAt)/400):0
    this.badge.y=this.top+3*pulse-12*Math.sin(Math.PI*bounce)
    this.badge.rotation=pulse*.04
    this.ring.width=this.ring.height=this.ringSize*(1+.04*pulse)
    this.here.y=this.hereY+3*pulse
  }
}
