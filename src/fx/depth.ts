import { Container, Sprite } from 'pixi.js'
import { FLOOR, PARTS } from '../parts'
import type { Level, Part, Point } from '../types'
import { bake, sticker } from './paper'

type Surface=Point & {angle:number; c:number; s:number; half:number}
const round=new Set(['tyre','wheel','marble','ladoo'])
const clamp=(n:number,limit:number)=>Math.min(limit,Math.max(-limit,n))

function occlusion(){
  return bake(152,36,c=>{
    c.translate(76,18)
    c.scale(76,18)
    const shade=c.createRadialGradient(.22,0,0,0,0,1)
    shade.addColorStop(0,'#452034ed')
    shade.addColorStop(.47,'#582433b0')
    shade.addColorStop(.79,'#70213855')
    shade.addColorStop(1,'#70213800')
    c.fillStyle=shade;c.fillRect(-1,-1,2,2)
  })
}

export class Depth {
  readonly layer=new Container()
  private ground:Surface[]=[]
  private shadow?:ReturnType<typeof occlusion>
  private cargo?:Part
  private back!:Sprite
  private middle!:Sprite
  mount(l:Level,back:Sprite,middle:Sprite){
    this.back=back;this.middle=middle
    this.cargo=l.fixtures.find(p=>p.id===l.goal?.target)
    this.ground=[{x:600,y:FLOOR,c:1,s:0,half:600,angle:0}]
    for(const p of l.platforms){
      let angle=(p.rot||0)*Math.PI/12
      if(Math.cos(angle)<0) angle-=Math.PI
      const c=Math.cos(angle),s=Math.sin(angle)
      if(c<.38) continue
      this.ground.push({x:p.x+s*p.h/2,y:p.y-c*p.h/2,c,s,half:p.w/2,angle})
    }
  }
  sync(parts:Part[],sprites:Map<string,Sprite>,offset:Point,zoom:number,reduced:boolean,low:boolean){
    const cargo=this.cargo&&sprites.get(this.cargo.id)
    const dx=cargo?cargo.x-this.cargo!.x:0,dy=cargo?cargo.y-this.cargo!.y:0
    const x=reduced?0:clamp(dx*.035-offset.x*.014/zoom,22)
    const y=reduced?0:clamp(dy*.019-offset.y*.01/zoom,9)
    this.back.position.set(600+x,300+y)
    this.middle.position.set(600+.49*x,300+.54*y)
    const texture=this.shadow??=occlusion()
    let used=0
    for(const p of parts){
      const obj=sprites.get(p.id)!
      const {w,h}=PARTS[p.kind]
      const disc=round.has(p.kind)
      let distance=106,width=0,along=0,plane:Surface|undefined
      for(const surface of this.ground){
        const {x,y,c,s,half,angle}=surface
        const n=(y-obj.y)*c-(x-obj.x)*s
        if(n<0 || n>distance+(w+h)*.5) continue
        const d=(obj.x-x)*c+(obj.y-y)*s
        if(Math.abs(d)>half+(w+h)*.36) continue
        const a=disc?1:Math.abs(Math.cos(obj.rotation-angle))
        const b=disc?0:Math.abs(Math.sin(obj.rotation-angle))
        const gap=n-(w*b+h*a)*.5
        if(gap< -10 || gap>=distance) continue
        const spread=(w*a+h*b)*(disc?1.12:1.24)+18
        const centre=d-5-Math.max(0,gap)*.29
        const left=Math.max(-half,centre-spread/2),right=Math.min(half,centre+spread/2)
        if(right-left<9) continue
        distance=Math.max(0,gap);plane=surface;along=(left+right)*.5;width=right-left
      }
      if(!plane) continue
      const {x,y,c,s,angle}=plane
      const shade=this.layer.children[used++] as Sprite || sticker(this.layer,texture,1,1)
      shade.visible=true;shade.rotation=angle
      shade.position.set(x+c*along-s*3,y+s*along+c*3)
      shade.width=width;shade.height=Math.min(26,12+width*.065+distance*.05)
      shade.alpha=(1-distance/106)**1.5*.77
      if(used>=(low?32:96)) break
    }
    for(let i=used;i<this.layer.children.length;i++) this.layer.children[i].visible=false
  }
}
