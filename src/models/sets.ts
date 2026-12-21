import { PARTS } from '../parts'
import { curtain } from './curtain'
import { nearStall } from './near'
import { road } from './road'
import { flight } from './flight'
import { frame } from './support'
import { Model } from './model'
import { shoot, type Shot } from './camera'
import { buildGali } from './gali'
import { buildRasoi } from './rasoi'
import { buildChhat } from './chhat'
import { buildCart } from './cart'
import { framingFor,NEUTRAL,PIVOT,SUN,sunDisc,unit,type Framing } from './framing'
import type { Level,Platform,WorldName } from '../types'

let capable:boolean|undefined
export function canLight(){
  return capable??=!!document.createElement('canvas').getContext('webgl2')
}

// The front edge is exactly on the collision plane. Everything behind it
// can recede in perspective without making a wheel appear to sink or float.
function platform(m:Model,p:Platform,roof:boolean){
  const {w,h}=p, iron='#284144:tin', oak='#854227:wood', gold='#dfa44a:brass'
  const paint=roof?'#287776:wood':'#226060:wood'
  m.group(p.x,p.y,0,0,()=>{
    const top=Math.min(6,h*.28)
    m.box(0,0,23,w,h,46,oak)
    m.box(0,(-h+top)/2,22,w,top,46,'#ffce76:wood')
    m.box(0,h/2-2,22,w,4,45,iron)
    m.box(0,top/2,0,w-4,h-top-3,2,paint)
    const dx=w*.5-Math.min(16,w*.17)
    for(const side of [-1,1]){
      const x=dx*side
      m.box(x,0,-1.15,8,h,2,iron)
      m.rod([x,0,-2],[x,0,-4],2.6,gold)
      if(w>50&&w>h*1.8){
        m.box(x,h/2+15,23,8,32,19,iron)
        m.rod([x,h/2+29,16],[x-side*Math.min(w*.22,34),h/2,16],3.8,iron,6)
        m.rod([x,h/2+8,14],[x,h/2+8,11],2.7,gold)
      }
    }
  },(p.rot||0)*Math.PI/12)
}
// Only switch to solid actors for complete assemblies. A mixed build
// stays in the illustrated view so there is never a missing piece.
const cart=['almirah','plank','tyre','goat'] as const
const air=['balloon','fan','tiffin'] as const
export function cast(level:Level):readonly string[]{
  const target=level.fixtures.find(f=>f.id===level.goal?.target)
  if(target?.kind==='almirah'&&level.world==='Gali')return cart
  if(target?.kind==='tiffin'&&level.world==='Chhat')return air
  return []
}
function pieces(m:Model,level:Level){
  const list=cast(level)
  if(list===cart||list===air)m.part('close',()=>{
    m.box(600,649,-194,2800,98,430,'#533a2e:wood')
    if(list===cart){
      m.group(-174,0,-165,-.12,()=>nearStall(m))
      m.box(-371,176,366,696,904,498,'#89402d:brick')
      m.box(-190,305,3,438,571,55,'#154445:wood')
      for(let y=0;y<560;y+=35)m.box(-166,y,-25,366,31,7,'#24605a:wood')
    }else{
      m.group(119,0,1,.07,()=>curtain(m))
      // Strap the fan base to a narrow shelf on its supporting beam.
      for(const p of level.fixtures)if(p.kind==='fan'&&p.fixed){
        m.box(p.x,p.y+48,19,94,8,63,'#88472b:wood')
        for(const x of [p.x-34,p.x+34]){
          m.box(x,p.y-9,34,6,127,10,'#233434:tin')
          m.rod([x,p.y+51,-7],[x,p.y+51,-10],3,'#db9935:brass',8)
        }
      }
    }
  })
  if(list===cart)for(const k of cart){
    const {w,h}=PARTS[k]
    m.part(k,()=>road(m,k,w,h))
  }
  if(list===air)for(const k of air){
    const {w,h}=PARTS[k]
    m.part(k,()=>flight(m,k,w,h))
  }
}
// Scenery only, moved by the puzzle's framing about the front edge of the
// ground. Same matrix as framing.ts sceneryPoint.
function scenery(m:Model,world:WorldName,f:Framing){
  const [px,py,pz]=PIVOT, hide=f.hide??[]
  m.group(px+f.pan,py,pz,0,()=>m.group(-px,-py,-pz,0,()=>{
    if(world==='Chhat')buildChhat(m,hide)
    else if(world==='Rasoi')buildRasoi(m)
    else buildGali(m,hide)
  }),0,f.tilt,f.scale)
}
/** The whole set for a puzzle: framed scenery, then the board exactly as before. */
export function buildSet(world:WorldName,level?:Level,hero=false,f=hero?NEUTRAL(world):framingFor(world,level?.id)){
  const roof=world==='Chhat'
  const m=new Model()
  scenery(m,world,f)
  if(hero){
    m.box(600,561,-121,2400,20,220,'#ad8764:brick')
    m.actorStart=m.size
    m.group(838,550,31,-.085,()=>buildCart(m))
  }else if(level){
    m.recede(f.tint)
    for(const p of level.platforms){
      frame(m,p,roof,level.platforms)
      platform(m,p,roof)
    }
    m.box(600,599,-31,1640,86,31,'#6d3722:wood')
    m.box(600,564,-33,1640,6,37,'#c68d52:wood')
    m.box(600,593,-33,1640,7,39,'#392724:wood')
    for(let i=0;i<12;i++)m.rod([50+100*i,578,-47],[50+100*i,578,-50],3.5,'#d7a057:brass')
    pieces(m,level)
  }
  return m
}
export function diorama(world:WorldName,opts:Shot,level?:Level,hero=false){
  const f=hero?NEUTRAL(world):framingFor(world,level?.id)
  const light:Shot=f.sun===SUN[world]&&!f.dusk?{}:{sun:unit(f.sun),disc:sunDisc(world,f),dusk:f.dusk}
  return shoot(world+(hero?'-cart':level?.id??'-preview'),()=>buildSet(world,level,hero,f),world==='Chhat',{...opts,...light})
}
