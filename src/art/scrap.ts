import type { Kind, WorldName } from '../types'
import { look } from '../look'
import { PARTS } from '../parts'
import { bake, Paper, ink, cream, gold, red, teal } from './paper'
import { rubyBalloon, steelLunch, sunset } from './sunlit'
import { cupboard, daylight, scooterTyre } from './daylight'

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

function fan(p:Paper,frame=0) {
  p.box(25,39,14,43,teal,5,ink)
  p.line('M29 58 V79','#73d8bd',3)
  p.path('M9 87 Q8 76 22 76 L46 75 Q60 75 61 87Z','#33b3a2',ink)
  p.box(42,71,10,5,red,2,ink,1.5)
  p.box(0,16,34,30,teal,8,ink)
  p.line('M5 23 V38 M10 23 V38',ink,2)
  p.oval(33,32,22,32,'#fff4cb',ink)
  p.at(33,32,()=>{
    for(let i=0;i<3;i++) p.at(0,0,()=>p.path('M0 0 C-17 -12 -10 -29 1 -27 Q25 -24 4 -1 Z','#ef5f42',ink,2),(i+frame/12)*2*Math.PI/3)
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

function goat(p:Paper,phase=0,market=false) {
  // A cardboard ride-on goat, safely held in its little bumper cart.
  const nod=Math.sin(phase*Math.PI/6)
  if(!market) p.box(2,2,92,72,'#ffedc642',20,'#89451f',2)
  else {
    p.line('M6 66 V46 Q6 39 12 41 M89 66 V51 Q89 47 96 47',ink,6)
    p.line('M7 65 V46 Q7 39 12 41 M90 66 V51 Q90 47 96 47','#ef9b38',2.5)
    p.box(93,40,5,14,p.grad(0,40,0,54,'#926242','#311e24'),2,ink,1.6)
    p.path('M0 65 L7 60 H92 L96 65Z','#ffd57c',ink,1.8)
    p.oval(36,63,30,2,'#4c1428b8')
  }
  p.c.save()
  p.c.translate(55,37);p.c.rotate(nod*.16);p.c.translate(-55,-37)
  p.line('M70 19 Q65 11 69 2 Q76 14 78 16 M60 20 Q51 13 55 5 Q65 15 68 16',ink,5)
  p.line('M68 14 L69 6 M60 15 L56 7','#cb965c',2)
  p.c.restore()
  p.at(14,38,()=>p.path('M-6 1 Q-16 -10 -9 -13 Q3 -12 4 -2Z','#e1ad75',ink),nod*.49)
  p.path('M15 51 L18 70 H27 L31 58 L47 57 L53 70 H63 L59 47Z','#e1ad75',ink)
  p.path('M10 45 Q10 29 36 33 Q51 37 57 20 C70 21 77 55 58 58 Q39 69 17 58Z',market?p.grad(36,33,34,61,'#fffde2','#ffedc2','#dfa163'):cream,ink)
  p.path('M12 46 Q13 34 32 35 Q24 46 12 46 M41 42 Q51 43 50 52 Q45 63 37 54 Q32 46 41 42Z','#bf6e40')
  p.line('M54 34 L65 45',red,6)
  const bell=55-nod*3
  p.oval(bell,46,5,6,market?p.light(bell+2,43,9,'#fffeac','#ffa41b','#ae4212'):gold,ink,2)
  p.c.save()
  p.c.translate(55,37);p.c.rotate(nod*.16);p.c.translate(-55,-37)
  p.path('M71 41 Q72 49 78 53 Q84 48 82 39Z',cream,ink)
  if(market) p.path('M52 27 Q48 38 62 44 L67 44 L64 32Z M41 35 Q46 39 56 31 L54 26Z','#63233068')
  p.path('M53 26 Q56 12 71 14 Q80 14 83 24 Q98 27 91 40 Q83 48 68 42 Q55 38 53 26Z',market?p.grad(71,18,60,42,'#fffde4','#ffeac1','#d69661'):cream,ink)
  if(market){
    p.path('M77 36 Q78 25 86 26 Q96 31 90 39 Q82 42 77 36Z','#efa96a')
    p.oval(64,33,3.8,2.3,'#e77548a8')
    p.line('M72 16 Q78 16 81 23','#fffddc',2)
  }
  p.at(57,21,()=>p.path('M0 0 Q-20 -10 -20 2 Q-12 19 0 0Z','#c97845',ink),nod*-.36)
  if(phase===4)p.line('M65 25 Q69 29 73 25',ink,2.6)
  else{p.oval(69,25,3,4,ink);p.oval(68,24,1,1,cream)}
  p.oval(87,32,5,3,ink)
  if(phase===8||phase===9)p.oval(79,38,3,2.5,ink)
  else p.line('M76 36 Q79 39 82 37',ink,1.7)
  p.c.restore()
  p.box(0,65,96,9,market?p.grad(0,65,0,74,'#77ebc0','#14847d','#114351'):'#2bab9e',4,ink)
  for (const x of [20,76]){
    p.oval(x,74,6,6,market?p.light(x+2,71,8,'#ffef8b','#e99627','#ac4c15'):gold,ink)
    if(market)p.oval(x,74,2.5,2.5,ink)
  }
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

function chai(p:Paper,market=false) {
  p.path('M29 17 Q45 10 44 26 Q43 39 30 41 L30 34 Q38 34 38 25 Q38 21 31 24Z',gold,ink,2.3)
  p.path('M1 7 L5 49 Q15 60 31 51 L35 7Z',market?p.grad(2,10,33,12,'#a44112','#e6941c','#ffce37','#fff6af','#eb9125'):'#ffde71',ink)
  p.path('M4 22 Q15 27 33 22 L32 38 Q20 43 5 38Z',red)
  if(market){
    p.path('M3 11 Q19 15 34 10 L33 14 Q15 23 4 16Z','#8a321884')
    p.path('M5 24 L8 39 L18 40 L18 25Z','#8e182972')
    p.line('M28 17 L26 36','#fff8d593',3)
  }
  p.oval(18,7,17,6,cream,ink)
  p.oval(18,8,14,4,'#9e4d1e')
  p.oval(13,7,4,1.4,'#f8aa62')
  p.path('M18 35 Q8 29 14 27 Q16 26 18 29 Q24 23 24 30Z',cream)
  p.line(market?'M25 43 L24 49':'M8 16 L9 22 M11 43 L12 48',cream,2.5)
}

function almirah(p:Paper) {
  p.box(8,126,14,22,iron,2,ink)
  p.box(76,126,14,22,iron,2,ink)
  p.box(0,0,98,140,'#286569',4,ink,3)
  p.box(4,4,90,129,'#59aa99',2,ink)
  p.line('M49 5 V133 M8 10 H44 M55 10 H90',iron,3)
  p.box(0,0,98,8,'#7bc1a0',2,ink)
  p.box(11,19,27,98,steel(p,11,27),8,iron,2.5)
  p.line('M15 48 L34 28 M15 57 L34 37 M15 100 L32 83',cream,3)
  for(const x of [43,56]) p.box(x-2,60,4,19,gold,2,ink,2)
  p.oval(56,86,3,4,ink)
  p.line('M69 98 H83 M69 105 H83 M69 112 H83',iron,3)
  p.at(70,35,()=>{
    p.box(-11,-12,22,24,cream,2)
    p.path('M-9 9 L-2 -6 L3 2 L6 -3 L9 9Z',teal)
    p.oval(5,-6,3,3,red)
  },.19)
}

function charpai(p:Paper) {
  for(const x of [5,166]) {
    p.box(x,4,15,34,wood,4,ink)
    p.box(x-2,23,19,6,red,2,ink,1.6)
    p.box(x,33,15,5,teal,2,ink,1.6)
  }
  p.box(0,1,186,17,wood,6,ink)
  p.box(11,0,164,19,'#fbda8b',3,ink)
  for(let i=0;i<10;i++) p.at(12+i*16,1,()=>{
    p.path('M0 0 H7 L15 8 L7 17 H0 L8 8Z',i%2?red:teal)
    p.line('M8 1 L15 8 L8 16',bark,1)
  })
  p.line('M16 3 H169','#fff1ac80',2)
}

function tumbler(p:Paper) {
  p.path('M0 5 L6 60 Q20 67 34 60 L40 5Z',steel(p,0,40),ink)
  p.oval(20,6,20,6,cream,ink)
  p.oval(20,6,16,3.6,iron)
  p.line('M5 21 Q20 26 35 21 M7 48 Q20 52 33 48',iron,2.2)
  p.line('M6 27 Q20 32 34 27',teal,4)
  p.line('M11 16 L14 41 M15 54 H19',cream,2.7)
}

function engine(p:Paper) {
  p.box(8,51,68,13,iron,4,ink)
  p.box(56,9,28,40,red,7,ink)
  p.line('M75 17 V35 M68 17 V35',bark,3)
  p.at(24,20,()=>{
    p.box(-14,-16,28,38,iron,2,ink)
    for(const y of [-14,-7,0,7]) p.box(-19,y,38,5,'#b3ccc2',2,ink,1.6)
  },-.29)
  p.path('M6 33 L44 9 Q66 10 68 31 L63 56 H7Z','#db6030',ink)
  p.box(1,35,18,16,steel(p,1,18),3,ink)
  p.oval(43,32,21,21,steel(p,22,42),ink)
  p.oval(43,32,14,14,iron,ink,2)
  p.path('M38 24 H48 L53 32 L48 40 H38 L33 32Z',gold,ink,2)
  p.oval(43,32,4,4,ink)
  p.box(66,44,20,8,steel(p,66,20),2,ink)
}

function blade(p:Paper) {
  for (const angle of [0,Math.PI]) p.at(76,11,()=>{
    p.path('M4 -4 L67 -11 Q75 -11 76 -4 L76 5 Q74 11 68 11 L4 5Z',teal,ink)
    p.line('M21 0 L68 -4','#a4dec6',2)
    p.box(58,-8,6,17,gold)
    p.oval(14,0,3,3,cream,ink,1.5)
  },angle)
  p.oval(76,11,11,11,gold,ink)
  p.oval(76,11,4,4,iron,ink,1.5)
}

function stove(p:Paper) {
  for(const x of [10,71]) p.box(x,32,12,10,iron,2,ink)
  p.box(0,16,92,22,red,5,ink)
  p.box(5,13,82,7,steel(p,5,82),3,ink)
  p.line('M16 14 V6 H27 M76 14 V6 H65',ink,5)
  p.box(28,10,36,6,iron,2,ink,1.6)
  p.path('M40 11 Q36 8 40 3 L43 6 L46 0 L50 6 L53 3 Q57 9 52 11Z','#6ddbf3','#245085',1.5)
  p.oval(46,29,6,6,iron,ink,2)
  p.line('M46 29 L49 26 M10 25 H24',cream,2)
  p.line('M66 26 H79 M66 31 H79',bark,2)
}

const art:Record<Kind,(p:Paper)=>void> = {
  bamboo, plank, brick, crate, wheel, tyre, roller, marble, fan,
  cooker, balloon, umbrella, bucket, mattress, goat, ladoo, tiffin, chai,
  almirah, charpai, tumbler, engine, blade, stove
}
export function partArt(kind:Kind,frame=0,hero=false,shown?:WorldName,scale=1) {
  const world=shown&&look(shown)
  const {w,h} = PARTS[kind]
  if(hero){
    const phase=kind==='fan'?frame%12:0
    return bake('hero-'+kind+phase,(w+20)*2,(h+20)*2,p=>{
      p.c.scale(2,2)
      p.at(10,10,()=>kind==='fan'?fan(p,phase):art[kind](p))
      p.c.scale(.5,.5)
    },true)
  }
  if(world==='Gali'){
    const phase=kind==='fan'||kind==='goat'?Math.abs(Math.floor(frame))%12:0
    return bake('gali-'+kind+phase+'@'+scale,(w+20)*scale,(h+20)*scale,p=>{
      p.c.scale(scale,scale)
      p.at(10,10,()=>{
        if(kind==='goat') goat(p,phase,true)
        else if(kind==='almirah') cupboard(p)
        else if(kind==='tyre') scooterTyre(p)
        else if(kind==='chai') chai(p,true)
        else if(kind==='fan') fan(p,phase)
        else art[kind](p)
      })
      daylight(p,w+20,h+20,kind==='tyre'||kind==='wheel'||kind==='marble')
    })
  }
  if(world==='Chhat'){
    const phase=kind==='fan'||kind==='goat'?Math.abs(Math.floor(frame))%12:0
    return bake('chhat-'+kind+phase,w+20,h+20,p=>{
      p.at(10,10,()=>{
        if(kind==='balloon') rubyBalloon(p)
        else if(kind==='tiffin') steelLunch(p)
        else if(kind==='fan') fan(p,phase)
        else if(kind==='goat') goat(p,phase)
        else art[kind](p)
      })
      sunset(p,w+20,h+20)
    })
  }
  if (kind==='goat' && frame) {
    const phase=Math.abs(Math.floor(frame))%12
    return bake('goat'+phase,w+20,h+20,p=>p.at(10,10,()=>goat(p,phase)),true)
  }
  if (kind==='fan') {
    const phase=Math.abs(Math.floor(frame))%12
    return bake('fan'+phase,w+20,h+20,p=>p.at(10,10,()=>fan(p,phase)),true)
  }
  return bake(kind,w+20,h+20,p=>p.at(10,10,()=>art[kind](p)),true)
}

export function platformArt(w:number,h:number) {
  return bake('shelf'+w+'x'+h,w+20,h+20,p=>p.at(10,10,()=>{
    const lip=Math.min(9,h*.42)
    p.box(0,0,w,h,'#bb7338',2,ink,2.5)
    p.box(.5,1,w-1,h-lip,p.grad(0,0,0,h-lip,'#ffe28f','#f4b65a','#cf7832'),1)
    p.path(`M1 6 L${w*.43} 3 L${w*.29} 8 L${w*.65} 6 L${w-1} 8 H1Z`,'#aa582332')
    p.flutes(1,h-lip-1,w-2,lip)
    p.line(`M2 2 H${w-2} M3 ${h-lip-2} H${w-2}`,'#fff5ae',1.6)
    if(w>86 && h>=18) {
      p.tape(35,h*.46,.2,.44)
      p.tape(w-34,h*.46,-.12,.45)
    }
    if(h>=18) for(const x of [10,w-10]) {
      p.oval(x,7,3,3,'#bf8338',ink,1.3)
      p.line(`M${x-1} 6 H${x+1}`,cream,1.2)
    }
  }), true)
}
