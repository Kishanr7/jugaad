import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { levels } from '../../src/levels'
import { load, save, score, win } from '../../src/progress'

// Round twelve put Shuru first in the list, so these name Gali 1 and 2 by id.
const byId=(id:string)=>levels.find(l=>l.id===id)!
const g=byId('gali1'), cheap=g.solutions.cheap, other=g.solutions.obvious
let store:Map<string,string>
beforeEach(()=>{
  store=new Map()
  vi.stubGlobal('localStorage',{
    getItem:(k:string)=>store.get(k)??null,
    setItem:(k:string,v:string)=>store.set(k,v),
  })
})
afterEach(()=>vi.unstubAllGlobals())

test('a stale round-nine tab cannot undo a new win or path setting',()=>{
  const old={revision:4,tries:{gali2:3},wind:true,muted:false}
  store.set('jugaad.3',JSON.stringify(old))
  const book=load()
  expect(store.get('jugaad.3')).toBe(JSON.stringify(old))
  expect(book.tries.gali2).toBe(3)
  book.pathOff=true
  win(book,g.id,score(g,cheap),undefined,cheap)
  expect(save(book)).toBe(true)
  store.set('jugaad.3',JSON.stringify({...old,muted:true}))
  expect(load()).toEqual(book)
  expect(load().winners.gali1).toEqual(cheap)
})

test('two current tabs preserve unrelated settings, drafts, tries, daily streak and the best machine',()=>{
  const first=load(), second=load()
  first.pathOff=true
  first.tries.gali1=1
  first.builds.gali1=cheap
  win(first,g.id,score(g,cheap),11,cheap)
  expect(save(first)).toBe(true)
  second.muted=true
  second.tries.gali1=1
  second.builds.gali2=byId('gali2').solutions.cheap
  win(second,g.id,score(g,other),11,other)
  expect(save(second)).toBe(true)
  first.rain=true
  expect(save(first)).toBe(true)
  expect(load()).toMatchObject({muted:true,pathOff:true,rain:true,tries:{gali1:2},lastDaily:11,streak:1,
    builds:{gali1:cheap,gali2:byId('gali2').solutions.cheap},best:{gali1:{stars:3}},winners:{gali1:cheap}})
})

test('editing one live draft from a stale tab leaves the other machine intact',()=>{
  const a=load(), b=load()
  a.builds.gali1=cheap
  save(a)
  b.builds.gali2=byId('gali2').solutions.obvious
  save(b)
  a.builds.gali1=other
  save(a)
  expect(load().builds).toEqual({gali1:other,gali2:byId('gali2').solutions.obvious})
})
