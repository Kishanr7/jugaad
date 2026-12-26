import type { WorldName } from '../types'
import { look } from '../look'
import { bake, Paper } from './paper'
export { platformFace } from './platformFace'

const brown='#774032', plum='#542d41', brass='#ffc469'

function stud(p:Paper,x:number,y:number) {
  p.oval(x,y,3.4,3.4,brass,plum,1.4)
  p.line(`M${x-1} ${y-1} l2 2`,plum,1.2)
}

function cane(p:Paper) {
  // Bamboo prop on the wall side, diagonal cane tied on with coir.
  p.path('M-6 -5 H6 V41 L1 48 H-6Z',p.grad(-6,0,6,0,brown,'#e39c48','#ffcb71'),brown,1.5)
  p.line('M-6 16 H6 M-6 19 H6 M-6 40 H5',brown,2)
  p.line('M-2 35 L40 0',brown,12)
  p.line('M-2 35 L40 0','#d88638',8)
  p.line('M1 35 L42 1','#ffd176',2.1)
  p.line('M14 16 L21 23 M16 14 L23 21',brown,2)
  for(let i=0;i<3;i++) {
    p.line(`M-8 ${28+i*4} l17 -3 M${30+i*4} 0 l4 10`,brown,4)
    p.line(`M-8 ${28+i*4} l17 -3 M${30+i*4} 0 l4 10`,'#ffd279',1.7)
  }
  p.line('M7 33 q7 1 3 8 l5 7 M9 34 q5 4 9 6',brown,1.7)
}

function enamel(p:Paper) {
  p.path('M-6 -2 H49 V7 Q16 16 8 46 Q0 54 -6 44Z M7 8 L7 30 Q11 17 27 8Z',p.grad(0,0,25,28,'#22635e','#55a28c','#285554'),'#274956',2)
  p.line('M9 41 Q15 17 46 6 M1 9 V30','#f1d084',1.8)
  p.oval(15,16,6,6,'','#295353',2)
  stud(p,0,41)
  stud(p,38,5)
}

// The bracket layer shares the shelf's centre and rotation. Its muted inks and
// lack of a cream cut edge distinguish scenery from the actual contact surface.
export function supportArt(shown:WorldName,w:number,h:number) {
  const world=look(shown)
  return bake('brace'+world+w+'x'+h,w+48,h+128,p=>p.at(24,64+h,()=>{
    const depth=15
    const cast=`M0 -${h-1} H${w} V0 L${w-18} ${depth} H-17 V${depth-h}Z`
    p.shadow(()=>p.path(cast,p.grad(0,-2,0,depth,'#24102b9c','#33122e57','#3b163a3f')),4,'#3d1b4464')
    p.path(`M1 -2 H${w} L${w-13} 11 H-8Z`,p.grad(0,3,0,11,'#301027','#7c3026','#38182c'),'#402431',1.5)
    p.line(`M-6 9 H${w-13}`,'#aa4d35',1.6)
    const make=world==='Gali'?cane:enamel
    const count=w<116?1:Math.ceil(w/440)+1
    for(let i=0;i<count;i++) {
      const x=count===1?(w-40)/2:21+(w-42)*i/(count-1)
      p.at(x,3,()=>{
        p.relief(-10,-9,63,62,make,'wall',.67)
        p.path('M-6 3 H44 L32 12 L4 19 H-7Z','#250f2b6e')
      },0,i===count-1&&i!==0?-1:1,1)
    }
    p.path(`M0 -3 H${w} L${w-9} 17 H-9Z`,p.grad(0,4,0,17,'#290c24db','#48152c00'))
  }))
}
