import { beforeAll, expect, test } from 'vitest'
import { levels } from '../../src/levels'
import { pathCue } from '../../src/pathCue'
import { marks, previewPath } from '../../src/preview'
import { empty } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'

beforeAll(initPhysics)
test('hidden, stationary and visible cargo paths have distinct, spoiler-free explanations',()=>{
  const cue=(id:string)=>{
    const level=levels.find(l=>l.id===id)!
    const path=previewPath(level,empty(),createRun)
    return pathCue(level,path,marks(path))
  }
  expect(cue('gali1')).toMatch(/Dots show the ladoo.*1 s/)
  expect(cue('gali7')).toBe('Path hidden near the goal')
  const gali1=levels.find(l=>l.id==='gali1')!,still={points:[],steps:60,stop:'cap' as const}
  expect(pathCue(gali1,still,[])).toContain('barely moves')
  // Round twelve: a goat needs more than a second to reach its load, and a first-steps board has
  // one answer, so neither says the cargo barely moves.
  expect(pathCue(gali1,still,[],['plank','goat'])).toBe('')
  expect(pathCue(levels.find(l=>l.id==='shuru4')!,still,[])).toBe('')
  for(const id of ['gali4','chhat1','chhat2','chhat3','chhat5','chhat6','rasoi1']){
    expect(cue(id),id).toMatch(/Short path|Path hidden|barely moves/)
  }
})
