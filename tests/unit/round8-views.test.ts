import { beforeAll, describe, expect, test } from 'vitest'
import { levels } from '../../src/levels'
import { replaced } from '../../src/levels/replaced'
import { FRAMINGS, NEUTRAL, SAFE, framingFor, project, sceneryPoint, screenShift, sunDisc, unit, type Framing } from '../../src/models/framing'
import type { Level, WorldName } from '../../src/types'
import { installFakeDom } from './fakeDom'

const worlds:WorldName[]=['Gali','Chhat','Rasoi']
const campaign=(w:WorldName)=>levels.filter(l=>l.world===w)
const stride=12

let buildSet:typeof import('../../src/models/sets').buildSet
beforeAll(async()=>{
  installFakeDom()
  ;({buildSet}=await import('../../src/models/sets'))
})

// How different two framings look: 1 is one clear step in any direction.
function apart(a:Framing,b:Framing){
  const [x,y,z]=unit(a.sun),[u,v,w]=unit(b.sun)
  const sun=Math.acos(Math.min(1,x*u+y*v+z*w))
  const tint=Math.max(...a.tint.map((c,i)=>Math.abs(c-b.tint[i])))
  const props=new Set([...(a.hide??[]),...(b.hide??[])]).size-(a.hide??[]).filter(p=>(b.hide??[]).includes(p)).length
  return Math.abs(a.pan-b.pan)/40+Math.abs(a.tilt-b.tilt)/.015+Math.abs(a.scale-b.scale)/.06
    +sun/.25+Math.abs(a.dusk-b.dusk)/.3+tint/.06+props*.5
}

describe('every puzzle in a world has its own view', () => {
  test.each(worlds)('%s: one framing per campaign puzzle', w => {
    const list=campaign(w)
    expect(list.length).toBe(8)
    for(const l of list){
      expect(FRAMINGS[l.id],l.id).toBeDefined()
      expect(framingFor(w,l.id)).toBe(FRAMINGS[l.id])
    }
  })
  test.each(worlds)('%s: no two puzzles share a view', w => {
    const list=campaign(w).map(l=>[l.id,FRAMINGS[l.id]] as const)
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      expect(apart(list[i][1],list[j][1]),`${list[i][0]} vs ${list[j][0]}`).toBeGreaterThanOrEqual(1)
    }
    // And no plain repeat of the round-seven picture except where it was the checked frame.
    const moved=list.filter(([,f])=>f.pan||f.tilt||f.scale!==1)
    expect(moved.length).toBeGreaterThanOrEqual(6)
  })
  test('archived boards share their puzzle view; menus, dailies and other worlds stay neutral', () => {
    for(const boards of replaced.values())for(const [id,old] of boards)expect(framingFor(old.world,old.id)).toEqual(framingFor(old.world,id))
    expect(framingFor('Gali')).toEqual(NEUTRAL('Gali'))
    expect(framingFor('Gali','daily-2026-12-21')).toEqual(NEUTRAL('Gali'))
    expect(framingFor('Chhat','gali3')).toEqual(NEUTRAL('Chhat'))
    expect(sunDisc('Gali',NEUTRAL('Gali'))).toEqual([355,-215,1900])
    expect(sunDisc('Chhat',NEUTRAL('Chhat'))).toEqual([355,-215,1900])
  })
})

describe('views stay inside the safe ranges', () => {
  for(const w of worlds)test.each(campaign(w).map(l=>l.id))(`${w} %s`, id => {
    const f=FRAMINGS[id]
    expect(Math.abs(f.pan)).toBeLessThanOrEqual(SAFE.pan[w])
    expect(Math.abs(f.tilt)).toBeLessThanOrEqual(SAFE.tilt)
    expect(f.scale).toBeGreaterThanOrEqual(SAFE.scale[0]);expect(f.scale).toBeLessThanOrEqual(SAFE.scale[1])
    expect(f.dusk).toBeGreaterThanOrEqual(SAFE.dusk[0]);expect(f.dusk).toBeLessThanOrEqual(SAFE.dusk[1])
    const [r,g,b]=f.tint
    for(const c of f.tint){expect(c).toBeGreaterThanOrEqual(SAFE.tint[0]);expect(c).toBeLessThanOrEqual(SAFE.tint[1])}
    // Warm only: red never below green, green never below blue.
    expect(r).toBeGreaterThanOrEqual(g);expect(g).toBeGreaterThanOrEqual(b)
    const [x,y,z]=unit(f.sun),range=SAFE.sun[w]
    for(const [k,v] of [['x',x],['y',y],['z',z]] as const){
      expect(v,`${id} sun ${k}`).toBeGreaterThanOrEqual(range[k][0])
      expect(v,`${id} sun ${k}`).toBeLessThanOrEqual(range[k][1])
    }
    for(const p of f.hide??[])expect(SAFE.props[w]).toContain(p)
  })
})

describe('platforms and the solid layer stay aligned', () => {
  const board=(m:{data:Float32Array,size:number,sceneryEnd:number})=>m.data.slice(m.sceneryEnd,m.size)
  for(const w of worlds)test.each(campaign(w).map(l=>l.id))(`${w} %s: board geometry is identical framed and unframed`, id => {
    const l=levels.find(l=>l.id===id) as Level
    const framed=buildSet(w,l),neutral=buildSet(w,l,false,NEUTRAL(w))
    expect(framed.sceneryEnd).toBeGreaterThan(0)
    // Platforms, supports, the front rail and solid actors: every vertex and colour unchanged.
    const front=board(framed),before=board(neutral)
    expect(front.length).toBe(before.length)
    let changed=0
    for(let i=0;i<front.length;i++)if(front[i]!==before[i])changed++
    expect(changed).toBe(0)
    // The camera is untouched, so the front face of each platform still lands on its collision box.
    let drift=0
    for(let i=0;i<front.length;i+=stride){
      if(Math.abs(front[i+2])>1e-6)continue
      const [x,y]=project([front[i],front[i+1],0])
      drift=Math.max(drift,Math.abs(x-front[i])+Math.abs(y-front[i+1]))
    }
    expect(drift).toBeLessThan(1e-9)
    for(const p of l.platforms){
      const [x,y]=project([p.x,p.y,0])
      expect([x,y]).toEqual([p.x,p.y])
    }

    // Only the ground may sit in front of the board, and it still spans the whole front.
    let left=Infinity,right=-Infinity,ahead=''
    for(let i=0;i<framed.sceneryEnd;i+=stride){
      const x=framed.data[i],y=framed.data[i+1],z=framed.data[i+2]
      if(z<-.5&&y<540&&!ahead)ahead=`${x.toFixed(0)},${y.toFixed(0)},${z.toFixed(1)}`
      if(z<=4&&y>=540){left=Math.min(left,x);right=Math.max(right,x)}
    }
    expect(ahead,`${id}: scenery above the ground in front of the board`).toBe('')
    expect(left).toBeLessThanOrEqual(-20)
    expect(right).toBeGreaterThanOrEqual(1220)
  })

  test.each(worlds)('%s: the model builder and sceneryPoint move scenery the same way', w => {
    const f=campaign(w).map(l=>FRAMINGS[l.id]).find(f=>!(f.hide?.length)&&(f.pan||f.tilt))!
    const plain={...NEUTRAL(w)}
    const a=buildSet(w,undefined,false,f),b=buildSet(w,undefined,false,plain)
    expect(a.size).toBe(b.size)
    let worst=0
    for(let i=0;i<b.size;i+=stride*7){
      const want=sceneryPoint(f,[b.data[i],b.data[i+1],b.data[i+2]])
      for(let k=0;k<3;k++)worst=Math.max(worst,Math.abs(a.data[i+k]-want[k]))
    }
    expect(worst).toBeLessThan(.01)
  })

  test.each(worlds)('%s: each puzzle paints a different picture behind the board', w => {
    const pictures=new Set(campaign(w).map(l=>{
      const m=buildSet(w,l),s=m.data.slice(0,m.sceneryEnd)
      let h=0
      for(let i=0;i<s.length;i+=31)h=(h*31+Math.round(s[i]*100))|0
      return `${m.sceneryEnd}:${h}`
    }))
    expect(pictures.size).toBe(8)
  })

  test('Chhat sunset walls and parakeet perches stay close to where they were', () => {
    for(const l of campaign('Chhat')){
      const f=FRAMINGS[l.id]
      for(const p of [[600,441,205],[168,131,150],[1080,162.5,200],[667,323,814],[439,491,350]] as const){
        const [dx,dy]=screenShift(f,p)
        expect(Math.hypot(dx,dy),l.id).toBeLessThan(90)
      }
    }
  })
})
