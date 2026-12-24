import { PARTS } from './parts'
import type { Dot, Path } from './preview'
import type { Level } from './types'

// Describe only the portion we can show. An early cut must never reveal
// whether the build wins, even when there is no room to draw a single dot.
export function pathCue(level: Level, path: Path, dots: Dot[]) {
  const cargo=level.fixtures.find(p=>p.id===level.goal?.target)
  if(!cargo)return ''
  const {name,w,h}=PARTS[cargo.kind]
  const visible=dots.some(d=>Math.abs(d.x-cargo.x)>w/2||Math.abs(d.y-cargo.y)>h/2)
  if(visible)return 'Dots show the '+name.toLowerCase()+'’s path for up to 1 s'
  if(path.stop==='goal')return 'Path hidden near the goal'
  if(path.stop==='cap'&&!dots.length)return name+' barely moves in the first second'
  return 'Short path · watch the '+name.toLowerCase()
}
