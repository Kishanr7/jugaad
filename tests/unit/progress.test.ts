import { expect, test, vi } from 'vitest'
import { dailyFor, dailyText, dayNumber, empty, load, sandbox, score, unlocked, win } from '../../src/progress'
import { decode, encode, legal, VERSION } from '../../src/links'
import { cost } from '../../src/parts'
import type { Build } from '../../src/types'
const b:Build={parts:[{id:'p',kind:'plank',x:190,y:300,rot:23},{id:'q',kind:'brick',x:230,y:301,rot:5,flip:true}],joints:[{kind:'rope',a:'p',ai:0,b:'q',bi:4}]}
const level={...sandbox,id:'demo',solutions:{obvious:b,cheap:b},silly:'brick' as const}
test('prices include joints, caps and stock are enforced',()=>{
  expect(cost(b)).toBe(20)
  expect(legal({...level,budget:19},b)).toBe(false)
  expect(legal({...level,budget:20},b)).toBe(true)
  expect(legal({...level,stock:{brick:1}},b)).toBe(false)
})
test('UTC rotation, streak and spoiler-free text',()=>{
  expect(dayNumber(Date.parse('2026-12-18T23:59:59Z'))).toBe(1)
  expect(dayNumber(Date.parse('2026-12-19T00:00:00Z'))).toBe(2)
  expect(dailyFor([level,sandbox],15)).toBe(level)
  const book=load()
  for(const n of [1,2,2]) win(book,'d',score(level,b),n)
  expect(book.streak).toBe(2)
  win(book,'d',score(level,b),4)
  expect(book.streak).toBe(1)
  expect(dailyText(14,b,2)).toContain('Jugaad #14 ✅ ₹20 · 2 parts · 2 tries')
})
test('star thresholds and badge survive a better score and a tie',()=>{
  const book=load()
  const s=score(level,b)
  expect(s.stars).toBe(3)
  expect(score(level,{...b,parts:[...b.parts,{...b.parts[1],kind:'roller'}]}).stars).toBe(2)
  expect(score(level,{...b,parts:[...b.parts,b.parts[0]]}).stars).toBe(1)
  win(book,'l',s)
  win(book,'l',{...s,count:1,badge:false})
  expect(book.best.l).toMatchObject({count:1,badge:true})
  expect(score(level,empty()).champion).toBe(true)
})
test('the cheapest successful machine survives edits and more costly wins',()=>{
  const book=load(),first=structuredClone(b)
  expect(win(book,'test',score(level,first),undefined,first)).toBe(true)
  first.parts[0].x+=50
  first.parts.push({...b.parts[1],id:'last'})
  expect(win(book,'test',score(level,first),undefined,first)).toBe(false)
  expect(book.winners.test).toEqual(b)
  const cheap={parts:[b.parts[0]],joints:[]}
  expect(win(book,'test',score(level,cheap),undefined,cheap)).toBe(true)
  expect(book.winners.test).toEqual(cheap)
})
test('replay round-trip, sandbox wind, missing levels and rejected overspend',async()=>{
  const hash=await encode(level,b)
  expect(hash).toMatch(/^#c=z/)
  expect((await decode(hash,[level],sandbox)).build).toEqual({...b,parts:[{...b.parts[0],flip:false},b.parts[1]]})
  expect((await decode(hash,[],sandbox)).stale).toBe(true)
  expect((await decode(await encode(sandbox,b,true),[sandbox],sandbox)).wind).toBe(true)
  await expect(decode(hash,[{...level,budget:1}],sandbox)).rejects.toThrow()
  await expect(decode('#c=zxxx',[level],sandbox)).rejects.toThrow()
})
test('a solve or five attempts opens only the next key in its world',()=>{
  const book=load()
  // Round twelve: a new save opens Shuru 1. Shuru 6 then opens the first puzzle of every other world.
  for(const id of ['shuru1','sandbox','daily12'])expect(unlocked(book,id)).toBe(true)
  for(const id of ['gali1','chhat1','rasoi1'])expect(unlocked(book,id)).toBe(false)
  book.tries.shuru6=5
  for(const id of ['gali1','chhat1','rasoi1'])expect(unlocked(book,id)).toBe(true)
  book.tries.gali1=4
  expect(unlocked(book,'gali2')).toBe(false)
  book.tries.gali1++
  expect(unlocked(book,'gali2')).toBe(true)
  expect(unlocked(book,'gali3')).toBe(false)
  expect(unlocked(book,'chhat2')).toBe(false)
  win(book,'chhat1',score(level,b))
  expect(unlocked(book,'chhat2')).toBe(true)
  expect(unlocked(book,'rasoi2')).toBe(false)
})
test('the new roster inherits only four preferences from the old save',()=>{
  const settings={muted:true,wind:true,rain:true,bottomTray:true}
  const old={...settings,streak:5,lastDaily:12,tries:{gali1:5},best:{gali1:score(level,b)},builds:{gali1:b},winners:{gali1:b}}
  const store=new Map([['jugaad.1',JSON.stringify(old)]])
  vi.stubGlobal('localStorage',{
    getItem:(k:string)=>store.get(k)??null,
    setItem:(k:string,v:string)=>store.set(k,v),
    removeItem:(k:string)=>store.delete(k)
  })
  try{
    const migrated=load()
    expect(migrated).toEqual({...settings,streak:0,lastDaily:0,tries:{},best:{},builds:{},winners:{}})
    expect(store.has('jugaad.1')).toBe(false)
    expect(JSON.parse(store.get('jugaad.4')!)).toEqual({...migrated,revision:VERSION})
    expect(load()).toEqual(migrated)
  }finally{vi.unstubAllGlobals()}
})
test('v1 replays on reused ids stay watch-only and omit obsolete fixture joints',async()=>{
  const wire={l:level.id,w:0,p:[['p1',0,210,300,0,0]],j:[['oldPeg',0,'p1',0,0]]}
  const read=(v:number)=>decode('#c=u'+Buffer.from(JSON.stringify({...wire,v})).toString('base64url'),[level],sandbox)
  const data=await read(1)
  expect(data.level).toBe(level)
  expect(data.stale).toBe(true)
  expect(data.build.parts).toHaveLength(1)
  expect(data.build.joints).toEqual([])
  await expect(read(VERSION)).rejects.toThrow()
})
test('plain base64url fallback retains the current version and rejects oversized or invalid data',async()=>{
  vi.stubGlobal('CompressionStream',undefined)
  try{
    const hash=await encode(sandbox,b,true)
    expect(hash).toMatch(/^#c=u[\w-]+$/)
    expect((await decode(hash,[sandbox],sandbox)).wind).toBe(true)
    const raw=JSON.parse(Buffer.from(hash.slice(4),'base64url').toString())
    expect(raw.v).toBe(VERSION)
    const read=(value:string)=>decode('#c=u'+Buffer.from(value).toString('base64url'),[sandbox],sandbox)
    await expect(read(JSON.stringify(raw).padEnd(64001))).rejects.toThrow()
    await expect(read(JSON.stringify({...raw,v:null}))).rejects.toThrow()
    await expect(read(JSON.stringify({...raw,j:[[]]}))).rejects.toThrow()
  } finally {vi.unstubAllGlobals()}
})
test('reject an expanded compressed payload exceeding the plain limit',async()=>{
  const raw=JSON.stringify({v:1,l:'sandbox',w:0,p:[],j:[]}).padEnd(64001)
  const {deflateRawSync}=await import('node:zlib')
  await expect(decode('#c=z'+deflateRawSync(raw).toString('base64url'),[],sandbox)).rejects.toThrow()
})
test('a shared goat cannot be joined, even in an older replay or as a fixture',async()=>{
  const goat={...b.parts[0],kind:'goat' as const}
  const hash=await encode(sandbox,{...b,parts:[goat,b.parts[1]]})
  await expect(decode(hash,[sandbox],sandbox)).rejects.toThrow()
  await expect(decode(hash,[],sandbox)).rejects.toThrow()
  const fixed={...sandbox,fixtures:[goat]}
  await expect(decode(await encode(fixed,{...b,parts:[b.parts[1]]}),[fixed],sandbox)).rejects.toThrow()
})
