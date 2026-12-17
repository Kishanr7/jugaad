import { Container, Sprite, Texture } from 'pixi.js'
import type { Point, WorldName } from '../types'
import { arch } from '../art/arch'
import { market } from '../art/market'
import { veranda } from '../art/veranda'
import { Kiosk } from './kiosk'
import { toran } from '../art/toran'

// A close layer in front of the tracked view. Low-pass the art once, off the ticker.
function closeup(source:HTMLCanvasElement,width:number,height:number,soft=0){
  const c=document.createElement('canvas')
  c.width=Math.round(width*.63);c.height=Math.round(height*.63)
  const brush=c.getContext('2d')!
  brush.imageSmoothingQuality='high'
  if(soft)brush.filter=`blur(${soft}px)`
  brush.drawImage(source,0,0,c.width,c.height)
  const s=new Sprite(Texture.from(c))
  s.width=width;s.height=height
  return s
}
export class Foreground extends Container {
  private edges?:Sprite[]
  private stall?:Sprite
  private kiosk?:Kiosk
  private near?:[Sprite,Sprite][]
  private garland?:[Sprite,Sprite]
  private pass(x:number,y:number,t:number,shift:number){
    if(t>=1||y<0)return
    if(!this.garland){
      const petals=toran()
      this.garland=[this.addChild(closeup(petals,820,154)),this.addChild(closeup(petals,820,154,2.5))]
    }
    const scale=1.63+1.83*t,blur=Math.min(1,t*t*2.7)
    const sweep=-x*1.25-shift*3.1
    for(let i=0;i<2;i++){
      const s=this.garland[i]
      s.visible=true
      s.alpha=(i?blur:Math.min(1,2-2*blur))*Math.min(1,y/37)
      s.scale.set(820*scale/s.texture.width,154*scale/s.texture.height)
      s.position.set(600-410*scale+sweep,141-145*scale-198*t**5)
    }
  }
  private door(x:number,y:number,t:number){
    // As the lens leaves the veranda its glass lanterns slip out of focus.
    if(!this.near){
      const art=veranda()
      const sharp=closeup(art,326,730).texture,soft=closeup(art,326,730,3.4).texture
      this.near=[0,1].map(()=>[this.addChild(new Sprite(sharp)),this.addChild(new Sprite(soft))])
    }
    const k=1+.92*t, blur=Math.min(1,t*t*2.4)
    this.near.forEach((pair,i)=>{
      const sign=i?-1:1
      const inset=19+145*t+200*t*t+Math.max(-57,Math.min(57,x*.27))*sign
      for(let j=0;j<2;j++){
        const s=pair[j]
        s.alpha=j?blur:Math.min(1,2-2*blur)
        s.visible=s.alpha>.01
        if(!s.visible)continue
        s.scale.set(sign*k*326/s.texture.width,k*730/s.texture.height)
        s.position.set(1200*i-sign*inset*k,300-(i?332:372)*k-y*.53)
      }
    })
  }
  show(world:WorldName,offset:Point,zoom:number,active:boolean,step:number,shift:number,time:number){
    this.visible=active&&world!=='Rasoi'
    if(!this.visible)return
    const x=(600-offset.x)/zoom-600
    const t=Math.min(1,Math.max(0,(zoom-1)/.73))
    this.alpha=Math.min(1,t*40)
    if(this.stall)this.stall.visible=false
    if(this.kiosk)this.kiosk.visible=false
    if(this.garland)for(const s of this.garland)s.visible=false
    if(this.edges)for(const s of this.edges)s.visible=false
    if(world==='Gali'){
      const s=this.stall??=this.addChild(closeup(market(),1560,130))
      s.visible=true;s.scale.set(1560*zoom/s.texture.width,130*zoom/s.texture.height)
      s.position.set(offset.x+(-180-x*.92-.65*shift)*zoom,offset.y+481*zoom)
      const kiosk=this.kiosk??=this.addChild(new Kiosk())
      kiosk.visible=true
      kiosk.show(offset,zoom,step,shift)
    }else{
      if(!this.edges){
        const left=this.addChild(closeup(arch(),286,236))
        const right=this.addChild(new Sprite(left.texture))
        right.scale.set(-left.scale.x,left.scale.y)
        this.edges=[left,right]
      }
      const [left,right]=this.edges
      left.visible=right.visible=true
      left.position.set(-133-x*.54,-13+offset.y*.7)
      right.position.set(1333-x*.54,-27+offset.y*.66)
    }
    const y=(300-offset.y)/zoom-300
    const u=world==='Gali'?Math.min(1,time/3.18):t
    this.door(x+shift,y,u)
    if(world==='Gali')this.pass(x,y,u,shift)
  }
}
