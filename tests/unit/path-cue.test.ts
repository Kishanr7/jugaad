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
  expect(pathCue(levels[0],{points:[],steps:60,stop:'cap'},[])).toContain('barely moves')
  for(const id of ['gali4','chhat1','chhat2','chhat3','chhat5','chhat6','rasoi1']){
    expect(cue(id),id).toMatch(/Short path|Path hidden|barely moves/)
  }
})
