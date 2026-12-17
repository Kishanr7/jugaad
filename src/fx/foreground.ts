import { Container, Sprite, Texture } from 'pixi.js'
import type { Point, WorldName } from '../types'
import { arch } from '../art/arch'
import { market } from '../art/market'

// A close layer in front of the tracked view. Low-pass the art once, off the ticker.
function closeup(source:HTMLCanvasElement,width:number,height:number){
  const c=document.createElement('canvas')
  c.width=Math.round(width*.63);c.height=Math.round(height*.63)
  const brush=c.getContext('2d')!
  brush.imageSmoothingQuality='high'
  brush.drawImage(source,0,0,c.width,c.height)
  const s=new Sprite(Texture.from(c))
  s.width=width;s.height=height
  return s
}
export class Foreground extends Container {
  private edges?:Sprite[]
  private stall?:Sprite
  show(world:WorldName,offset:Point,zoom:number,active:boolean){
    this.visible=active&&world!=='Rasoi'
    if(!this.visible)return
    const x=(600-offset.x)/zoom-600
    this.alpha=Math.min(1,Math.max(0,(zoom-1)*2))
    if(this.stall)this.stall.visible=false
    if(this.edges)for(const s of this.edges)s.visible=false
    if(world==='Gali'){
      const s=this.stall??=this.addChild(closeup(market(),1560,130))
      s.visible=true;s.scale.set(1560*zoom/s.texture.width,130*zoom/s.texture.height)
      s.position.set(offset.x+(-180-x*.7)*zoom,offset.y+481*zoom)
    }else{
      if(!this.edges){
        const left=this.addChild(closeup(arch(),286,236))
        const right=this.addChild(new Sprite(left.texture))
        right.scale.set(-left.scale.x,left.scale.y)
        this.edges=[left,right]
      }
      const [left,right]=this.edges
      left.visible=right.visible=true
      left.position.set(-84-x*.33,-22+offset.y*.52)
      right.position.set(1284-x*.33,-43+offset.y*.47)
    }
  }
}
