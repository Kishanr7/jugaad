import { test,expect } from 'vitest'
import { levels, dailies } from '../../src/levels'
import { clue } from '../../src/clues'
import { joints, objective, pieceTip, use } from '../../src/guide'
import { JOINTS, PARTS } from '../../src/parts'

test('each build has a goal, an actionable clue and complete part descriptions',()=>{
  expect(Object.keys(use).sort()).toEqual(Object.keys(PARTS).sort())
  expect(Object.keys(joints).sort()).toEqual(Object.keys(JOINTS).sort())
  for(const l of [...levels,...dailies]){
    const text=objective(l),g=l.goal!
    expect(text,l.id).toContain('green')
    expect(text,l.id).not.toContain('undefined')
    expect(clue(l),l.id).toMatch(/\S+ \S+ \S+/)
    if(g.kind==='carry')expect(text).toContain('35°')
    if(g.kind==='carry')expect(text).toContain(PARTS[l.fixtures.find(f=>f.id===g.target)!.kind].name.toLowerCase())
    if(g.kind==='hold')expect(text).toContain(g.holdSteps!/60+' seconds')
    if(!l.power&&l.powerAfter)expect(pieceTip('fan',l)).toContain(l.powerAfter/60+' s')
    else if(!l.power)expect(pieceTip('fan',l)).toContain('No fan power')
    else expect(pieceTip('fan',l)).toContain('Blows')
  }
})
