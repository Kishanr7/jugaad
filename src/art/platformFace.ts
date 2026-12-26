import type { WorldName } from '../types'
import { look } from '../look'
import { bake, Paper } from './paper'

const ink='#38192a'

function strap(p:Paper,x:number,h:number,d:number,r:number,paint:string) {
  p.at(x,d,()=>{
    // The strap folds over the edge. Its shadow falls on the lower lip.
    p.path(`M-10 0 H9 L10 ${h-2} L6 ${h+1} H-13Z`,'#47152d91')
    p.path(`M-8 0 l${r} -${d} h16 l-${r} ${d}Z`,'#ffbd5a',ink,1)
    p.path(`M-8 0 H8 V${h-2} H-8Z`,paint,ink,1.4)
    p.line(`M-6 1 H7 V${h-4} M-7 -1 l${r-2} -${d-2}`,'#ffd175',1.7)
    p.line(`M-6 3 V${h-4} H4`,'#62253b',1.6)
    const y=h*.41
    p.oval(-1,y+1,4.9,4.9,'#2311298c')
    p.oval(0,y,4.1,4.1,p.grad(-2,y+2,2,y-3,'#bc592b','#ffbd52','#fff7bd'),ink,1.2)
    p.line(`M-1 ${y+1} l2 -2`,ink,1.4)
  })
}

function fluting(p:Paper,w:number,h:number) {
  p.box(0,0,w,h,p.grad(0,0,0,h,'#2e1226','#6c2d28','#301129'))
  const n=Math.max(1,Math.round(w/(h*1.37))), dx=w/n
  const fold=new Path2D()
  for(let i=0;i<n;i++) {
    const a=i*dx, b=a+dx
    fold.moveTo(a,h-1)
    fold.bezierCurveTo(a+dx*.2,h-2,a+dx*.11,1,a+dx*.5,1)
    fold.bezierCurveTo(a+dx*.89,1,b-dx*.2,h-2,b,h-1)
  }
  p.path(fold,'','#cb7635',1.7)
  p.at(.4,-.6,()=>p.path(fold,'','#ffc875',.7))
  p.box(0,0,w,h*.4,'#240c2991')
  p.box(0,h-1,w,1,'#f9a14a')
}

function fold(p:Paper,world:WorldName,w:number,h:number) {
  const roof=world==='Chhat'
  const r=roof?6:4, d=Math.min(roof?6:4,h*.31)
  const lip=Math.min(8,h*.4), a=h-lip
  const paint=roof?'#b33435':world==='Gali'?'#ce6d37':'#317769'
  // Rear edge y=0 matches the physics surface. All depth projects forward
  // and down into the existing sprite gutter.
  p.path(`M0 0 H${w} V${h} L${w-r} ${h+d} H${-r} V${d}Z`,'#b96933',ink,2.6)
  p.path(`M0 0 H${w} L${w-r} ${d} H${-r}Z`,p.grad(0,0,0,d,'#fff8b3','#ffda6c','#f89c32'))
  p.line(`M0 0 H${w}`,ink,1.8)
  p.line(`M1 1 H${w-2}`,'#fffddd',1.65)
  p.path(`M${w} 0 V${h} l-${r} ${d} V${d}Z`,p.grad(w-r,0,w,0,'#ff9a38','#ffdb74'),ink,1.4)
  p.line(`M${w-1} ${d} V${h-1}`,'#fff398',1.7)
  p.at(-r,d,()=>{
    p.box(0,0,w,a,p.grad(0,0,0,a,'#9b4127','#e99c40','#db6f32','#853332'))
    p.path(`M0 1 H${w*.81} L${w*.78} ${a-1} H0Z`,'#ffd16238')
    p.box(1,1,w-2,a-2,p.grad(0,0,w,0,'#7427464d','#f79c3b0a','#ffce5231','#bd553418','#ffa7195d'))
    p.at(0,a,()=>fluting(p,w,lip))
    p.line(`M0 1 H${w} M2 ${a-1} H${w-1}`,'#ffe398',1.5)
    p.line(`M0 ${h} H${w}`,ink,2.2)
    if(h>=16) {
      // Rough cut across the grain, a few long fibres catching the sun.
      for(let i=0;i<w-69;i+=89) p.at(i+12,0,()=>{
        p.line('M5 5 H31 M29 8 l23 -1 M39 4 h7','#92392978',1.15)
        p.line('M12 6 H27 M40 8 H54','#ffe8a27d',1)
      })
      if(w>124) {
        p.tape(33,h*.42,.18,.43)
        p.tape(w-35,h*.42,-.13,.44)
      }
    }
    if(h>=16) {
      const n=Math.max(1,Math.ceil(w/233))
      for(let i=0;i<=n;i++) p.at(0,-d,()=>strap(p,13+(w-26)*i/n,h,d,r,paint))
    }
  })
}

export function platformFace(shown:WorldName,w:number,h:number) {
  const world=look(shown)
  return bake('fold'+world+w+'x'+h,w+20,h+20,p=>p.at(10,10,()=>fold(p,world,w,h)))
}
