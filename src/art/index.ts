import type { WorldName } from '../types'
import { bake } from './paper'
import { outdoors, pavement, street } from './outdoors'
import { tiles, kitchen } from './kitchen'
import { rooftop } from './roof'
import { neighbour } from './puppets'
export { partArt, platformArt } from './scrap'

export function background(world:WorldName, layer:'near'|'far') {
  return bake(world+layer,1200,600,p=>{
    if (layer==='far') {
      if (world==='Rasoi') tiles(p)
      else outdoors(p,world==='Chhat')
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
