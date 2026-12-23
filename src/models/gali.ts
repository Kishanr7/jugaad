import type { Model } from './model'
import { brass, dark, dice, iron, ivory, pi, teak, wire, type Point } from './galiCraft'
import { marketGate } from './galiGate'
import { innerLane, kiteShop, teaHouse } from './galiShops'
import { auto, mangoCart, roadster } from './galiTrades'

function street(m:Model) {
  const rand=dice(3005)
  m.box(605,560,1236,2460,18,2504,'#a3846a:brick')
  // Broken courses of sandstone become finer inside the gate.
  const stone=['#c49d78','#cba781','#bc9574','#c29976','#c6a280']
  for(let z=-15;z<1360;) {
    const depth=78+rand()*45
    for(let x=-202-rand()*171;x<1330;) {
      const w=102+rand()*160
      m.box(x+w/2,554+rand()*.42,z+depth/2,w-1.7,8.5,depth-1.5,stone[Math.floor(rand()*5)])
      x+=w
    }
    z+=depth
  }
  for(const side of [-1,1]) {
    m.group(side===1?1065:171,0,127,-side*.115,()=>{
      for(let i=0;i<7;i++)m.box(0,546,i*75,26,13,73,rand()<.5?'#a68465:brick':'#b8916c:brick')
      m.box(-side*22,548,160,24,3,76,dark)
      for(let i=0;i<9;i++)m.box(-side*22,545,126+i*8,24,4,4,iron)
    })
  }
  // A few fallen leaves and a lost scrap from the kite shop.
  for(let i=0;i<48;i++) {
    const x=i<24?150+rand()*229:821+rand()*237,z=62+rand()*360
    m.group(x,549,z,rand()*pi,()=>{
      const paper=['#ba6a29','#b77f34','#87803c','#927235'][i%4]
      m.tri([-7,0,0],[1,-3,4],[6,0,0],paper)
      m.tri([-7,0,0],[1,-1,-4],[6,0,0],paper)
    })
  }
  m.quad([954,548,75],[981,544,62],[979,547,92],[957,548,97],'#b74430')
}

function rooftops(m:Model) {
  const rand=dice(441)
  const far=['#dba666','#709790','#bb6741','#e7c998','#cc8355']
  // Only glimpses of the next street show through the ogee.
  for(const [x,top,z,w] of [[235,32,1260,310],[957,-10,1243,277],
    [417,117,1652,266],[866,99,1632,238],[580,148,2060,237],[814,61,2088,199]]) {
    m.box(x,(top+550)/2,z+128,w,550-top,256,far[Math.floor(rand()*5)])
    m.box(x,top,z+125,w+22,14,274,ivory)
    m.box(x,503,z,w+6,94,9,teak)
    for(let i=0;i<3;i++) {
      const u=x+(i-1)*w*.283
      m.box(u,top+88,z-2,34,84,8,iron)
      m.box(u,top+131,z-6,47,7,21,ivory)
    }
    m.box(x-39,466,z-7,61,169,13,'#466461:wood')
    m.box(x+49,447,z-7,42,123,13,'#81482e:wood')
    m.box(x,373,z-27,w+6,12,80,teak,0,0,.21)
  }
  for(const [x,h,z,c] of [[331,92,839,'#85503a'],[878,67,917,'#d7a967']] as const) {
    m.box(x,(550+h)/2,z+96,143,550-h,192,c)
    m.box(x,h,z+96,167,11,216,teak)
    m.box(x,379,z,63,179,12,dark)
    m.box(x,184,z-17,82,106,35,'#426c68:wood')
  }
  wire(m,[393,226,1625],[745,201,1633],47,1.9)
  for(const [x,y,w,h,ink] of [[478,254,53,71,'#b64027'],[546,260,34,59,'#307671'],
    [622,250,69,95,'#de9b39']] as const)m.box(x,y+h/2,1629,w,h,3,ink,.15,-.07)
}

function cables(m:Model) {
  const left:Point=[328,-109,547],right:Point=[963,20,405],lamp:Point=[935,148,390]
  m.rod([333,550,547],left,7,teak,7)
  m.rod([958,550,405],right,7,teak,7)
  for(const [x,y,z] of [left,right]) {
    m.box(x,y+27,z,108,8,7,dark)
    m.box(x,y+59,z,88,7,7,teak)
    for(const k of [-1,1]) {
      m.rod([x+k*46,y+25,z],[x+k*46,y+9,z],3,iron,5)
      m.rod([x+k*46,y+12,z],[x+k*46,y+17,z],5,ivory,6)
    }
  }
  wire(m,[64,-38,210],[289,-95,547],42,1.45)
  wire(m,[64,-21,210],[329,-51,547],47,1.12)
  wire(m,[282,-97,547],[358,-162,1130],49,1.75)
  wire(m,[917,34,405],[1113,-88,127],49,1.6)
  wire(m,[1009,34,405],[1185,-32,157],51,1.1)
  wire(m,[917,34,405],[841,-103,678],37,1.7)
  wire(m,[367,-96,547],[917,34,405],86,1.35)
  m.rod([960,169,405],lamp,3.3,iron,6)
  m.rod(lamp,[897,148,385],3,iron,6)
  m.rod([898,147,385],[898,167,385],5,brass,6)
  m.rod([898,157,385],[898,168,385],6,iron,10,21)
  m.ball(898,174,385,9,10,9,'#ffe2a2:lamp')
}

// hide leaves out the passing trades for a quieter street (round-eight framings).
export function buildGali(m:Model,hide:readonly string[]=[]) {
  street(m)
  rooftops(m)
  marketGate(m)
  innerLane(m)
  m.group(42,0,-68,0,()=>cables(m))
  if(!hide.includes('auto'))auto(m)
  if(!hide.includes('mango'))mangoCart(m)
  if(!hide.includes('roadster'))roadster(m)
  teaHouse(m)
  kiteShop(m)
}
