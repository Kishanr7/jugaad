import { beforeAll, expect, test, vi } from 'vitest'
import { released } from '../rasoi-replays'
import { levels } from '../../src/levels'
import { archivedBoards, boardAt } from '../../src/levels/replaced'
import { decode, encode, legal } from '../../src/links'
import { cost } from '../../src/parts'
import { load, sandbox, save, score, unlocked, win } from '../../src/progress'
import { createRun, initPhysics } from '../../src/sim'

beforeAll(initPhysics)
test.each(released)('$title shares still win on their original watch-only board', async ({ id, title, hash, price }) => {
  const { level, build, stale } = await decode(hash, levels, sandbox)
  expect(stale).toBe(true)
  expect(level.title).toBe(title)
  expect(legal(level, build)).toBe(true)
  expect(cost(build)).toBe(price)
  const run = createRun(level, build)
  try {
    let f = run.frame()
    while (f.status === 'running' && f.step < level.limit) f = run.step()
    expect(f.status).toBe('success')
  } finally { run.free() }

  const current = levels.find(l => l.id === id)!
  const fresh = await decode(await encode(current, current.solutions.cheap), levels, sandbox)
  expect(fresh.stale).toBe(false)
  expect(fresh.level).toBe(current)
  expect(fresh.build.joints).toEqual(current.solutions.cheap.joints)
})

test('early v2 preview shares and saves with new parts or fixtures keep the new board', async () => {
  vi.stubGlobal('CompressionStream',undefined)
  try {
    for (const { id } of released) {
      // The board round seven's previews played. Round fourteen archived Rasoi 5's (rasoi5-v6), so
      // a preview machine opens there, watch-only, and a preview save moves its records there.
      const current = levels.find(l=>l.id===id)!, l = boardAt(id,3) ?? current, key = l===current ? id : l.id
      const b = l.solutions.cheap
      const hash = await encode(l,b)
      const wire = JSON.parse(Buffer.from(hash.slice(4),'base64url').toString())
      const read = () => decode('#c=u'+Buffer.from(JSON.stringify({...wire,l:id,v:2})).toString('base64url'),levels,sandbox)
      expect(await read()).toMatchObject({level:l,stale:l!==current})
      if(id==='rasoi1'){
        wire.p = []
        wire.j = [['hook',0,'cargo',0,0]]
        expect((await read()).level).toBe(l)
        wire.j[0][0] = 'missing'
        await expect(read()).rejects.toThrow()
      }
      vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify({builds:{[id]:b},tries:{[id]:2}})})
      const book=load()
      expect(book.builds[key]).toEqual(b)
      expect(book.tries[key]).toBe(2)
    }
  } finally { vi.unstubAllGlobals() }
})

test('v2 shares on unchanged levels and sandbox remain playable', async () => {
  // Round thirteen replaced Shuru 1, so the unchanged level here is the first one never archived.
  for (const l of [levels.find(l => !archivedBoards(l.id).length)!, sandbox]) {
    const wire = { v:2, l:l.id, w:1, p:[], j:[] }
    const url = '#c=u' + Buffer.from(JSON.stringify(wire)).toString('base64url')
    const data = await decode(url, [...levels, sandbox], sandbox)
    expect(data.level).toBe(l)
    expect(data.stale).toBe(false)
    expect(data.wind).toBe(l === sandbox)
  }
})

test('only replaced records retire, unlocks survive and fresh wins persist on reload', async () => {
  const old = load()
  Object.assign(old,{ muted:true, wind:true, bottomTray:true, rain:true, streak:7, lastDaily:10 })
  for (const { id, hash } of released) {
    const { level, build } = await decode(hash, levels, sandbox)
    old.builds[id] = build
    old.tries[id] = 2
    win(old, id, score(level, build), undefined, build)
  }
  for (const id of ['gali1','rasoi4','day10']) {
    const b = levels[0].solutions.cheap
    old.builds[id] = b
    old.tries[id] = 1
    win(old, id, score(levels[0], b), undefined, b)
  }
  const store = new Map([['jugaad.2', JSON.stringify(old)]])
  vi.stubGlobal('localStorage', {
    getItem:(k:string) => store.get(k) ?? null,
    setItem:(k:string,v:string) => store.set(k,v),
  })
  try {
    const book = load()
    expect(book).toMatchObject({ muted:true, wind:true, bottomTray:true, rain:true, streak:7, lastDaily:10 })
    for (const field of ['builds','winners','tries','best'] as const) {
      for (const { id } of released) {
        expect(book[field][id]).toBeUndefined()
        expect(book[field][id+'-v2']).toEqual(old[field][id])
      }
      for (const id of ['gali1','rasoi4','day10']) expect(book[field][id]).toEqual(old[field][id])
    }
    expect(unlocked(book,'rasoi2')).toBe(true)
    expect(unlocked(book,'rasoi6')).toBe(true)
    expect(unlocked(book,'rasoi7')).toBe(false)
    expect(load()).toEqual(book)
    for (const { id } of released) {
      const l = levels.find(l => l.id === id)!
      const b = l.solutions.cheap
      book.tries[id] = 1
      book.builds[id] = b
      win(book,id,score(l,b),undefined,b)
    }
    expect(save(book)).toBe(true)
    expect(load()).toEqual(book)
  } finally { vi.unstubAllGlobals() }
})
