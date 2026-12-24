import type { Level } from './types'

export interface Onward { action:'next'|'levels'|'beat'; label:string }
// What the bottom bar offers once a run has ended and its result card is closed.
export function after(l:Level,ok:boolean,daily:boolean,replay:'watch'|'stale'|'trimmed'|undefined,list:Level[]):{tweak:string;forward?:Onward}{
  if(replay)return {tweak:'Replay',forward:replay==='watch'?{action:'beat',label:'Try to beat it'}:undefined}
  if(!l.goal)return {tweak:'Reset'}
  if(!ok)return {tweak:'Tweak'}
  const i=list.indexOf(l)
  return {tweak:'Tweak',forward:daily||i<0||i===list.length-1?{action:'levels',label:'Levels'}:{action:'next',label:'Next level'}}
}
