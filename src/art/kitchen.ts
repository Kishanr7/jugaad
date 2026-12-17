import { Paper, cream, gold, teal, red } from './paper'
import { plant } from './outdoors'

const rim = '#465950', mahogany = '#873f2a'

function silver(p:Paper,x:number,w:number) {
  return p.grad(x,0,x+w,0,'#677f80','#c9d6c2','#fbf3cc','#8aa89b','#647776')
}

function mango(p:Paper,x:number,y:number,s:number) {
  p.at(x,y,()=>{
    p.path('M-12 -37 Q-4 -11 0 0 M-3 -14 Q22 -32 47 -14 Q23 -3 -3 -14 M-6 -23 Q-35 -23 -48 -1 Q-26 -4 -6 -23','#388559','#256b49',2)
    p.path('M0 -3 Q19 -6 20 18 C20 45 -23 57 -27 37 C-9 22 -31 2 0 -3Z',gold,'#81743b',2)
    p.path('M-25 37 Q13 38 15 7 Q29 40 -10 45Z','#e88630')
    p.line('M-8 10 L-9 18',cream,4)
  },0,s)
}

export function garden(p:Paper) {
  p.box(0,0,1200,600,p.grad(0,12,0,260,'#78cec9','#f9e6ae'))
  p.at(850,40,()=>{
    p.path('M-23 225 Q29 206 57 213 Q89 158 141 205 Q174 175 207 202 Q224 173 258 188 L351 113 V317 H-23Z','#b7c76b')
    p.path('M337 291 Q267 106 48 84 Q100 86 147 94 Q78 42 92 20 Q149 85 226 107 Q263 112 341 164Z','#915638')
    p.path('M-28 -40 H360 V116 Q278 134 260 102 Q225 127 195 86 Q123 81 113 52 Q79 74 62 53 Q33 71 -28 46Z','#609e55')
    p.path('M-28 -40 H360 V91 Q250 89 237 76 Q203 84 171 44 Q150 78 131 52 Q113 34 91 37 Q82 48 55 37 Q24 52 -28 31Z','#327958')
    mango(p,94,91,.96)
    mango(p,211,137,1)
    mango(p,260,85,.8)
    mango(p,59,112,.7)
  },-.01)
}

function windowView(p:Paper) {
  p.at(850,40,()=>{
    p.shadow(()=>p.box(0,0,322,269,'#b35832',4,mahogany,4),9)
    // An actual aperture. The garden can move independently of the window.
    p.c.clearRect(14,15,294,239)
    p.box(14,15,294,239,'',1,mahogany,3)
    p.box(153,9,12,255,'#c47841',1,mahogany,2)
    p.line('M14 173 H308 M14 217 H308','#845633',5)
    p.line('M6 257 V9 H313','#edb874',4)
    p.shadow(()=>p.box(-12,259,346,18,'#deb26d',2,mahogany,3))
    plant(p,250,257,.86,false)
  },-.01)
}

export function tiles(p:Paper) {
  p.box(0,0,1200,600,'#ead597')
  for(let row=0;row<6;row++) for(let col=0;col<14;col++) {
    p.at(col*94-21,row*94-27,()=>{
      const colour=['#c5e0c8','#bdddc9','#ccdfbd','#d9e6c3'][(row+col*3)%4]
      p.box(0,0,92,92,colour,4,'#93b6a5',1)
      p.line('M4 4 H87 M4 9 V87','#f5f2ce',2.4)
      if(row===1||row===4) {
        for(let k=0;k<4;k++) p.at(46,46,()=>{
          p.path('M1 -6 Q-17 -18 0 -32 Q15 -19 1 -6Z','#8fc6ad')
          p.path('M-26 -26 L-13 -20 L-16 -14 L-24 -16Z','#ebbd64')
        },k*Math.PI/2)
        p.oval(46,46,5,5,'#e8ae60')
      }
    })
  }
  p.path('M611 0 L1200 0 V480 H260Z','#fff2bb45')
  p.box(0,0,1200,500,p.grad(0,0,1200,0,'#fff2b810','#fff7d661','#ffefb854','#fff1c218'))
  windowView(p)
  p.box(0,449,1200,151,'#dc9250')
  p.box(0,451,1200,16,'#b1673b')
  p.path('M0 467 H1200 V550 H0Z','#d99756')
  p.path('M336 467 H885 L1140 550 H73Z','#faba64')
  p.line('M0 503 H1200 M0 537 H1200','#ab5d3e66',2.5)
  p.line('M122 477 L313 482 M457 488 H770 M550 517 Q688 511 755 519 Q783 526 901 521 M344 529 H463 M941 481 Q980 493 1026 484','#a15b3545',3)
}

function canister(p:Paper,x:number,y:number,s:number,colour:string) {
  p.at(x,y,()=>{
    p.box(-36,-87,72,87,silver(p,-36,72),9,rim,2.4)
    p.box(-39,-98,78,17,silver(p,-39,78),4,rim,2.5)
    p.box(-14,-104,28,7,rim,3)
    p.box(-34,-65,68,32,colour)
    p.oval(0,-49,22,13,cream,rim,1.5)
    p.path('M-13 -49 L-5 -54 L9 -54 L16 -49 L9 -44 H-5Z',colour)
    p.line('M-31 -23 H32 M-31 -17 H32','#567065',1.5)
    p.line('M-24 -21 V-9 M-22 -75 V-31 M-27 -91 H-2','#ffffd888',4)
  },0,s)
}

function tools(p:Paper) {
  p.line('M21 7 H618',mahogany,10)
  p.line('M26 5 H614','#f7ac6b',4)
  for(let i=0;i<4;i++) p.at(301+81*i,0,()=>{
    p.line('M0 1 Q18 5 5 17 L0 21',rim,4)
    p.box(-6,18,12,72,silver(p,-6,12),4,rim,2)
    if(i<2) {
      p.oval(0,106,26,30,silver(p,-26,52),rim,2)
      p.line('M-18 107 Q-18 93 0 86',cream,2)
      if(i===1) for(let j=0;j<6;j++) p.at(0,106,()=>p.oval(0,-14,3,3,rim),j*Math.PI/3)
    } else {
      p.path('M-7 72 H7 L23 129 Q0 137 -23 129Z',silver(p,-23,46),rim,2)
      if(i===2) p.line('M-7 98 L-10 120 M0 97 V120 M8 98 L10 120',rim,3.4)
    }
  },(i%2?.07:-.06),.94)
}

export function kitchen(p:Paper) {
  p.box(0,0,217,428,'#779d86',1,rim,3)
  for(let i=0;i<3;i++) p.at(0,i*136,()=>{
    p.box(0,0,204,130,'#4f6f63')
    canister(p,33,122,.95,teal)
    canister(p,112,122,1.12,red)
    canister(p,181,122,.66,teal)
    p.shadow(()=>p.box(-3,119,239,13,'#b1c8b9',1,rim,3))
    p.line('M0 122 H231',cream,2)
  })
  tools(p)
  p.oval(91,493,121,18,'#914b365c')
  canister(p,52,490,1.48,red)
  canister(p,176,481,1.08,teal)
  canister(p,125,509,.76,teal)
  p.at(1138,474,()=>{
    p.oval(-40,13,104,12,'#8e392e5c')
    p.box(-81,-100,155,109,'#bb5735',29,mahogany,3)
    p.box(-71,-18,116,25,'#9b392e',10)
    p.box(-67,-101,105,81,'#d4713a',21)
    p.box(-69,-111,138,32,gold,5,mahogany,3)
    p.path('M-60 -103 L-78 -179 H71 L59 -103Z','#e59548',mahogany,4)
    p.line('M-43 -150 L-81 -252 L-68 -258 L-25 -157','#874731',13)
    p.oval(-79,-251,14,22,'#975a33',mahogany,3)
    p.line('M-42 -81 H34 M-54 -157 V-126','#ffd384',5)
    p.path('M-57 -60 Q-8 -36 59 -60 Q44 4 -13 1 Q-45 -5 -57 -60Z',silver(p,-57,116),rim,3)
    p.oval(0,-57,57,11,'#9c623c',rim,3)
    p.oval(0,-56,48,7,'#db9a31')
    p.line('M-54 -51 Q0 -35 54 -51','#ffe9ad',3)
  })
}
