import type { Kind } from '../types'
import { PARTS } from '../parts'
import { bake, Paper, ink, cream, gold, red, teal } from './paper'

const bark = '#883c21', wood = '#de883e', iron = '#425660'

function bamboo(p:Paper) {
  p.path('M4 1 L51 0 L99 1 L166 0 L214 1 Q219 9 214 16 L156 15 L89 16 L4 15 Q-3 10 4 1Z','#bed451',ink)
  p.line('M4 11 Q83 14 212 11','#669041',5)
  p.line('M8 4 Q65 3 119 5 M155 4 H204','#fff398',2)
  for (const x of [19,74,138,195]) {
    p.box(x,0,5,16,'#a4b937',2,'#5e5028',1.8)
    p.line('M'+(x+1)+' 2 v9','#fff7a6',1.5)
  }
  p.oval(4,8,3,6,'#ffe191',bark,1.5)
  p.oval(4,8,1.5,4,'#825221')
}

function plank(p:Paper) {
  p.path('M0 1 L72 0 L74 2 L78 0 L178 1 L180 6 L172 9 L180 10 L179 21 L142 22 L136 19 L136 22 L2 21 L5 17 L0 15 Z','#f3b358',ink)
  p.path('M2 15 L41 18 L92 16 L140 17 L177 14 L177 20 L143 21 L134 18 L130 20 L5 20 Z','#c86a30')
  p.line('M4 3 H71 M85 3 L155 4 M3 11 Q30 15 49 11 Q57 6 63 10 C76 16 110 7 128 10 L158 11 M79 6 L107 7','#bc652b',1.5)
  p.oval(56,13,4,1.6,'',bark,1.5)
  for (const x of [12,166]) {
    p.oval(x,10,3,3,'#74635a',ink,1.5)
    p.oval(x-1,9,1.2,1.2,cream)
  }
}

function brick(p:Paper) {
  p.path('M1 1 L57 0 L65 4 L66 26 L62 32 H2 L0 22 L2 19 L0 15 Z',red,ink)
  p.path('M1 3 L56 1 L64 4 V8 L2 9 Z','#ff9561')
  p.path('M2 26 H55 L63 21 V26 L62 30 H2Z','#a32927')
  p.box(12,12,40,11,'#9c2b27',2,'#f98857',1.5)
  p.line('M5 14 H8 M55 24 H58 M39 4 H48 M22 18 H40','#ffab74',2)
}

function crate(p:Paper) {
  p.box(0,0,84,80,bark,3,ink)
  for(let y=4; y<75; y+=18) {
    p.box(3,y,78,16,'#ce7541',1)
    p.line(`M12 ${y+4} H30 M42 ${y+10} l25 -1`,'#9f5426',1.5)
  }
  p.path('M4 10 L13 5 L80 68 L72 76 Z M5 69 L69 4 L78 11 L14 76 Z','#f5b051',bark,2)
  for (const x of [0,72]) p.box(x,0,12,80,'#e89843',2,ink,2)
  for (const y of [0,68]) {
    p.box(0,y,84,12,'#fec05c',2,ink)
    for (const x of [6,78]) p.oval(x,y+6,2,2,ink)
    p.box(25,y+4,29,2,'#ffdf88',1)
  }
  p.at(42,39,()=>{
    p.box(-16,-13,32,26,cream,1,bark,1)
    p.line('M-10 8 H10 M-6 4 V-8 l-4 5 M-6 -8 l4 5 M6 4 V-8 l-4 5 M6 -8 l4 5',red,3)
  },-.16)
}

function wheel(p:Paper) {
  p.oval(43,43,38,38,'',ink,10)
  p.oval(43,43,34,34,'','#f2c576',2.5)
  p.line('M8 28 A39 39 0 0 1 56 6','#79666c',3)
  for (let i=0;i<10;i++) p.at(43,43,()=>{
    p.line('M0 0 L2 -34','#343844',2.8)
    p.line('M0 0 L2 -34','#dce7d7',1.2)
  },i*Math.PI/5)
  p.oval(43,43,10,10,red,ink)
  p.oval(43,43,4,4,cream,ink,2)
}

function tyre(p:Paper) {
  p.oval(36,36,35,35,'#363143',ink)
  p.oval(36,36,29,29,'','#655969',3)
  for (let i=0;i<16;i++) p.at(36,36,()=>p.line('M-3 -34 L3 -29','#1c1925',3),i*Math.PI/8)
  p.oval(36,36,21,21,'#b2ced0',ink)
  for(let i=0;i<5;i++) p.at(36,36,()=>p.oval(0,-14,4,3,iron),i*Math.PI*.4)
  p.oval(36,36,7,7,gold,ink)
}

function roller(p:Paper) {
  p.box(0,7,114,12,red,6,ink)
  p.box(15,4,84,18,wood,5,ink)
  p.box(23,0,68,26,'#f79b43',8,ink)
  p.line('M31 6 Q53 5 79 6 M4 11 H10 M103 11 H110','#ffe6a5',3)
  p.line('M27 17 Q53 22 73 18 L87 19 M36 14 Q43 10 48 13',bark,1.8)
}

function marble(p:Paper) {
  p.oval(15,15,15,15,'#37d7c1',ink,2)
  p.path('M3 11 Q22 8 17 28 Q28 24 28 15 Q16 -1 3 11Z','#246bad')
  p.line('M4 10 Q13 3 25 14',gold,3)
  p.oval(10,7,3.6,3,cream)
  p.line('M22 24 L25 21',cream,2)
}

function fan(p:Paper) {
  p.box(25,39,14,43,teal,5,ink)
  p.line('M29 58 V79','#73d8bd',3)
  p.path('M9 87 Q8 76 22 76 L46 75 Q60 75 61 87Z','#33b3a2',ink)
  p.box(42,71,10,5,red,2,ink,1.5)
  p.box(0,16,34,30,teal,8,ink)
  p.line('M5 23 V38 M10 23 V38',ink,2)
  p.oval(33,32,22,32,'#fff4cb',ink)
  p.at(33,32,()=>{
    for(let i=0;i<3;i++) p.at(0,0,()=>p.path('M0 0 C-17 -12 -10 -29 1 -27 Q25 -24 4 -1 Z','#ef5f42',ink,2),i*2*Math.PI/3)
  },0,.64,1)
  p.oval(33,32,16,25,'','#368a85',2)
  p.line('M33 1 V62 M14 32 H53 M18 10 L48 53 M16 52 L49 12','#235b5e',1.8)
  p.oval(33,32,7,9,gold,ink)
  p.line('M60 19 H71 M60 31 H75 L70 26 M75 31 L70 36 M60 44 H71',teal,3.6)
}

function steel(p:Paper,x:number,w:number) {
  return p.grad(x,0,x+w,0,'#5e7c88','#c3dfdb','#fffadd','#adcacb','#82a0ac','#476578')
}

function cooker(p:Paper) {
  p.box(0,21,80,12,ink,5)
  p.box(65,23,13,3,'#796163',1)
  p.box(8,16,53,43,steel(p,8,53),13,ink)
  p.line('M13 26 Q35 30 58 26 M18 50 Q27 54 53 50',iron,2)
  p.path('M6 21 Q11 10 33 11 Q56 10 63 21 Z',steel(p,7,54),ink)
  p.box(26,1,13,11,iron,4,ink)
  p.box(44,6,6,6,red,2,ink,1.6)
  p.line('M10 22 H61',ink,3)
  p.box(26,31,20,11,red,4,ink,1.5)
  p.line('M31 36 H41',cream,2.4)
  p.box(20,58,29,6,'#576272',2,ink)
}

function balloon(p:Paper) {
  p.path('M30 69 L24 79 H36 Z',red,ink)
  p.path('M30 71 C16 70 -1 46 0 29 C1 10 12 0 30 0 C49 0 61 13 60 31 C59 48 43 70 30 71Z','#ea3853',ink)
  p.path('M21 65 Q59 55 53 15 C73 47 34 81 21 65','#b81347')
  p.line('M10 30 Q9 17 21 11','#ffab98',6)
  p.oval(23,9,4,3,'#ffeed4')
  p.line('M26 71 H34',ink,3)
}

function umbrella(p:Paper) {
  p.line('M71 1 V69 C71 83 52 80 52 68',ink,7)
  p.line('M70 47 V68 C70 82 52 78 52 68',gold,3)
  p.path('M0 49 Q10 6 71 6 Q131 6 142 49 Q126 35 107 49 Q91 34 71 49 Q55 34 35 49 Q17 34 0 49Z',red,ink)
  p.path('M0 49 Q10 6 71 6 Q41 13 35 49 Q17 34 0 49 Z M71 6 Q102 13 107 49 Q90 34 71 49Z',gold,ink,2)
  p.line('M14 32 Q28 15 43 15 M49 24 L55 19 M86 20 L91 26',cream,3)
}

function bucket(p:Paper) {
  p.path('M1 4 L8 74 Q43 79 76 74 L83 4Z',p.grad(0,0,84,0,teal,'#63d7c5','#13a4a2','#116879'),ink)
  p.path('M7 7 H77 L75 19 Q43 25 9 19Z','#246072')
  p.line('M12 26 Q42 32 72 26 M14 65 Q44 70 70 65','#105965',2)
  p.line('M12 22 Q4 58 41 58 Q83 58 72 22',ink,5)
  p.line('M12 22 Q4 58 41 58 Q83 58 72 22','#ead79d',2)
  p.box(27,54,30,8,gold,4,ink,2)
  p.box(0,1,84,9,'#65edcf',3,ink)
  for(const x of [12,72]) p.oval(x,21,4,4,cream,ink,2)
}

function mattress(p:Paper) {
  p.box(0,0,162,46,'#972853',10,ink)
  p.box(1,0,160,37,'#e84e70',10,ink)
  p.box(5,4,152,28,'',8,'#ffc58c',2)
  for(let i=0;i<7;i++) p.at(15+i*22,18,()=>{
    p.line('M-5 -6 L5 6 M-5 6 L5 -6','#ae2751',2)
    p.oval(0,0,3,3,gold,ink,1.6)
  })
  p.box(109,32,26,11,cream,1,ink,1.4)
  p.line('M114 36 H130 M114 39 H122',red,1)
}

function goat(p:Paper) {
  // A cardboard ride-on goat, safely held in its little bumper cart.
  p.box(2,2,92,72,'#ffedc642',20,'#89451f',2)
  p.line('M70 19 Q65 11 69 2 Q76 14 78 16 M60 20 Q51 13 55 5 Q65 15 68 16',ink,5)
  p.line('M68 14 L69 6 M60 15 L56 7','#cb965c',2)
  p.path('M8 39 Q-2 28 5 25 Q17 26 18 36Z M15 51 L18 70 H27 L31 58 L47 57 L53 70 H63 L59 47Z','#e1ad75',ink)
  p.path('M10 45 Q10 29 36 33 Q51 37 57 20 C70 21 77 55 58 58 Q39 69 17 58Z',cream,ink)
  p.path('M12 46 Q13 34 32 35 Q24 46 12 46 M41 42 Q51 43 50 52 Q45 63 37 54 Q32 46 41 42Z','#bf6e40')
  p.line('M54 34 L65 45',red,6)
  p.oval(55,46,5,6,gold,ink,2)
  p.path('M71 41 Q72 49 78 53 Q84 48 82 39Z',cream,ink)
  p.path('M53 26 Q56 12 71 14 Q80 14 83 24 Q98 27 91 40 Q83 48 68 42 Q55 38 53 26Z',cream,ink)
  p.path('M57 21 Q37 11 37 23 Q45 40 57 21Z','#c97845',ink)
  p.oval(69,25,3,4,ink)
  p.oval(68,24,1,1,cream)
  p.oval(87,32,5,3,ink)
  p.line('M76 36 Q79 39 82 37',ink,1.7)
  p.box(0,65,96,9,'#2bab9e',4,ink)
  for (const x of [20,76]) p.oval(x,74,6,6,gold,ink)
}

function ladoo(p:Paper) {
  p.oval(22,22,22,22,'#e0791c',ink)
  p.oval(20,19,18,17,gold)
  for (const [x,y] of [[10,14],[19,10],[14,25],[32,12],[26,19],[33,27],[21,32]]) {
    p.oval(x,y,3,3,'#f18815')
    p.oval(x-1,y-1,2.5,2.5,'#ffdd5e')
  }
  p.line('M11 16 L16 11 M25 29 L31 24','#76902e',3.4)
}

function tiffin(p:Paper) {
  p.box(15,1,22,19,cream,7,ink,3)
  p.box(19,5,14,11,iron,3)
  for (const y of [12,29,46]) {
    p.box(2,y,48,21,steel(p,2,48),7,ink)
    p.box(1,y,50,6,teal,3,ink,1.7)
    p.line('M10 '+(y+9)+' h6',cream,2)
  }
  p.box(20,8,11,52,red,3,ink,2)
  p.box(17,21,17,14,gold,3,ink,2)
  p.box(22,26,7,4,ink,1)
}

function chai(p:Paper) {
  p.path('M29 17 Q45 10 44 26 Q43 39 30 41 L30 34 Q38 34 38 25 Q38 21 31 24Z',gold,ink,2.3)
  p.path('M1 7 L5 49 Q15 60 31 51 L35 7Z','#ffde71',ink)
  p.path('M4 22 Q15 27 33 22 L32 38 Q20 43 5 38Z',red)
  p.oval(18,7,17,6,cream,ink)
  p.oval(18,8,14,4,'#9e4d1e')
  p.oval(13,7,4,1.4,'#f8aa62')
  p.path('M18 35 Q8 29 14 27 Q16 26 18 29 Q24 23 24 30Z',cream)
  p.line('M8 16 L9 22 M11 43 L12 48',cream,2.5)
}

const art:Record<Kind,(p:Paper)=>void> = {
  bamboo, plank, brick, crate, wheel, tyre, roller, marble, fan,
  cooker, balloon, umbrella, bucket, mattress, goat, ladoo, tiffin, chai
}
export function partArt(kind:Kind) {
  const {w,h} = PARTS[kind]
  return bake(kind,w+20,h+20,p=>p.at(10,10,()=>art[kind](p)),true)
}

export function platformArt(w:number,h:number) {
  return bake('shelf'+w+'x'+h,w+20,h+20,p=>p.at(10,10,()=>{
    const lip=Math.min(9,h*.48)
    p.box(0,0,w,h,'#c0824a',2,ink,2.5)
    p.box(.5,1,w-1,h-lip,'#f3b967',1)
    p.flutes(1,h-lip-1,w-2,lip)
    p.line('M2 2 H'+(w-2),'#fff5ae',2)
    if(w>70) {
      p.tape(23,h*.46,.14,Math.min(.55,h/34))
      p.tape(w-20,h*.46,-.08,Math.min(.55,h/34))
    }
  }), true)
}
