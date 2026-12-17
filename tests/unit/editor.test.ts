import { test,expect } from 'vitest'
import { Editor } from '../../src/editor'
import { sandbox,empty } from '../../src/progress'
import { anchor, cost } from '../../src/parts'
const level={...sandbox,fixtures:[{kind:'brick' as const,id:'peg',fixed:true,x:210,y:260,rot:0}]}
test('snap, cycle, rotate around nail, undo and redo',()=>{
  const e=new Editor(level,empty(),()=>{})
  e.begin('plank'); e.move({x:337,y:266},15); e.drop()
  expect(e.part?.x).toBe(333)
  expect(cost(e.build)).toBe(14)
  for(const k of ['hinge','rope','band','nail']){ e.cycle(0);expect(e.build.joints[0].kind).toBe(k) }
  e.modify('rotate')
  expect(e.part?.rot).toBe(1)
  e.modify('delete');expect(e.build).toEqual(empty())
  e.undo();expect(e.build.parts).toHaveLength(1)
  e.undo(true);expect(e.build).toEqual(empty())
})
test('auto-nail cannot bypass budget, goat stays grounded',()=>{
  const e=new Editor({...level,budget:12},empty(),()=>{})
  e.begin('plank'); e.move({x:337,y:266},15); expect(e.drop()).toBe(false)
  expect(e.build).toEqual(empty())
  e.level=level
  e.begin('goat'); e.move({x:330,y:180},15); e.drop()
  expect(e.part?.y).toBe(510)
})
test('a single drop closes a span at both ends and respects the remaining budget',()=>{
  const posts=[level.fixtures[0],{...level.fixtures[0],id:'right',x:456}]
  for(const budget of [14,16]){
    const e=new Editor({...level,fixtures:posts,budget},empty(),()=>{})
    e.begin('plank');e.move({x:335,y:265},15)
    expect(e.previewJoints).toHaveLength(budget===16?2:1)
    expect(e.previewCost()).toEqual(budget)
    expect(e.build).toEqual(empty())
    expect(e.drop()).toBe(true)
    expect(e.part?.x).toEqual(333)
    if(budget===16){
      expect(e.modify('rotate')).toBe(false)
      expect(e.part?.rot).toEqual(0)
    }
    e.undo()
    expect(e.build).toEqual(empty())
  }
})
test('move an assembly as a unit, retain a band, detach one piece deliberately, undo',()=>{
  const e=new Editor(sandbox,empty(),()=>{})
  for(const x of [270,450,630,1000]){
    e.begin('plank');e.move({x,y:250},15);e.drop()
  }
  e.cycle(0)
  const dot=(id:string)=>e.allDots.find(d=>d.id===id&&d.i===0)!
  e.connect(dot('p2'));e.connect(dot('p3'),'band')
  const original=e.build
  e.begin('plank',e.build.parts[1]);e.move({x:120,y:300},15)
  expect(e.items.map(p=>p.x)).toEqual([90,270,450,1000])
  expect(e.previewJoints).toEqual(original.joints)
  expect(e.build.parts[0].x).toBe(270)
  e.drop()
  expect(e.build.joints.map(j=>j.kind)).toEqual(['hinge','nail','band'])
  e.begin('plank',e.build.parts[1]);e.move({x:270,y:410},15,true);e.drop()
  expect(e.build.joints.map(j=>j.kind)).toEqual(['band'])
  expect(e.build.parts.map(p=>p.y)).toEqual([300,410,300,250])
  e.undo();e.undo()
  expect(e.build).toBe(original)
})
test('returning to a fixture preserves a hinge and does not consume undo',()=>{
  const e=new Editor({...level,budget:16},empty(),()=>{})
  e.begin('plank');e.move({x:333,y:260},15);e.drop()
  e.cycle(0)
  const before=e.build
  e.begin('plank',e.part);e.move({x:350,y:300},15);e.move({x:331,y:258},15)
  expect(e.previewJoints).toEqual(before.joints)
  expect(e.drop()).toBe(false)
  expect(e.build).toBe(before)
  e.undo()
  expect(e.build.joints[0].kind).toBe('nail')
})
test('rotate a carried part in both directions before releasing',()=>{
  const e=new Editor(sandbox,empty(),()=>{})
  e.begin('plank');e.rotateHeld(-1);e.move({x:400,y:320},15)
  expect(e.draft?.rot).toBe(23)
  e.rotateHeld(1);e.move({x:400,y:320},15)
  expect(e.draft?.rot).toBe(0)
  expect(e.drop()).toBe(true)
  expect(e.past).toHaveLength(1)
})
test('preview a turn around the first pin, carrying the far end with no history until release',()=>{
  const e=new Editor(level,empty(),()=>{})
  for(const x of [333,513]){
    e.begin('plank');e.move({x,y:260},15);e.drop()
  }
  const original=e.build
  e.begin('plank',original.parts[0]);e.turn(3)
  expect(e.build).toBe(original)
  expect(e.draft?.rot).toBe(3)
  expect(e.items[2].rot).toBe(3)
  const checkPins=()=>{
    for(const j of e.previewJoints){
      const a=anchor(e.items.find(p=>p.id===j.a)!,j.ai),b=anchor(e.items.find(p=>p.id===j.b)!,j.bi)
      expect(a.x).toBeCloseTo(b.x);expect(a.y).toBeCloseTo(b.y)
    }
  }
  checkPins()
  e.cancel()
  expect(e.build).toBe(original)
  e.begin('plank',original.parts[0]);e.turn(3);e.drop()
  e.modify('flip')
  checkPins()
  e.undo();e.undo()
  expect(e.build).toBe(original)
})
