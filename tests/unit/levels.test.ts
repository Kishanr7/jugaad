import Ajv from 'ajv'
import { beforeAll, describe, expect, test } from 'vitest'
import { levels, dailies } from '../../src/levels'
import schema from '../../src/levels/level.schema.json'
import { legal } from '../../src/links'
import { anchor, cost, FLOOR, PARTS, SIN, WIDTH } from '../../src/parts'
import { createRun, initPhysics } from '../../src/sim'
import type { Build, Level, Kind, Part, Platform } from '../../src/types'
import { first, clue } from '../../src/clues'
import { NATURAL } from './natural'

const puzzles = [...levels, ...dailies]
const validate = new Ajv({ allErrors: true }).compile(schema)
beforeAll(initPhysics)

function result(level: Level, build: Build) {
  const run = createRun(level, build)
  try {
    let frame = run.frame()
    while (frame.status === 'running' && frame.step < level.limit) frame = run.step()
    return frame.status
  } finally {
    run.free()
  }
}

test('unique puzzle ids and full world and daily rosters', () => {
  expect(new Set(puzzles.map(l => l.id)).size).toBe(puzzles.length)
  for (const name of ['Gali', 'Chhat', 'Rasoi']) {
    expect(levels.filter(l => l.world === name).map(l=>l.id)).toEqual(Array.from({length:8},(_,i)=>name.toLowerCase()+(i+1)))
  }
  expect(dailies.map(l=>l.id)).toEqual(Array.from({length:24},(_,i)=>'daily'+(i+1)))
})

function corners(p:Part|Platform){
  const {w,h}='kind' in p?PARTS[p.kind]:p
  const r=p.rot??0,c=SIN[(r+6)%24],s=SIN[r]
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>({
    x:p.x+(x*w*c-y*h*s)/2,y:p.y+(x*w*s+y*h*c)/2
  }))
}

// Project both rectangles onto each edge normal. Touching edges are legal.
function clear(level:Level,p:Part){
  const a=corners(p)
  if(a.some(q=>q.x<0||q.y<0||q.x>WIDTH||q.y>FLOOR))return false
  return [...level.fixtures,...level.platforms].every(other=>{
    const b=corners(other)
    return [a,b].some(poly=>[0,1].some(i=>{
      const dx=poly[i+1].x-poly[i].x,dy=poly[i+1].y-poly[i].y
      const project=({x,y}:typeof a[number])=>x*dy-y*dx
      const u=a.map(project),v=b.map(project)
      return Math.max(...u)<=Math.min(...v)+1e-7||Math.max(...v)<=Math.min(...u)+1e-7
    }))
  })
}

function freeGroups(level:Level,build:Build){
  const seen=new Set<string>(),groups:Set<string>[]=[]
  for(const p of build.parts){
    if(seen.has(p.id))continue
    const group=new Set([p.id])
    for(const id of group){
      seen.add(id)
      for(const j of build.joints)if(j.kind==='nail'||j.kind==='hinge'){
        if(j.a===id)group.add(j.b)
        if(j.b===id)group.add(j.a)
      }
    }
    if(!level.fixtures.some(f=>group.has(f.id)))groups.push(group)
  }
  return groups
}

test.each(['Gali','Chhat','Rasoi'])('%s uses its silly parts in at least two machines', world=>{
  const uses=levels.filter(l=>l.world===world &&
    [l.solutions.cheap,l.solutions.obvious].some(b=>b.parts.some(p=>p.kind===l.silly)))
  expect(uses.length).toBeGreaterThanOrEqual(2)
})

describe.each(puzzles)('$id · $title', level => {
  const daily=level.id.startsWith('daily'), n=Number(level.id.match(/\d+$/)![0])
  const {cheap,obvious}=level.solutions
  test('introduces stock gradually and explains the new part',()=>{
    expect(clue(level)?.trim()).toBeTruthy()
    if(daily)return
    expect(first(level)?.trim()).toBeTruthy()
    if(level.id==='gali1')return
    const stock=(l:Level)=>(Object.keys(l.stock) as Kind[]).filter(k=>l.stock[k]!>0)
    // A part the player watched work on an earlier board, like the free goat in Gali 2, is not new.
    const helpers=(l:Level)=>l.fixtures.filter(f=>!f.fixed&&f.id!==l.goal?.target).map(f=>f.kind)
    const past=new Set(levels.filter(l=>l.world===level.world).slice(0,n-1).flatMap(l=>[...stock(l),...helpers(l)]))
    const fresh=stock(level).filter(k=>!past.has(k))
    expect(fresh.length).toBeLessThanOrEqual(n===1?3:1)
    if(n>1){
      // Round thirteen: on a slot board the part is the choice, so the first hint names none and
      // the second hint introduces the new part instead.
      const says=level.slots?clue(level):first(level)
      for(const k of fresh)expect([k,PARTS[k].name].some(s=>says.toLowerCase().includes(s.toLowerCase())),k).toBe(true)
    }
  })
  if(level.id!=='gali1')test('every cheap part earns its place',()=>{
    // Round twelve: Shuru's first steps (tutorial) take one to three parts, one per slot.
    // Round fourteen: a board in NATURAL (./natural.ts) keeps its plain first idea, however few parts.
    expect(cheap.parts.length).toBeGreaterThanOrEqual(level.tutorial||NATURAL[level.id]?1:daily?3:n===8?5:n>=6?4:n>=3?3:0)
    for(const p of cheap.parts){
      const parts=cheap.parts.filter(q=>q!==p)
      const joints=cheap.joints.filter(j=>j.a!==p.id&&j.b!==p.id)
      expect(result(level,{parts,joints}),p.id).toBe('failure')
    }
  })
  // A slot (round twelve, tutorial levels) sets each part's pose exactly, so nothing to shift.
  if(!['gali1','gali2'].includes(level.id)&&!level.tutorial)test('free assemblies survive at least three ten-pixel shifts',()=>{
    for(const group of freeGroups(level,cheap)){
      const wins=[[10,0],[-10,0],[0,10],[0,-10]].filter(([dx,dy])=>{
        const parts=cheap.parts.map(p=>group.has(p.id)?{...p,x:p.x+dx,y:p.y+dy}:p)
        return parts.every(p=>!group.has(p.id)||clear(level,p))&&result(level,{...cheap,parts})==='success'
      })
      expect(wins.length,[...group].join(',')).toBeGreaterThanOrEqual(3)
    }
  })
  test('schema, target, badge, prices and empty build', () => {
    const valid = validate(level)
    expect(valid, JSON.stringify(validate.errors)).toBe(true)
    expect(level.fixtures.some(f => f.id === level.goal!.target && !f.fixed)).toBe(true)
    // Round eleven: Gali 1 to 3 have no ✦ part. A goat can't help build a bridge.
    // Round fourteen: neither has Rasoi 3. A balloon pressed into the seesaw flung the ladoo for less
    // than the tyre, and the only other ✦ part new players could meet there, the cooker, fires itself up.
    if (['gali1','gali2','gali3','rasoi3'].includes(level.id) || level.tutorial) expect(level.silly).toBeUndefined()
    else {
      expect(['goat','cooker','mattress','charpai','umbrella','balloon']).toContain(level.silly)
      expect(level.stock[level.silly!]).toBeGreaterThan(0)
    }
    const { cheap, obvious } = level.solutions
    // A tutorial's obvious build is its cheap one, or (round thirteen) a dearer second answer.
    if (level.tutorial && JSON.stringify(obvious) === JSON.stringify(cheap)) expect(obvious).toEqual(cheap)
    else expect(cost(cheap)).toBeLessThan(cost(obvious))
    expect(result(level, { parts: [], joints: [] })).toBe('failure')
  })

  test.each(['obvious', 'cheap'] as const)('%s is buildable and wins', name => {
    const build = level.solutions[name]
    expect(legal(level, build)).toBe(true)
    const pieces = [...level.fixtures, ...build.parts]
    const ids = new Map(pieces.map(p => [p.id, p]))
    expect(ids.size).toBe(pieces.length)
    for (const p of build.parts) {
      const { w, h } = PARTS[p.kind]
      const c = Math.abs(SIN[(p.rot + 6) % 24]), s = Math.abs(SIN[p.rot])
      expect(Math.min(p.x, WIDTH - p.x)).toBeGreaterThanOrEqual((c * w + s * h) / 2)
      expect(Math.min(p.y, FLOOR - p.y)).toBeGreaterThanOrEqual((s * w + c * h) / 2)
    }
    for (const j of build.joints) {
      const a = ids.get(j.a)!, b = ids.get(j.b)!
      expect(a.id).not.toBe(b.id)
      expect([a.kind, b.kind]).not.toContain('goat')
      if (j.kind === 'hinge' || j.kind === 'nail') {
        const left = anchor(a, j.ai), right = anchor(b, j.bi)
        expect(left.x).toBeCloseTo(right.x, 6)
        expect(left.y).toBeCloseTo(right.y, 6)
      }
    }
    expect(result(level, build)).toBe('success')
  })
})
