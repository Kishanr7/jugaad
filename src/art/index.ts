import type { WorldName } from '../types'
import { bake } from './paper'
import { neighbourhood, outdoors, pavement, street } from './outdoors'
import { garden, tiles, kitchen } from './kitchen'
import { rooftop } from './roof'
import { neighbour } from './puppets'
export { partArt, platformArt } from './scrap'

export function background(world:WorldName, layer:'near'|'middle'|'back'|'far'):HTMLCanvasElement {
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

export function puppet(world:WorldName) {
  return bake('puppet'+world,140,160,p=>neighbour(p,world),true)
}
