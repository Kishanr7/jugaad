import { Container, Sprite, Texture } from 'pixi.js'
import { bake, Paper } from '../art/paper'
import type { Point } from '../types'
import { sceneryPoint, type Framing } from '../models/framing'

const ink='#192d39',rim='#ffda65',emerald='#07836a',jade='#83c840'
const beats=16, tau=2*Math.PI

// Bend at shoulder and wrist. On the recovery stroke the hand folds in
// before the primaries spread again. The far wing banks into the sunlight.
function wing(p:Paper,a:number,far:boolean) {
  const lift=-Math.cos(a),fold=Math.max(0,-Math.sin(a))
  const wristX=(far?14:1)+fold*7,wristY=lift*25+(far?-7:4)
  const tipX=wristX-(far?13:25)-12*fold,tipY=wristY+21*lift+12*fold
  const shade=far?'#12655a':'#10534d'
  const panel=`M12 -5 Q${wristX+13} ${wristY} ${wristX} ${wristY}
    L${tipX} ${tipY} Q${tipX-7} ${tipY-12*lift} -17 4Z`
  p.path(panel,p.grad(0,0,tipX,tipY,far?jade:emerald,shade,'#15415b'),ink,1.8)
  for(let i=0;i<5;i++){
    const tx=tipX-i*2,ty=tipY-lift*i*2.9
    p.path(`M${wristX-i*3} ${wristY*.73} L${tx} ${ty} Q${tx-4} ${ty-5*lift} ${-6-i*3} 3Z`,
      i%2?'#16797a':'#0e5861',ink,1)
  }
  p.path(`M12 -4 Q${wristX+12} ${wristY} ${wristX} ${wristY} Q${wristX-15} ${wristY} -17 4Z`,
    p.grad(-8,0,6,wristY,'#108959',jade),shade,1)
  p.line(`M12 -5 Q${wristX+12} ${wristY} ${wristX} ${wristY} L${tipX} ${tipY}`,rim,1.7)
}

function bird(frame:number) {
  const texture=Texture.from(bake('rose-ringed parakeet'+frame,128,120,p=>p.at(72,60,()=>{
    const perched=frame<0,a=frame*tau/beats
    const tilt=perched?-.66:0
    if(perched) {
      p.line('M-4 6L-8 18H-1 M4 6L4 18H10',ink,3)
      p.line('M-3 7L-7 17H-3 M5 6L5 17H8',rim,1.4)
    }
    if(!perched)wing(p,a+.1,true)
    p.at(0,0,()=>{
      p.path('M-7 -5L-62 9L-32 10L-50 16L0 6Z','#10877a',ink,1.8)
      p.line('M-15 -2L-58 9 M-15 4L-43 13','#b2de4c',2)
      p.path('M-28 4 Q-6 -20 11 -10 Q26 4 9 11 Q-6 15 -28 4Z',
        p.grad(0,-12,0,13,emerald,jade,'#d5eb5a'),ink,2)
      if(perched){
        p.path('M10 -6 Q-8 -18 -36 6 Q1 10 10 -6Z',emerald,ink,1.5)
        p.line('M5 -7Q-7 0 -26 4 M-2 -8L-27 1',jade,1.6)
      }
      p.at(15,-7,()=>{
        p.oval(0,0,12,12,p.light(5,-6,16,'#d8ed52',jade,emerald),ink,1.7)
        p.line('M-11 -6Q-11 10 6 11','#f6555f',3.2)
        p.line('M-9 -8Q-8 7 6 10',ink,2)
        p.path('M9 -4Q22 -3 14 8Q14 3 7 4Z','#f54126',ink,1.4)
        p.oval(3,-3,3.8,3.8,'#fffacc')
        p.oval(4,-3,2.4,2.4,ink)
        p.line('M-8 -9Q2 -15 9 -7M11 -2L15 0',rim,1.8)
      },-tilt)
    },tilt)
    if(!perched)wing(p,a,false)
  })))
  texture.source.autoGenerateMipmaps=true
  texture.source.style.mipmapFilter='linear'
  return texture
}

let sheets:Texture[]|undefined
function makeFlock() {
  const frames=sheets??=Array.from({length:beats+1},(_,i)=>bird(i-1))
  const shade=Texture.from(bake('parakeet feet',58,12,p=>{
    p.at(29,6,()=>p.glow(0,0,6,'#2e123bdc'),0,4.8,1)
  }))
  // Feet on the pierced parapet, then two on the far kite court.
  return [
    [667,323,814,.53,1160,42,.95],
    [595,323,664,.71,1046,142,1],
    [439,491,350,.79,946,220,.89],
    [375,491,350,.96,820,98,1.02],
  ].map(([x,y,z,start,turn,height,size])=>{
    const body=new Sprite(frames[0]),contact=new Sprite(shade)
    body.anchor.set(72/128,.5)
    contact.anchor.set(.5)
    return {body,contact,x,y,z,start,turn,height,size}
  })
}

export class Flock extends Container {
  private birds?:ReturnType<typeof makeFlock>
  private framing?:Framing
  // The perches belong to the painted roofs, so they follow the puzzle's framing.
  frame(f?:Framing) {this.framing=f}
  show(offset:Point,zoom:number,step:number,shift:number,rise:number) {
    if(!this.birds) {
      this.birds=makeFlock()
      for(const b of this.birds)this.addChild(b.contact,b.body)
    }
    const cx=(600-offset.x)/zoom+shift,cy=(300-offset.y)/zoom-rise
    for(const b of this.birds) {
      const {body,contact,start,size}=b
      const [x,y,z]=this.framing?sceneryPoint(this.framing,[b.x,b.y,b.z]):[b.x,b.y,b.z]
      const turn=b.turn+x-b.x,height=b.height+y-b.y
      // All timing comes from the simulation so scrubbing reverses the flight.
      const t=Math.max(0,step/60-start)
      contact.visible=t<.16
      if(contact.visible) {
        const k=800/(800+z*zoom)
        contact.position.set(cx+(x-cx-2)*k,cy+(y-cy+1)*k)
        contact.alpha=1-t/.16
        contact.width=43*k*size
        contact.height=8*k*size
      }
      body.visible=t<2.13
      if(!body.visible)continue
      const u=t/1.42,bank=Math.min(1,Math.max(0,(u-.76)*2))
      const phase=(4.2+.47*size)*t+.28*(1-Math.exp(-t*5))
      const beat=Math.cos(tau*phase)
      const k=800/(800+zoom*(z+t*(55+t*(125+103*t))))
      const px=x+(turn-x)*u*(2-u)
      const py=height+(y-18*size-height)*Math.max(0,1-u)**2+3*(1-beat)-40*bank
      body.position.set(cx+(px-cx)*k,cy+(py-cy)*k)
      body.texture=sheets![t===0?0:1+Math.round(phase*beats)%beats]
      body.width=128*k*size*(1-.55*Math.sin(bank*Math.PI))
      body.height=120*k*size
      body.scale.x=Math.abs(body.scale.x)*(bank>.5?-1:1)
      body.rotation=t===0?0:-.48*Math.max(0,1-u)+.19*bank-.13*Math.sin(Math.PI*bank)
      body.alpha=Math.min(1,(2.13-t)*2.5)
    }
  }
}
