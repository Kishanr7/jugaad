import {beforeAll,expect,test} from 'vitest'
import {Review} from '../../src/review'
import {levels} from '../../src/levels'
import {initPhysics,createRun} from '../../src/sim'
import {sandbox,empty} from '../../src/progress'
beforeAll(initPhysics)
test('scrubbing shows exact poses, resumes at the frontier and never repeats a win',()=>{
  const level=levels[0], run=createRun(level,level.solutions.cheap)
  try{
    const r=new Review(run)
    for(let i=0;i<40;i++) r.next()
    const held=r.view
    expect(r.seek(-1).step).toBe(0)
    expect(run.frame()).toBe(held)
    for(let i=0;i<40;i++)r.next()
    expect(r.view).toBe(held)
    expect(r.next().step).toBe(41)
    while(r.view.status==='running')r.next()
    const final=r.view
    expect(final.status).toBe('success')
    expect(r.path(level.goal!.target).length).toBeGreaterThan(2)
    r.seek(final.step-1)
    expect(r.next()).toBe(final)
    expect(r.next()).toBe(final)
  }finally{run.free()}
})
test('sandbox reuses the oldest slots and clamps the playhead',()=>{
  const r=createRun(sandbox,empty())
  try{
    const tape=new Review(r)
    for(let i=0;i<2000;i++)tape.next()
    expect(tape.seek(0).step).toBe(920)
    expect(tape.seek(2222).step).toBe(2000)
  }finally{r.free()}
})
test('the highlight finds the best pass without moving the playhead',()=>{
  const level=levels.find(l=>l.id==='gali2')!
  const run=createRun(level,level.solutions.cheap)
  try{
    const r=new Review(run)
    while(r.view.status==='running')r.next()
    const end=r.view
    r.seek(0)
    expect(r.highlight(level.goal!)).toBe(end)
    expect(r.highlight({...level.goal!,x:end.poses[level.goal!.target].x})).toBe(end)
    expect(r.cursor).toBe(0)
  }finally{run.free()}
})
