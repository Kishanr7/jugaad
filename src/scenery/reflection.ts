import { Container, type Sprite } from 'pixi.js'
import { bake, sticker } from '../fx/paper'
import type { Frame, Part, Point } from '../types'
import { deck } from './roofGlaze'

// Light transmitted through red paper pools on the tiles. The broad penumbra
// gets softer with height, while the central reflection keeps its coloured edge.
function spot(){
  return bake(170,122,c=>{
    c.translate(85,61)
    c.scale(1,.72)
    const disc=c.createRadialGradient(8,-10,1,0,0,84)
    for(const [i,rgb] of ['#ffcc6c','#ff5b27','#ed3024e8','#5b132ab8','#38113468','#300e2a00'].entries())
      disc.addColorStop(i/5,rgb)
    c.fillStyle=disc;c.fillRect(-85,-85,170,170)
    c.fillStyle='#fff09dba'
    for(let i=0;i<6;i++)c.fillRect(6-i*4,9+i*4,35-i*3,1+i*.21)
  })
}

let stamp:ReturnType<typeof spot>
export class Reflection extends Container {
  constructor(private readonly court=false){super()}
  sync(parts:Part[],f:Frame|undefined,eye:Point,zoom:number,active:boolean){
    this.visible=!!f&&active
    if(!this.visible||!f)return
    const y=this.court?deck:550
    let used=0
    for(const p of parts){
      if(p.kind!=='balloon')continue
      const a=f.poses[p.id]
      const h=y-a.y
      if(h<0||eye.y>=y)continue
      const z=this.court?455+h*.27:36+Math.min(185,h*.68)
      const k=800/(800+z*zoom),x=a.x-h*.31
      const side=this.court?Math.min((x-198)/140,(849-x)/110):1
      if(side<=0)continue
      const r=108+h*.27,diameter=r*k
      const s=this.children[used++] as Sprite||sticker(this,stamp??=spot(),1,1)
      s.visible=true
      s.position.set(eye.x+(x-eye.x)*k,eye.y+(y-eye.y)*k)
      s.width=diameter
      s.height=diameter*Math.max(.13,(y-eye.y)*zoom*k/655)
      s.rotation=.11
      s.alpha=Math.min(1,side)*Math.min(1,h/40)*(.95-h*.001)
      if(used===6)break
    }
    for(let i=used;i<this.children.length;i++)this.children[i].visible=false
  }
}
