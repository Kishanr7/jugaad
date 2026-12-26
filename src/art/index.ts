import type { WorldName } from '../types'
import { look } from '../look'
import { bake } from './paper'
import { neighbourhood, outdoors, pavement, street } from './outdoors'
import { garden, tiles, kitchen } from './kitchen'
import { rooftop } from './roof'
import { neighbour } from './puppets'
export { partArt, platformArt } from './scrap'
export { supportArt } from './support'

export function background(shown:WorldName, layer:'near'|'middle'|'back'|'far'):HTMLCanvasElement {
  const world=look(shown)
  // Keep the two-sheet API for static thumbnails without caching a fourth full-size layer.
  if(layer==='far') {
    const back=background(world,'back')
    const canvas=document.createElement('canvas')
    canvas.width=back.width
    canvas.height=back.height
    const c=canvas.getContext('2d')!
    c.drawImage(back,0,0)
    c.drawImage(background(world,'middle'),0,0)
    return canvas
  }
  return bake(world+layer,1200,600,p=>{
    if (layer==='back') {
      if (world==='Rasoi') garden(p)
      else outdoors(p,world==='Chhat')
    } else if(layer==='middle') {
      if (world==='Rasoi') tiles(p)
      else neighbourhood(p,world==='Chhat')
    } else {
      if (world==='Gali') street(p)
      else if (world==='Chhat') rooftop(p)
      else kitchen(p)
      pavement(p,world==='Rasoi'?'#76c2a6':world==='Chhat'?'#ed8b60':'#ebb764')
    }
  })
}

export function puppet(shown:WorldName) {
  const world=look(shown)
  return bake('puppet'+world,140,160,p=>neighbour(p,world),true)
}

// Paper kandeel suspended by the top centre. The title handles its swing.
export function lantern() {
  return bake('kandeel',100,172,p=>{
    const rim='#77283c', trim='#145057'
    p.line('M50 1 V13 L32 34 M50 13 L68 34','#5c333c',2.5)
    p.oval(50,6,3,4,'#f7a02b',rim,1.8)
    p.shadow(()=>p.path('M32 29 H68 L88 68 L66 109 H32 L12 68Z',rim,rim,2.5),7,'#6220389d')
    for(let i=0;i<7;i++) p.at(33+5.7*i,103,()=>{
      const len=52+(i*7)%11
      p.path(`M-2 0 L3 0 Q9 38 0 ${len} L-4 ${len-3} Q0 31 -2 0Z`,i%2?'#e3383f':'#ffb522',rim,1)
      p.line(`M0 14 Q4 31 -2 ${len-5}`,'#fff79b80',1.8)
    },(3-i)*.065)
    p.path('M32 31 H67 L87 68 L65 105 H33 L13 68Z',p.light(57,65,44,'#fff8b6','#ffb836','#e63d38'),rim,2)
    p.path('M14 69 L32 32 L24 68 L33 105Z M32 32 L50 39 L24 68Z M24 68 L50 96 L33 105Z M50 39 L67 32 L77 68Z M50 96 L76 68 L65 105Z','#bc2842')
    p.path('M24 68 L50 39 L50 96 Z','#e85230')
    p.line('M32 32 L50 39 L67 32 M24 68 L50 39 L77 68 L50 96 L24 68 M33 105 L50 96 L65 105','#ffd647',1.9)
    p.path('M38 68 L46 64 L50 50 L55 63 L66 68 L54 73 L50 85 L46 73Z','#fff9c6')
    p.glow(53,67,33,'#fff56e70')
    for(const x of [33,66]) for(const y of [50,84]) p.oval(x,y,2.4,2.4,'#ffec85')
    for(const y of [27,102]) {
      p.box(29,y,42,8,trim,2,rim,1.9)
      p.line(`M31 ${y+1} H68`,'#ffe273',2)
      for(let i=0;i<5;i++) p.oval(34+i*8,y+5,1.5,1.5,'#ffc931')
    }
    p.glow(50,65,50,'#ffb53238')
  })
}
