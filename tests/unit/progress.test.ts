import { expect, test, vi } from 'vitest'
import { dailyFor, dailyText, dayNumber, empty, load, sandbox, score, win } from '../../src/progress'
import { decode, encode, legal } from '../../src/links'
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
  expect(dayNumber(Date.parse('2026-12-17T23:59:59Z'))).toBe(1)
  expect(dayNumber(Date.parse('2026-12-18T00:00:00Z'))).toBe(2)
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
test('plain base64url fallback retains version 1 and rejects oversized or invalid data',async()=>{
  vi.stubGlobal('CompressionStream',undefined)
  try{
    const hash=await encode(sandbox,b,true)
    expect(hash).toMatch(/^#c=u[\w-]+$/)
    expect((await decode(hash,[sandbox],sandbox)).wind).toBe(true)
    const raw=JSON.parse(Buffer.from(hash.slice(4),'base64url').toString())
    expect(raw.v).toBe(1)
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
