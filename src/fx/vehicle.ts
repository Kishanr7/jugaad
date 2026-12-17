import { Container, type Sprite } from 'pixi.js'
import { FLOOR, PARTS } from '../parts'
import type { Frame, Joint, Level, Part, Point } from '../types'
import { earlier } from './contact'
import { bake, cream, ink, sticker } from './paper'

function vehicleArt(){
  const spring=bake(112,28,c=>{
    const line=(path:string,colour:string,size:number)=>{
      c.lineWidth=size;c.strokeStyle=colour;c.stroke(new Path2D(path))
    }
    line('M5 4Q56 34 107 4',ink,8)
    line('M17 14Q56 32 95 14',ink,6)
    line('M17 14Q56 32 95 14','#7d99a0',2)
    line('M5 4Q56 34 107 4','#506678',4)
    line('M7 3Q56 31 105 3','#bbd5c7',1.8)
    for(const x of [4,108]){
      c.fillStyle=ink;c.fillRect(x-4,0,8,10)
      c.fillStyle='#ed9b35';c.fillRect(x-2,1,4,7)
    }
    c.fillStyle=ink;c.fillRect(49,13,14,15)
    c.fillStyle='#c44827';c.fillRect(51,15,10,11)
    c.fillStyle='#ffcb69';c.fillRect(53,16,3,9)
  })
  const rubber=bake(56,15,c=>{
    const pad=new Path2D('M2 2 Q7 12 14 12 H42 Q49 12 54 2')
    c.strokeStyle=cream;c.lineWidth=4;c.stroke(pad)
    c.fillStyle='#363143';c.fill(pad)
    c.strokeStyle='#221822';c.lineWidth=2.4;c.stroke(pad)
    c.strokeStyle='#1c1925'
    c.stroke(new Path2D('M10 4l4 4 M19 5l4 4 M29 5l4 4 M39 4l4 4'))
  })
  const glint=bake(46,46,c=>{
    c.lineWidth=3;c.strokeStyle='#fff4c1'
    c.stroke(new Path2D('M27 5 Q37 7 41 19'))
    c.fillStyle='#fffbe4';c.fill(new Path2D('M36 3 Q37 10 44 11 Q37 12 36 19 Q35 12 28 11 Q35 10 36 3'))
  })
  const dust=bake(28,16,c=>{
    c.fillStyle='#fff0bf';c.strokeStyle='#b67642';c.lineWidth=1.5
    const p=new Path2D('M4 13C-1 12 1 5 7 7C9 0 17 0 19 6C27 4 29 13 22 14Z')
    c.fill(p);c.stroke(p)
  })
  const key=bake(18,30,c=>{
    c.lineWidth=2;c.strokeStyle=ink;c.fillStyle='#ffbd2d'
    const p=new Path2D('M7 12H11V20H15V23H11V25H14V28H7Z')
    c.fill(p);c.stroke(p)
    c.beginPath();c.arc(9,8,6,0,7);c.fill();c.stroke()
    c.fillStyle=ink;c.beginPath();c.arc(9,7,2.7,0,7);c.fill()
    c.strokeStyle=cream;c.stroke(new Path2D('M6 5L8 4'))
  })
  return {spring,rubber,glint,dust,key}
}
type Art=ReturnType<typeof vehicleArt>
const clamp=(n:number,min=0,max=1)=>Math.min(max,Math.max(min,n))

function gap(level:Level,p:Point,r:number){
  let distance=FLOOR-p.y-r
  for(const b of level.platforms){
    const a=(b.rot||0)*Math.PI/12,c=Math.cos(a),s=Math.sin(a)
    const dx=p.x-b.x,dy=p.y-b.y
    const along=Math.max(0,Math.abs(dx*c+dy*s)-b.w/2)
    const above=dx*s-dy*c-b.h/2
    if(above>0 && along<=r) distance=Math.min(distance,Math.hypot(above,along)-r)
  }
  return distance
}

// Sample the same short impulse response when playing forward, paused or scrubbing.
function response(frame:Frame,id:string){
  let x=0,y=0,point=frame.poses[id],prev=earlier(frame,1)?.poses[id]
  const speed=prev?point.x-prev.x:0
  for(let i=0;i<24 && prev;i++){
    const p=earlier(frame,i+2)?.poses[id]
    if(!p) break
    const ax=point.x-2*prev.x+p.x,ay=point.y-2*prev.y+p.y
    if(Math.abs(ax)+Math.abs(ay)>.035){
      const decay=Math.exp(-i*.136)
      x+=ax*decay*Math.sin((i+1)*.34)
      y-=ay*decay*Math.cos(i*.48)
    }
    point=prev;prev=p
  }
  return {speed,kick:clamp(x,-1,1),bounce:clamp(y,-1.4,2.2)}
}

export class Vehicle {
  private art?:Art
  private detail?:Container
  private used=0
  private mark(texture:keyof Art,x:number,y:number,w:number,h:number,angle=0,alpha=1){
    const parent=this.detail!,tex=this.art![texture]
    const s=parent.children[this.used++] as Sprite || sticker(parent,tex,w,h)
    s.visible=true;s.texture=tex;s.width=w;s.height=h
    s.position.set(x,y);s.rotation=angle;s.alpha=alpha
    return s
  }
  sync(level:Level,parts:Part[],joints:Joint[],sprites:Map<string,Sprite>,frame:Frame|undefined,low:boolean,reduced:boolean){
    if(this.detail && !this.detail.destroyed) this.detail.visible=false
    this.used=0
    if(!frame || reduced || joints.length<2) return 0
    for(const beam of parts){
      if(beam.kind!=='plank' && beam.kind!=='bamboo' && beam.kind!=='engine') continue
      let left:Part|undefined,right:Part|undefined,load:Part|undefined
      for(const j of joints){
        const first=j.a===beam.id
        if(!first && j.b!==beam.id) continue
        const id=first?j.b:j.a
        if(j.kind==='nail' && id===level.goal?.target) load=parts.find(p=>p.id===id)
        if(j.kind!=='hinge' || (first?j.bi:j.ai)!==0) continue
        const wheel=parts.find(p=>p.id===id)
        if(!wheel || (wheel.kind!=='tyre' && wheel.kind!=='wheel')) continue
        const pin=first?j.ai:j.bi
        if(pin===1) left=wheel
        if(pin===2) right=wheel
      }
      if(!left || !right) continue
      const body=sprites.get(beam.id)!
      if(!this.detail || this.detail.destroyed){
        this.detail=body.parent!.addChild(new Container())
        this.art??=vehicleArt()
      }
      this.detail.visible=true
      const weight=load?clamp(PARTS[load.kind].mass/15):0
      let bounce=0,kick=0
      for(const wheel of [left,right]){
        const s=sprites.get(wheel.id)!,r=PARTS[wheel.kind].w/2
        const contact=clamp(1-gap(level,s,r)/4)
        const movement=response(frame,wheel.id)
        const speed=clamp(Math.abs(movement.speed)/2)
        const flicker=(1+Math.cos(s.rotation*(r===36?5:10)))/2
        const flex=contact*clamp(.36+weight*.42+movement.bounce*.32+.14*speed*flicker)
        bounce+=movement.bounce+speed*(flicker-.5)*contact
        kick+=movement.kick
        if(contact>.1 && wheel.kind==='tyre'){
          const h=5+9*flex
          this.mark('rubber',s.x,s.y+r-h*.33,26+flex*23,h,0,contact)
        }
        this.mark('glint',s.x,s.y,r===36?46:84,r===36?46:84,0,(.24+.72*flicker)*(.48+.52*speed))
        if(low || speed<.07) continue
        // Each puff starts at a real contact patch, not at the current wheel centre.
        for(let j=0;j<3;j++){
          const age=(frame.step+(wheel===left?0:3)+j*7)%21
          const p=age?earlier(frame,age)?.poses[wheel.id]:s
          if(!p || gap(level,p,r)>1.5) continue
          const f=age/21,sign=Math.sign(movement.speed)
          const size=(9+f*16)*(.7+speed*.55)
          this.mark('dust',p.x-sign*(24+f*19),p.y+r-3-f*(10+speed*7),size,size*.57,-.1*sign,(1-f)*(.4+speed*.37))
        }
      }
      const a=body.rotation,c=Math.cos(a),sn=Math.sin(a)
      if(beam.kind!=='engine'){
        const h=clamp(20-weight*4-3.5*bounce,9,23)
        const d=PARTS[beam.kind].h/2+h/2-2
        this.mark('spring',body.x-sn*d,body.y+c*d,PARTS[beam.kind].w-98,h,a)
      }
      if(load?.kind==='almirah'){
        const cabinet=sprites.get(load.id)!,angle=cabinet.rotation
        const dir=load.flip?-1:1
        const x=cabinet.x+Math.cos(angle)*dir*7-Math.sin(angle)*12
        const y=cabinet.y+Math.sin(angle)*dir*7+Math.cos(angle)*12
        const swing=clamp(kick*.47+bounce*.09+Math.sin(sprites.get(left.id)!.rotation*5)*.08,-.7,.7)
        this.mark('key',x-Math.sin(swing)*7,y+Math.cos(swing)*7,16,28,swing)
      }
      for(let i=this.used;i<this.detail.children.length;i++) this.detail.children[i].visible=false
      break
    }
    return this.used
  }
}
