import { Container, Sprite } from 'pixi.js'
import { FLOOR, PARTS } from '../parts'
import type { Level, Part, Point } from '../types'
import { bake, sticker } from './paper'
import { screenShift, type Framing, type Vec } from '../models/framing'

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
  private back?:Sprite
  private middle?:Sprite
  private sunset=false
  // Screen edges of the Chhat parapet and side walls that take the sunset
  // silhouettes, with a point on each wall so they follow the puzzle's framing.
  private walls={parapet:393,leftX:236,leftY:143,rightX:984,rightY:171}
  mount(l:Level,back?:Sprite,middle?:Sprite,framing?:Framing){
    this.back=back;this.middle=middle
    this.sunset=l.world==='Chhat'
    const at=(p:Vec)=>framing?screenShift(framing,p):[0,0]
    const [,py]=at([600,441,205]),[lx,ly]=at([168,131,150]),[rx,ry]=at([1080,162.5,200])
    this.walls={parapet:393+py,leftX:236+lx,leftY:143+ly,rightX:984+rx,rightY:171+ry}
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
  reset(){
    if(!this.back||!this.middle)return
    this.back.position.set(600,300);this.back.width=1248;this.back.height=620
    this.middle.position.set(600,300);this.middle.width=1226;this.middle.height=614
  }
  sync(parts:Part[],sprites:Map<string,Sprite>,offset:Point,zoom:number,reduced:boolean,low:boolean){
    const cargo=this.cargo&&sprites.get(this.cargo.id)
    const dx=cargo?cargo.x-this.cargo!.x:0,dy=cargo?cargo.y-this.cargo!.y:0
    const x=reduced?0:clamp(dx*.035-offset.x*.014/zoom,22)
    const y=reduced?0:clamp(dy*.019-offset.y*.01/zoom,9)
    // A slow frame can freeze a cached full view, never a moving camera.
    if(this.back&&this.middle&&(!low||zoom!==1)){
      // Let the two distant sheets travel a shorter distance than the stage.
      const cx=(600-offset.x)/zoom-600,cy=(300-offset.y)/zoom-300
      const plane=(s:Sprite,depth:number,w:number,h:number,k:number)=>{
        const f=reduced?0:depth
        const scale=1-f*(1-1/zoom)
        s.width=w*scale;s.height=h*scale
        s.position.set(600+cx*f+x*k*scale,300+cy*f+y*k*scale)
      }
      plane(this.back,this.sunset?.23:.57,1248,620,this.sunset?.1:1)
      plane(this.middle,.3,1226,614,.49)
    }
    const texture=this.shadow??=occlusion()
    let used=0
    for(const p of parts){
      const obj=sprites.get(p.id)!
      const {w,h}=PARTS[p.kind]
      if(this.sunset&&!low){
        // Let the setting sun throw silhouettes onto the parapet and two side walls.
        const k=this.walls
        const wall=Math.max(obj.y-k.parapet,Math.min(k.leftX-obj.x,obj.y-k.leftY),Math.min(obj.x-k.rightX,obj.y-k.rightY))
        if(wall>0){
          const cast=this.layer.children[used++] as Sprite || sticker(this.layer,obj.texture,w+20,h+20)
          cast.visible=true;cast.texture=obj.texture;cast.tint=0x321333
          cast.scale.copyFrom(obj.scale);cast.rotation=obj.rotation
          cast.position.set(obj.x+clamp((obj.x-758)*.026,16),obj.y+9)
          cast.alpha=.33*Math.min(1,wall/55)
        }
      }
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
      shade.visible=true;shade.texture=texture;shade.tint=0xffffff;shade.rotation=angle
      shade.position.set(x+c*along-s*3,y+s*along+c*3)
      shade.width=width;shade.height=Math.min(28,12+width*.065+distance*.05)
      shade.alpha=(1-distance/106)**1.5*(p.kind==='tyre'||p.kind==='wheel'||p.kind==='goat'?1:.8)
      if(used>=(low?32:96)) break
    }
    for(let i=used;i<this.layer.children.length;i++) this.layer.children[i].visible=false
  }
}
