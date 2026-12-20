import { background, partArt, platformArt } from './art'
import { anchor, PARTS } from './parts'
import type {Build,Level,Part} from './types'

// A tiny working drawing from the actual pieces. Reuse all baked art at thumbnail scale.
export function drawing(l:Level,b:Build,board?:HTMLCanvasElement,scale=1){
  const cv=board??document.createElement('canvas')
  if(!board){
    const d=Math.min(devicePixelRatio,2)
    cv.width=360*d;cv.height=180*d
  }
  const c=cv.getContext('2d')!
  c.scale(cv.width/1200,cv.height/600)
  if(!board){
    for(const layer of ['back','middle','near'] as const)c.drawImage(background(l.world,layer),0,0,1200,600)
    c.fillStyle='#fff3cc40';c.fillRect(0,0,1200,550)
    for(const p of l.platforms)place(p,platformArt(p.w,p.h),p.w,p.h)
  }
  function place(obj:{x:number;y:number;rot?:number;flip?:boolean},art:HTMLCanvasElement,w:number,h:number){
    c.save();c.translate(obj.x,obj.y);c.rotate((obj.rot||0)*Math.PI/12)
    if(obj.flip)c.scale(-1,1)
    c.drawImage(art,-w/2-10,-h/2-10,w+20,h+20)
    c.restore()
  }
  const parts=new Map<string,Part>(l.fixtures.map(p=>[p.id,p]))
  for(const p of board?b.parts:[...l.fixtures,...b.parts]){
    parts.set(p.id,p)
    place(p,partArt(p.kind,0,false,l.world,scale),PARTS[p.kind].w,PARTS[p.kind].h)
  }
  for(const j of b.joints){
    const a=anchor(parts.get(j.a)!,j.ai),z=anchor(parts.get(j.b)!,j.bi)
    const colour={rope:'#eec07e',band:'#ff7b72',nail:'#ffbb23',hinge:'#58dbca'}[j.kind]
    c.strokeStyle='#472817';c.lineWidth=11;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(z.x,z.y);c.stroke()
    c.strokeStyle=colour;c.lineWidth=5;c.stroke()
    c.strokeStyle='#472817';c.beginPath();c.arc((a.x+z.x)/2,(a.y+z.y)/2,11,0,7);c.fillStyle=colour;c.fill();c.stroke()
  }
  return cv
}
