import { test,expect } from 'vitest'
import { Editor } from '../../src/editor'
import { sandbox,empty } from '../../src/progress'
import { cost } from '../../src/parts'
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
