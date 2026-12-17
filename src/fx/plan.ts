import { Container, Graphics } from 'pixi.js'
import { partArt } from '../art'
import { anchor, PARTS } from '../parts'
import type { Build, Level } from '../types'
import { bake, cream, sticker, teal } from './paper'

// Cut striped tracing paper to the silhouette of the same art used by the editor.
export function makePlan(l:Level,b:Build){
  const layer=new Container()
  for(const p of b.parts){
    const art=partArt(p.kind,0,false,l.world),w=PARTS[p.kind].w+20,h=PARTS[p.kind].h+20
    const texture=bake(w,h,c=>{
      for(let i=0;i<8;i++) c.drawImage(art,4*Math.cos(i*Math.PI/4),4*Math.sin(i*Math.PI/4),w,h)
      c.globalCompositeOperation='source-in'
      c.fillStyle=cream;c.fillRect(0,0,w,h)
      c.globalCompositeOperation='source-over'
      c.drawImage(art,0,0,w,h)
      c.globalCompositeOperation='source-atop'
      c.fillStyle='#006a648c';c.fillRect(0,0,w,h)
      c.lineWidth=2.5;c.strokeStyle=cream
      for(let x=0;x<w+h;x+=13){c.moveTo(x,0);c.lineTo(x-h,h)}
      c.stroke()
    })
    const s=sticker(layer,texture,w,h,p.x,p.y)
    if(p.flip)s.scale.x*=-1
    s.rotation=p.rot*Math.PI/12
  }
  // Some sketches consist entirely of a rope or a band between existing pieces.
  const parts=new Map([...l.fixtures,...b.parts].map(p=>[p.id,p]))
  const links=layer.addChild(new Graphics())
  for(const j of b.joints){
    const a=anchor(parts.get(j.a)!,j.ai),z=anchor(parts.get(j.b)!,j.bi)
    const dx=z.x-a.x,dy=z.y-a.y,len=Math.hypot(dx,dy)
    const color={rope:'#eec07e',band:'#ff7b72',nail:'#ffbb23',hinge:'#58dbca'}[j.kind]
    for(const stroke of [{color:teal,width:9},{color,width:5}]){
      for(let d=10;d<len-10;d+=21){
        const from=d/len,to=Math.min(d+12,len-10)/len
        links.moveTo(a.x+dx*from,a.y+dy*from).lineTo(a.x+dx*to,a.y+dy*to)
      }
      links.circle(a.x,a.y,10)
      if(len>10)links.circle(z.x,z.y,10)
      links.stroke(stroke)
    }
  }
  layer.alpha=.74
  return layer
}
