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
    // Round nine: the rule is said in plain words. Carry goals warn about tipping over
    // (the 35° limit is in the cargo's own part tip); held goals point at the gold gauge.
    if(g.kind==='carry')expect(text).toContain('without tipping it over')
    if(g.kind==='carry')expect(text).toContain(PARTS[l.fixtures.find(f=>f.id===g.target)!.kind].name.toLowerCase())
    if(g.kind==='hold'||(g.holdSteps??1)>1)expect(text).toContain('until the gold bar fills')
    if(!l.power&&l.powerAfter)expect(pieceTip('fan',l)).toContain(l.powerAfter/60+' s')
    else if(!l.power)expect(pieceTip('fan',l)).toContain('No fan power')
    else expect(pieceTip('fan',l)).toContain('Blows')
  }
})
