import { cost, JOINTS, PARTS } from './parts'
import { legal } from './links'
import { archivedBoards, archivedById, replaced, REVISION, stockBefore, trimmed, usesPreviewLayout } from './levels/replaced'
import { levels } from './levels'
import { cleanRivals, mergeRivals, type Rivals } from './rival'
import type { Build, JointKind, Kind, Level } from './types'

export const DAILY_EPOCH = '2026-12-18T00:00:00Z'
export const site = (import.meta.env.VITE_SITE_URL || 'https://jugaad.kishanr7.com').replace(/\/+$/, '')
export const empty = (): Build => ({parts:[], joints:[]})
export const dayNumber = (now = Date.now()) => 1 + Math.floor((now - Date.parse(DAILY_EPOCH)) / 86400000)
// Day n plays puzzle n while the pool lasts, so past days and their saved results keep their
// puzzle. After the last one the pool repeats in the same order: every puzzle comes back exactly
// pool.length days later, the longest gap any rotation can give, so with 15 or more puzzles none
// repeats within 14 days and no two days in a row ever share one. Odd input (a clock before the
// epoch, a fraction, NaN) still lands on a real puzzle.
export function dailyIndex(count: number, number: number) {
  if (!(count > 0)) return -1
  const n = Number.isFinite(number) ? Math.floor(number) : 1
  return ((n - 1) % count + count) % count
}
export function dailyFor(pool: Level[], number: number) {
  return pool[dailyIndex(pool.length, number)]
}
export const sandbox: Level = {
  id:'sandbox', title:'Sandbox', world:'Gali', task:'Build anything', budget:30000,
  stock:Object.fromEntries(Object.keys(PARTS).map(k => [k,149])) as Record<Kind,number>,
  silly:'goat', power:true, limit:0, fixtures:[], goal:null,
  platforms:[{id:'bench',x:170,y:420,w:282,h:26},{id:'step',x:1020,y:310,w:212,h:28,rot:22}],
  solutions:{obvious:empty(), cheap:empty()}
}
export interface Score { rupees:number; count:number; stars:number; badge:boolean; champion:boolean }
// A new field here also needs a line in readProgress and merge (src/progressFile.ts), or a progress file drops it.
export interface RecordBook {
  builds: Record<string, Build>
  best: Record<string, Score>
  winners: Record<string, Build>
  bottomTray?: boolean
  // Round ten: the look-ahead path is on unless this is set. Absent in older saves.
  pathOff?: boolean
  // Round eleven: the rope and band kinds whose one-time "New join" line this save has seen. Absent in older saves.
  joinsMet?: JointKind[]
  // The parts whose one-time scene has played to its end on this save. Absent in older saves, which see each once.
  partsMet?: Kind[]
  // Round thirteen: a friend's daily price per day, from their shared link. Absent in older saves.
  rivals?: Rivals
  tries: Record<string, number>
  lastDaily: number
  streak: number
  muted: boolean
  wind: boolean
  rain: boolean
}
// Round twelve: Shuru comes first. Its last puzzle, solved or tried five times, opens the first
// puzzle of Gali, Chhat and Rasoi. A save that already holds a result, a try or a build on any Gali, Chhat
// or Rasoi board (archived ones too) predates Shuru: it keeps every world open as before and may
// play Shuru's puzzles in any order. Dailies and the sandbox don't count, so a new player who
// tries the daily first still starts in Shuru.
export const SHURU_LAST='shuru6'
export function veteran(book:RecordBook) {
  const campaign=(table:Record<string,unknown>)=>Object.keys(table).some(id=>/^(gali|chhat|rasoi)\d+(-v\d+)?$/.test(id))
  // A build left on a campaign board, even one never run, also marks a save from before Shuru.
  return campaign(book.best)||campaign(book.tries)||campaign(book.builds)
}
export function unlocked(book:RecordBook,id:string) {
  const key=/^(shuru|gali|chhat|rasoi)(\d+)$/.exec(id)
  if(!key)return true
  const cleared=(key:string)=>!!book.best[key]||book.tries[key]>=5
  // A puzzle counts as cleared on its current board or on any board a later round archived.
  const done=(key:string)=>cleared(key)||archivedBoards(key).some(old=>cleared(old.id))
  if(key[2]==='1')return key[1]==='shuru'||veteran(book)||done(SHURU_LAST)
  if(key[1]==='shuru'&&veteran(book))return true
  return done(key[1]+(Number(key[2])-1))
}
export const blank=():RecordBook=>({builds:{},best:{},winners:{},tries:{},lastDaily:0,streak:0,muted:false,wind:false,rain:false})
// Older tabs still write their whole book on mute. Import once and leave their
// key alone. Storage generations are independent of the shared board revision.
const saveKey='jugaad.4'
const snapshots=new WeakMap<RecordBook,string|null>()
function readable(b:Build) {
  const dot=(n:number)=>Number.isInteger(n)&&n>=0&&n<=4
  return Array.isArray(b?.parts)&&b.parts.length<150&&Array.isArray(b.joints)&&b.joints.length<=280
    && b.parts.every(p=>p&&typeof p.id==='string'&&typeof p.kind==='string'&&Object.hasOwn(PARTS,p.kind)
      &&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isInteger(p.rot)&&p.rot>=0&&p.rot<24)
    && b.joints.every(j=>j&&typeof j.a==='string'&&typeof j.b==='string'
      &&typeof j.kind==='string'&&Object.hasOwn(JOINTS,j.kind)&&dot(j.ai)&&dot(j.bi))
}
// Discard only the damaged entry. A malformed draft must not abort migration
// of a valid winner, another level, or the daily streak.
function checkRecords(book:RecordBook) {
  for(const key of ['best','tries','builds','winners'] as const){
    const table=book[key]
    if(!table||typeof table!=='object'||Array.isArray(table))book[key]={}
  }
  for(const table of [book.builds,book.winners]){
    for(const [id,b] of Object.entries(table))if(!readable(b))delete table[id]
  }
  // Settings that are on or off. Anything else (a string, a number) reads as unset.
  for(const key of ['bottomTray','pathOff'] as const)if(Object.hasOwn(book,key)&&typeof book[key]!=='boolean')delete book[key]
  // A list of joint kinds. Unknown entries go; anything that isn't a list reads as unset.
  if(Object.hasOwn(book,'joinsMet')){
    if(Array.isArray(book.joinsMet))book.joinsMet=[...new Set(book.joinsMet.filter(k=>typeof k==='string'&&Object.hasOwn(JOINTS,k)))]
    else delete book.joinsMet
  }
  if(Object.hasOwn(book,'partsMet')){
    if(Array.isArray(book.partsMet))book.partsMet=[...new Set(book.partsMet.filter(k=>typeof k==='string'&&Object.hasOwn(PARTS,k)))]
    else delete book.partsMet
  }
  // Friend prices from the last month only.
  if(Object.hasOwn(book,'rivals')){
    const kept=cleanRivals(book.rivals,dayNumber())
    if(kept)book.rivals=kept
    else delete book.rivals
  }
}
// Archive the replaced puzzles of every later round, retaining unlocks without awarding
// their stars or offering their machines on the new boards. All other keys stay put.
// The oldest revision goes first, so a record moves to the board that was live when it was saved.
// With `base`, the book is what an older tab wrote over this tab's current save (see reconcile):
// it carries this tab's current-board records too. Those, equal to the ones in `base`, stay put,
// and only the tries past base's count move. What the older tab changed moves to the old board.
function archive(book:RecordBook,from:number,mixed:boolean,base?:Partial<RecordBook>) {
  for(const revision of [...replaced.keys()].sort((a,b)=>a-b)){
    if(revision<=from)continue
    for(const [id,old] of replaced.get(revision)!){
      const same=(key:'builds'|'winners'|'best')=>!!base&&JSON.stringify(base[key]?.[id])===JSON.stringify(book[key][id])
      const machine=(same('winners')?undefined:book.winners[id])??(same('builds')?undefined:book.builds[id])
      // Early round-eight previews shared the key. A round-seven save could
      // retain a newer win with familiar kinds but more pieces than it stocked.
      if(machine&&(usesPreviewLayout(old,machine.parts,machine.joints)||(mixed&&!legal(old,machine))))continue
      if(!base){
        const tables:Record<string,Build|Score|number>[]=[book.builds,book.winners,book.best,book.tries]
        for(const records of tables){
          if(!Object.hasOwn(records,id))continue
          records[old.id]=records[id]
          delete records[id]
        }
        continue
      }
      if(Object.hasOwn(book.builds,id)&&!same('builds')){
        book.builds[old.id]=book.builds[id]
        if(base.builds?.[id])book.builds[id]=base.builds[id]
        else delete book.builds[id]
      }
      // The best score and its machine move together, keeping the better of two old-board records.
      if((Object.hasOwn(book.best,id)||Object.hasOwn(book.winners,id))&&!(same('best')&&same('winners'))){
        const result=book.best[id],machine=book.winners[id]
        if(result&&book.best[old.id])win(book,old.id,result,undefined,machine)
        else if(result){book.best[old.id]=result;if(machine)book.winners[old.id]=machine}
        else if(machine&&!book.winners[old.id])book.winners[old.id]=machine
        delete book.best[id];delete book.winners[id]
        if(base.best?.[id])book.best[id]=base.best[id]
        if(base.winners?.[id])book.winners[id]=base.winners[id]
      }
      const tries=(book.tries[id]??0)-(base.tries?.[id]??0)
      if(tries>0){
        book.tries[old.id]=(book.tries[old.id]??0)+tries
        if(base.tries?.[id])book.tries[id]=base.tries[id]
        else delete book.tries[id]
      }
    }
  }
}
// Round ten trimmed some early trays without changing a board. A draft that needs a part the
// tray lost keeps everything else: only the parts past the tray's new count of that kind go,
// with the joints that held them. A best machine can't be part-restored (it would no longer be
// the machine that scored), so a winner that needs a lost part is dropped whole. Its score,
// stars, tries and the unlocks they earn stay valid on the unchanged board. Running it again
// changes nothing, since what is left fits the tray.
function dropTrimmed(book:RecordBook) {
  let dropped=false
  for(const [id,lost] of Object.entries(trimmed)){
    // A trimmed board may since be archived (rasoi3-v6): its records moved there first.
    const level=levels.find(l=>l.id===id)??archivedById.get(id)
    if(!level)continue
    const before={...level,stock:stockBefore(level)}
    const stale=(b:Build|undefined)=>!!b&&!legal(level,b)&&legal(before,b)
    if(stale(book.winners[id])){delete book.winners[id];dropped=true}
    const draft=book.builds[id]
    if(!stale(draft))continue
    const kept=trimDraft(level,lost,draft)
    if(kept)book.builds[id]=kept
    else delete book.builds[id]
    dropped=true
  }
  return dropped
}
/** A draft without the parts of the trimmed kinds past what the tray holds now, nor their joints. */
export function trimDraft(level:Level,lost:Partial<Record<Kind,number>>,draft:Build):Build|undefined {
  const count:Partial<Record<Kind,number>>={},gone=new Set<string>()
  for(const p of draft.parts){
    if(!Object.hasOwn(lost,p.kind))continue
    count[p.kind]=(count[p.kind]??0)+1
    if(count[p.kind]!>(level.stock[p.kind]??0))gone.add(p.id)
  }
  const kept={parts:draft.parts.filter(p=>!gone.has(p.id)),joints:draft.joints.filter(j=>!gone.has(j.a)&&!gone.has(j.b))}
  return legal(level,kept)?kept:undefined
}
// What load does to a stored book before using it: clean damaged entries, move records saved
// against an older board to its archived id, and drop machines that need a part a tray lost.
// Save's merge runs the same steps on what another tab wrote, since that tab may still run an
// older build that writes an older revision after this one migrated.
export function migrate(book:RecordBook,revision:unknown,rasoiRevision?:unknown,base?:Partial<RecordBook>){
  checkRecords(book)
  const from=Number(rasoiRevision??revision??2)
  if(from<REVISION)archive(book,from,rasoiRevision!=null&&revision!=null,base)
  return {from,dropped:dropTrimmed(book)}
}
export function load(): RecordBook {
  const clean=blank()
  try {
    const current=localStorage.getItem(saveKey)
    const raw=current??localStorage.getItem('jugaad.3')??localStorage.getItem('jugaad.2')
    if(raw){
      const {revision,rasoiRevision,...records}=JSON.parse(raw)
      const book:RecordBook={...clean,...records}
      const {from,dropped}=migrate(book,revision,rasoiRevision)
      snapshots.set(book,current)
      if(current===null||from<REVISION||dropped)save(book)
      return book
    }
    snapshots.set(clean,null)
    const previous=localStorage.getItem('jugaad.1')
    if(previous!==null){
      const old=JSON.parse(previous)
      for(const key of ['muted','wind','rain','bottomTray'] as const){
        if(typeof old?.[key]==='boolean')clean[key]=old[key]
      }
      if(save(clean))localStorage.removeItem('jugaad.1')
    }
  } catch { /* Storage can be unavailable or hold malformed JSON. */ }
  return clean
}
// A second current tab may also have saved since load(). Apply only this tab's
// edits to that book. Tries accumulate and the best machine follows its score.
function reconcile(book:RecordBook,base:string|null,current:string) {
  const before:Partial<RecordBook>=base?JSON.parse(base):{}
  const {revision,rasoiRevision,...latest}=JSON.parse(current) as RecordBook & {revision?:number,rasoiRevision?:number}
  // A tab still on an older build may have written since: migrate what it wrote, like load does.
  migrate(latest,revision,rasoiRevision,before)
  for(const k of ['muted','wind','rain','bottomTray','pathOff'] as const){
    if(!!book[k]!==!!before[k])latest[k]=!!book[k]
  }
  // A join met in either tab stays met.
  if(book.joinsMet?.some(k=>!latest.joinsMet?.includes(k)))latest.joinsMet=[...new Set([...latest.joinsMet??[],...book.joinsMet])]
  if(book.partsMet?.some(k=>!latest.partsMet?.includes(k)))latest.partsMet=[...new Set([...latest.partsMet??[],...book.partsMet])]
  // A friend's price seen in either tab stays, the cheaper one for each day.
  mergeRivals(latest,book)
  for(const [id,b] of Object.entries(book.builds)){
    if(JSON.stringify(b)!==JSON.stringify(before.builds?.[id]))latest.builds[id]=b
  }
  for(const [id,n] of Object.entries(book.tries)){
    const added=n-(before.tries?.[id]??0)
    if(added>0)latest.tries[id]=(latest.tries[id]??0)+added
  }
  for(const [id,result] of Object.entries(book.best)){
    if(JSON.stringify(result)!==JSON.stringify(before.best?.[id])||
      JSON.stringify(book.winners[id])!==JSON.stringify(before.winners?.[id]))
      win(latest,id,result,undefined,book.winners[id])
  }
  if(book.lastDaily>latest.lastDaily){
    latest.streak=book.lastDaily===latest.lastDaily+1?latest.streak+1:book.streak
    latest.lastDaily=book.lastDaily
  }
  return latest
}
export function save(book:RecordBook){
  try {
    const base=snapshots.get(book), current=localStorage.getItem(saveKey)
    const next=base!==undefined&&current!==null&&base!==current?reconcile(book,base,current):book
    const raw=JSON.stringify({...next,revision:REVISION})
    localStorage.setItem(saveKey,raw)
    if(next!==book)Object.assign(book,next)
    snapshots.set(book,raw)
    return true
  }
  catch { return false }
}
/** Store `next` and, only once it is stored, make it this tab's book. */
export function adopt(book:RecordBook,next:RecordBook){
  if(!save(next))return false
  Object.assign(book,next)
  snapshots.set(book,snapshots.get(next)!)
  return true
}
// Three stars for matching the cheapest known fix. Two stars for anything up to the natural first
// fix or one and a half times the cheapest, whichever is higher, so solving it the obvious way still earns two.
export function bands(level: Level) {
  const three = cost(level.solutions.cheap)
  return {three, two:Math.max(Math.floor(three*3/2), cost(level.solutions.obvious))}
}
// Round thirteen: a puzzle marked starsAfterRun keeps its ★★★ price back until its first run (any
// result), where the price would give away the only working build. `runs` is the save's tries.
export const starPriceShown = (level: Pick<Level, 'starsAfterRun'>, runs = 0) => !level.starsAfterRun || runs > 0
export function starsAt(rupees:number, {three,two}:ReturnType<typeof bands>, sketched:boolean) {
  return rupees<=three && !sketched ? 3 : rupees<=two ? 2 : 1
}
export function score(level: Level, b: Build, sketched = false): Score {
  const rupees = cost(b), prices = bands(level)
  // Round thirteen: a first-steps puzzle asks one small choice (which part, which spot, how many),
  // so its stars follow the usual bands: three for the cheapest fix, two for any dearer win. Its
  // hints are part of the lesson, so neither the next hint nor the sketch caps it.
  const stars = starsAt(rupees,prices,sketched && !level.tutorial)
  return {rupees, count:b.parts.length, stars, badge:b.parts.some(p=>p.kind===level.silly), champion:!level.tutorial && rupees<prices.three && !sketched}
}
export function win(book:RecordBook, id:string, result:Score, day?:number, build?:Build) {
  const prev=book.best[id]
  // The same fix can earn a third star on a later, unassisted visit.
  const better = !prev || result.rupees<prev.rupees || (result.rupees===prev.rupees &&
    (result.stars>prev.stars || (result.stars===prev.stars && result.count<prev.count)))
  book.best[id]={...(better ? result : prev), badge:result.badge || !!prev?.badge}
  // A tie supplies a missing machine. A progress file can leave one dearer than the best, and any cheaper win replaces that.
  const kept=book.winners[id]
  if(build && (better || (kept ? cost(build)<cost(kept) : result.rupees===prev?.rupees && result.count===prev?.count))){
    book.winners[id]=structuredClone(build)
  }
  if(day && day>book.lastDaily){
    book.streak = book.lastDaily===day-1 ? book.streak+1 : 1
    book.lastDaily = day
  }
  return better
}
export function dailyText(day:number, b:Build, tries:number) {
  return `Jugaad #${day} ✅ ₹${cost(b)} · ${b.parts.length} part${b.parts.length===1?'':'s'} · ${tries} ${tries===1?'try':'tries'}\n${site}/`
}
