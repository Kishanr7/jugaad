import { Container, type Sprite, type Texture } from 'pixi.js'
import { FLOOR, PARTS } from '../parts'
import type { Frame, Joint, Kind, Part } from '../types'
import { bake, sticker } from './paper'

function footprint(){
  return bake(120,22,c=>{
    c.translate(60,11);c.scale(60,11)
    const g=c.createRadialGradient(.11,0,0,0,0,1)
    g.addColorStop(0,'#200f1efa');g.addColorStop(.36,'#35182bd4')
    g.addColorStop(.75,'#5524365e');g.addColorStop(1,'#69283500')
    c.fillStyle=g;c.fillRect(-1,-1,2,2)
  })
}

export class StreetShade extends Container {
  private cast=this.addChild(new Container())
  private patches=this.addChild(new Container())
  private ink?:Texture
  private kinds=new Map<string,Kind>()
  private axles=new Map<string,number>()
  private mounted=new Set<string>()
  private used=0

  constructor(){
    super()
    // Project the live silhouettes onto the road. At y=FLOOR the skew
    // cancels the translation, so even a rotating wheel touches its cast.
    const reach=.62,rise=.16
    this.cast.skew.x=Math.atan2(reach,rise)
    this.cast.scale.y=Math.hypot(reach,rise)
    this.cast.position.set(-FLOOR*reach,FLOOR*(1-rise))
  }

  private patch(x:number,w:number,h:number,alpha:number){
    if(alpha<=0)return
    const s=this.patches.children[this.used++] as Sprite || sticker(this.patches,this.ink??=footprint(),w,h)
    s.visible=true;s.width=w;s.height=h
    s.position.set(x-2,FLOOR-1);s.alpha=alpha
  }

  sync(list:Part[],sprites:Map<string,Sprite>,frame?:Frame,joints:Joint[]=[]){
    const {kinds,axles,mounted}=this
    kinds.clear();axles.clear();mounted.clear()
    for(const p of list)kinds.set(p.id,p.kind)
    // A cart has a wheel hub on either end of the same beam.
    for(const j of joints){
      if(j.kind!=='hinge' || (j.ai!==0 && j.bi!==0))continue
      const beam=j.ai===0?j.b:j.a,pin=j.ai===0?j.bi:j.ai
      const kind=kinds.get(beam),wheel=kinds.get(beam===j.a?j.b:j.a)
      if(kind!=='plank' && kind!=='bamboo' && kind!=='engine')continue
      if((wheel!=='tyre' && wheel!=='wheel') || (pin!==1 && pin!==2))continue
      axles.set(beam,(axles.get(beam)??0)|pin)
    }
    for(const j of joints){
      if(j.kind!=='hinge' && j.kind!=='nail')continue
      if(axles.get(j.a)===3 || axles.get(j.b)===3){
        mounted.add(j.a);mounted.add(j.b)
      }
    }
    let n=0
    this.used=0
    for(const p of list){
      if(p.kind!=='goat' && !mounted.has(p.id))continue
      const obj=sprites.get(p.id)!
      const {w,h}=PARTS[p.kind],altitude=FLOOR-obj.y
      if(altitude>235 || altitude<0)continue
      const s=this.cast.children[n++] as Sprite || sticker(this.cast,obj.texture,w+20,h+20)
      s.visible=true;s.texture=obj.texture;s.tint=0x31192d
      s.position.copyFrom(obj);s.scale.copyFrom(obj.scale);s.rotation=obj.rotation
      s.alpha=(frame ? .39 : .31)*Math.min(1,(235-altitude)/95)
      const touch=Math.max(0,1-Math.max(0,altitude-h/2)/18)
      if(p.kind==='goat'){
        this.patch(obj.x-28,33,9,.87*touch)
        this.patch(obj.x+28,33,9,.87*touch)
      }else if(p.kind==='tyre' || p.kind==='wheel'){
        this.patch(obj.x,w*.89,11,.9*touch)
      }else if(axles.get(p.id)===3){
        this.patch(obj.x-8,w+54,24,.45*Math.max(0,1-altitude/115))
      }
    }
    for(let i=n;i<this.cast.children.length;i++)this.cast.children[i].visible=false
    for(let i=this.used;i<this.patches.children.length;i++)this.patches.children[i].visible=false
  }
}
