import { Container, Graphics, Sprite, Texture } from 'pixi.js'
import { partArt } from '../art'
import { PARTS } from '../parts'
import { SOLID, shadowOffset, solids } from '../solidLook'
import type { Kind, Level, WorldName } from '../types'
import { bake } from './paper'

const rad=Math.PI/12, pad=24
const rims=new Map<string,Texture>()
// A fixed piece keeps its own shape: the art grown by the outline width, filled with ink.
function rim(kind:Kind,world:WorldName){
  const known=rims.get(kind+world)
  if(known)return known
  const art=partArt(kind,0,false,world),{w,h}=PARTS[kind],r=SOLID.outline/2
  const tex=bake(w+20+pad*2,h+20+pad*2,c=>{
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      c.drawImage(art,pad+r*Math.cos(a),pad+r*Math.sin(a),w+20,h+20)
    }
    c.globalCompositeOperation='source-in'
    c.fillStyle='#'+SOLID.ink.toString(16).padStart(6,'0');c.fillRect(0,0,w+20+pad*2,h+20+pad*2)
  })
  rims.set(kind+world,tex)
  return tex
}
// One look for every solid thing: dark ink outline, flat lighter top edge, flat offset shadow.
export function solidLayer(layer:Container,l:Level){
  layer.removeChildren().forEach(s=>s.destroy())
  for(const s of solids(l)){
    if(s.fixture){
      const {w,h}=PARTS[s.fixture]
      for(const shadow of [true,false]){
        const sprite=new Sprite(rim(s.fixture,l.world))
        sprite.anchor.set(.5);sprite.width=w+20+pad*2;sprite.height=h+20+pad*2
        if(s.flip)sprite.scale.x*=-1
        sprite.position.set(s.x+(shadow?SOLID.shadow.x:0),s.y+(shadow?SOLID.shadow.y:0))
        sprite.rotation=s.rot*rad
        sprite.alpha=shadow?SOLID.shadow.alpha:1
        layer.addChild(sprite)
      }
      continue
    }
    const g=new Graphics(), o=shadowOffset(s.rot), {w,h}=s
    g.position.set(s.x,s.y);g.rotation=s.rot*rad
    g.rect(o.x-w/2,o.y-h/2,w,h).fill({color:SOLID.ink,alpha:SOLID.shadow.alpha}).rect(-w/2,-h/2,w,h).cut()
    g.rect(-w/2,-h/2,w,Math.min(SOLID.topHeight,h*.3)).fill({color:SOLID.top,alpha:.92})
    g.rect(-w/2,-h/2,w,h).stroke({width:SOLID.outline,color:SOLID.ink,alignment:.5})
    layer.addChild(g)
  }
}
