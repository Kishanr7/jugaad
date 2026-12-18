import { Container, Texture, type Sprite } from 'pixi.js'
import { partArt } from '../art'
import { PARTS } from '../parts'
import type { Frame, Goal, Part } from '../types'
import { bake, cream, ink, sticker, teal } from './paper'

const badges=new Map<string,Texture>()
const gold='#ffbd25'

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

function gate(g:Goal,open=false){
  const {w,h}=g
  return bake(w+20,h+20,c=>{
    c.translate(10,10)
    const edge=new Path2D()
    edge.roundRect(0,0,w,h,9)
    // A fine chalk outline leaves the scene and the approaching cargo visible.
    if(open){
      c.strokeStyle='#183439ba';c.lineWidth=4;c.stroke(edge)
      c.strokeStyle='#7cfed8';c.lineWidth=2.5;c.setLineDash([8,7]);c.stroke(edge);c.setLineDash([])
      for(const x of [0,w])for(const y of [0,h]){
        c.save();c.translate(x,y);c.scale(x?-1:1,y?-1:1)
        const corner=new Path2D('M0 19V7Q0 0 7 0H19')
        c.strokeStyle=teal;c.lineWidth=8;c.stroke(corner)
        c.strokeStyle=cream;c.lineWidth=3.5;c.stroke(corner)
        c.restore()
      }
      return
    }
    const wash=c.createLinearGradient(0,0,0,h)
    wash.addColorStop(0,'#e7ffdcaa');wash.addColorStop(.68,'#73ebcd83');wash.addColorStop(1,'#19b795da')
    c.fillStyle=wash;c.fill(edge)
    c.strokeStyle=cream;c.lineWidth=10;c.stroke(edge)
    c.strokeStyle=teal;c.lineWidth=5;c.setLineDash([11,10]);c.stroke(edge);c.setLineDash([])
    for(const x of [5,w-5]) for(const y of [5,h-5]){
      c.beginPath();c.arc(x,y,5,0,7);c.lineWidth=2.5;c.strokeStyle=ink;c.stroke()
      c.fillStyle=gold;c.fill()
    }
  })
}

export class GoalSign {
  private static gates=new Map<string,Texture>()
  private badge:Sprite
  private zone:Sprite
  private rim:Sprite
  private stencil:Sprite
  private rays:Sprite
  private fill?:Sprite
  private top:number
  private won=false
  private finishedAt=0
  constructor(parent:Container,private g:Goal,part:Part){
    const {x,y,w,h,kind}=g
    const key=[w,h].join('/')
    if(!GoalSign.gates.has(key)) GoalSign.gates.set(key,gate(g))
    this.zone=sticker(parent,GoalSign.gates.get(key)!,w+20,h+20,x,y)
    if(!GoalSign.gates.has(key+'rim'))GoalSign.gates.set(key+'rim',gate(g,true))
    this.rim=sticker(parent,GoalSign.gates.get(key+'rim')!,w+20,h+20,x,y)
    const a=PARTS[part.kind]
    const k=Math.min((w-23)/a.w,(h-19)/a.h,1.2)
    this.stencil=sticker(parent,Texture.from(partArt(part.kind)),(a.w+20)*k,(a.h+20)*k,x,y)
    this.top=Math.max(35,y-h/2-35)
    this.badge=sticker(parent,sign(kind),100,70,x,this.top)
    if(g.holdSteps){
      sticker(parent,Texture.WHITE,76,10,x,y-h/2).tint=ink
      this.fill=sticker(parent,Texture.WHITE,0,6,x-36,y-h/2)
      this.fill.anchor.x=0
      this.fill.tint=0xffc326
    }
    const r=Math.hypot(a.w,a.h)*.45+8
    if(!badges.has('rays')) badges.set('rays',bake(128,128,c=>{
      c.translate(64,64)
      for(let i=0;i<8;i++){
        c.rotate(Math.PI/4)
        const ray=new Path2D('M-2 -42 L-4 -57 L4 -57 L2 -42Z')
        c.lineWidth=7;c.strokeStyle=cream;c.stroke(ray)
        c.lineWidth=3;c.strokeStyle=ink;c.stroke(ray);c.fillStyle=gold;c.fill(ray)
      }
    }))
    const size=Math.min(210,r*3.05)
    this.rays=sticker(parent,badges.get('rays')!,size,size,part.x,part.y)
  }
  sync(frame?:Frame,zoom=1){
    this.rays.visible=!frame
    const p=frame?.poses[this.g.target]
    const gap=p?Math.max(Math.abs(p.x-this.g.x)-this.g.w/2,Math.abs(p.y-this.g.y)-this.g.h/2):120
    const near=Math.max(0,Math.min(1,1-gap/55))
    this.rim.visible=!!frame
    this.rim.alpha=.78+.22*near
    this.zone.alpha=!frame ? 1 : frame.held ? .66 : .06+.3*near
    this.stencil.alpha=frame?0:.42
    const size=frame?Math.max(.45,1/zoom):1
    this.badge.width=100*size;this.badge.height=70*size
    if(this.fill) this.fill.width=72*Math.min(1,(frame?.held||0)/this.g.holdSteps!)
    const won=frame?.status==='success'
    if(won!==this.won){
      this.won=won
      this.finishedAt=performance.now()
      this.badge.texture=sign(won?'done':this.g.kind)
    }
  }
  emphasis(strength:number){
    this.rim.alpha*=strength
    this.badge.alpha=strength
    this.zone.alpha*=strength
  }
  animate(now:number,still:boolean){
    const pulse=still?0:Math.sin(now*.0039)
    const bounce=this.won&&!still?Math.max(0,1-(now-this.finishedAt)/400):0
    this.badge.y=this.top+3*pulse-12*Math.sin(Math.PI*bounce)
    this.badge.rotation=pulse*.04
    this.rays.rotation=pulse*.11
    this.rays.alpha=.87+pulse*.13
  }
}
