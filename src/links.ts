import { cost, JOINTS, PARTS } from './parts'
import { boardFor, REVISION, stockBefore } from './levels/replaced'
import type { Anchor, Build, JointKind, Kind, Level } from './types'

// Each round that replaces a released board bumps this with the save revision.
export const VERSION = REVISION
const maxBytes=64000
const kinds = Object.keys(PARTS) as Kind[]
const joints = Object.keys(JOINTS) as JointKind[]
type Wire = {
  v:number; l:string; w:number
  p:[string,number,number,number,number,number][]
  j:[string,number,string,number,number][]
}
const invalid = () => { throw Error('This scrap of paper is unreadable.') }
const inRange = (n:number,max:number) => Number.isInteger(n) && n>=0 && n<=max
export const safeId = (s:string) => typeof s==='string' && /^[a-zA-Z][a-zA-Z0-9_-]{0,35}$/.test(s) && !(s in Object.prototype)

async function transform(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) {
  const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader()
  const chunks:Uint8Array<ArrayBuffer>[]=[]
  let size=0
  while (true) {
    const {done,value}=await reader.read()
    if(done) break
    if((size+=value.length)>maxBytes){ await reader.cancel(); invalid() }
    chunks.push(value)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}

export async function encode(level: Level, build: Build, wind=false) {
  const data: Wire = { v:VERSION,l:level.id,w:+wind,
    p:build.parts.map(p=>[p.id,kinds.indexOf(p.kind),p.x,p.y,p.rot,+!!p.flip]),
    j:build.joints.map(j=>[j.a,j.ai,j.b,j.bi,joints.indexOf(j.kind)]) }
  const raw=new TextEncoder().encode(JSON.stringify(data))
  let payload=raw, prefix='u'
  try { payload=await transform(raw,new CompressionStream('deflate-raw')); prefix='z' }
  catch { /* Safari before deflate-raw */ }
  return '#c='+prefix+btoa(String.fromCharCode(...payload)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}

export function legal(l:Level,b:Build) {
  if(b.parts.length+l.fixtures.length>=150 || b.joints.length>280 || cost(b)>l.budget) return false
  const left={...l.stock}
  return b.parts.every(p=> (left[p.kind]=(left[p.kind]||0)-1)>=0)
}

export async function decode(hash:string, all:Level[], sandbox:Level) {
  if(hash.length>88000 || !/^#c=[zu][a-zA-Z0-9_-]+$/.test(hash)) invalid()
  let bytes=Uint8Array.from(atob(hash.slice(4).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
  if(hash[3]==='z') bytes=await transform(bytes,new DecompressionStream('deflate-raw'))
  if(bytes.length>maxBytes) invalid()
  const data:Wire=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
  if(!data||!Number.isSafeInteger(data.v)||data.v<1||typeof data.l!=='string'||!inRange(data.w,1))invalid()
  const found=all.find(l=>l.id===data.l)
  // Only replaced boards need their historical layout. Older shares for unchanged
  // puzzles and sandbox remain playable, including Try to beat it, because the
  // physics hasn't changed since v2.
  if(!Array.isArray(data.p)||!Array.isArray(data.j)||data.p.length>=150||data.j.length>280)invalid()
  const archived=found ? boardFor(data.l,data.v,
    data.p.map(p=>({id:p?.[0],kind:kinds[p?.[1]]})),
    data.j.map(j=>({a:j?.[0],b:j?.[2]}))) : undefined
  const level=archived ?? found ?? sandbox
  const stale=!found || !!archived || data.v<2 || data.v>VERSION
  if(data.p.length+level.fixtures.length>=150) invalid()
  const ids=new Set(level.fixtures.map(p=>p.id))
  const goats=new Set(level.fixtures.filter(p=>p.kind==='goat').map(p=>p.id))
  const parts=data.p.map(row=>{
    if(!Array.isArray(row)||row.length!==6)invalid()
    const [id,k,x,y,rot,f]=row
    if(!safeId(id)||ids.has(id)||!inRange(k,kinds.length-1)||!inRange(rot,23)||!inRange(f,1)
      ||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1200||y<0||y>550) invalid()
    ids.add(id)
    if(kinds[k]==='goat')goats.add(id)
    return {id,kind:kinds[k],x,y,rot,flip:!!f}
  })
  const build:Build={parts,joints:data.j.flatMap(row=>{
    if(!Array.isArray(row)||row.length!==5)invalid()
    const [a,i,b,j,k]=row
    if(goats.has(a)||goats.has(b))invalid()
    if(stale && !archived && (!ids.has(a)||!ids.has(b))) return []
    if(!ids.has(a)||!ids.has(b)||a===b||!inRange(i,4)||!inRange(j,4)||!inRange(k,joints.length-1)) invalid()
    return [{a,ai:i as Anchor,b,bi:j as Anchor,kind:joints[k]}]
  })}
  // A current link that needs a part round ten took out of this tray was legal when it
  // was made. The board is unchanged, so it runs the same, but it can only be watched.
  // An archived board keeps the parts its tray lost too (round fourteen archived Rasoi 3).
  const trimmed=(!stale||!!archived) && !legal(level,build) && legal({...level,stock:stockBefore(level)},build)
  if((!stale||archived) && !trimmed && !legal(level,build)) invalid()
  return {level,build,stale,trimmed,wind:!level.goal && data.w===1}
}

// How a shared link opens: playable, or watch-only for one of two reasons.
export type Shared='watch'|'stale'|'trimmed'
/** The shared card's line for a watch-only link. Only an older board or physics may run differently. */
export function watchOnly(why:Exclude<Shared,'watch'>){
  return why==='stale'
    ? 'An older puzzle or physics version. This preview may run differently. Watch only.'
    : 'This build uses a part no longer in this puzzle\'s tray. You can watch it, but not edit it.'
}
