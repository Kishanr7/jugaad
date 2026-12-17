import { Paper, cream, gold, teal, red } from './paper'
import { plant } from './outdoors'

const rim = '#465950', mahogany = '#873f2a'

function silver(p:Paper,x:number,w:number) {
  return p.grad(x,0,x+w,0,'#35485c','#75949a','#d2d8c0','#788a86','#8f9e97','#ffffc4','#a4aaa0')
}

function mango(p:Paper,x:number,y:number,s:number) {
  p.at(x,y,()=>{
    p.line('M-12 -37 Q-4 -11 0 0','#605029',3)
    p.path('M-3 -14 Q22 -32 47 -14 Q23 -3 -3 -14 M-6 -23 Q-35 -23 -48 -1 Q-26 -4 -6 -23','#388559','#256b49',2)
    p.path('M-3 -14 Q22 -32 47 -14Z M-6 -23 Q-35 -23 -48 -1Z','#8bc04c')
    p.path('M0 -3 Q19 -6 20 18 C20 45 -23 57 -27 37 C-9 22 -31 2 0 -3Z',p.grad(0,0,0,47,'#b6c948','#ffb615','#eb6624'),'#81743b',1.8)
    p.path('M-25 37 Q13 38 15 7 Q29 40 -10 45Z','#e572194a')
    p.line('M-8 10 L-9 18',cream,4)
    p.line('M11 3 Q24 19 12 31','#fff593',2)
  },0,s)
}

export function garden(p:Paper) {
  p.box(0,0,1200,600,p.grad(0,30,0,290,'#47adc2','#c3ede0','#fff2b1'))
  p.at(850,40,()=>{
    p.path('M-23 225 Q29 206 57 213 Q89 158 141 205 Q174 175 207 202 Q224 173 258 188 L351 113 V317 H-23Z','#b7c76b')
    p.path('M337 291 Q267 106 48 84 Q100 86 147 94 Q78 42 92 20 Q149 85 226 107 Q263 112 341 164Z','#915638')
    p.path('M-28 -40 H360 V116 Q278 134 260 102 Q225 127 195 86 Q123 81 113 52 Q79 74 62 53 Q33 71 -28 46Z','#609e55')
    p.path('M-28 -40 H360 V91 Q250 89 237 76 Q203 84 171 44 Q150 78 131 52 Q113 34 91 37 Q82 48 55 37 Q24 52 -28 31Z','#327958')
    for(let i=0;i<25;i++) p.at(14+i*12,13+(i*29)%46+(i>15?19:0),()=>{
      p.path('M0 0 Q-7 34 16 61 Q34 18 0 0Z',i%3?'#286e54':'#60994d')
      p.path('M0 0 Q-7 34 16 61Z',i%3?'#5c9e46':'#9dbd4d')
    },1.2*Math.sin(i*7),.63+i%3*.15)
    p.path('M-4 254 Q17 172 80 220 Q138 196 157 223 Q188 152 251 197 Q275 164 351 141 V280 H-4Z','#74a654')
    p.path('M-4 262 Q3 201 110 246 Q145 200 191 251 Q234 207 319 216 V280 H-4Z','#488e4f')
    p.glow(48,151,131,'#fff686d1')
    mango(p,95,92,.93)
    mango(p,225,131,1.13)
    mango(p,269,106,.77)
    mango(p,58,112,.66)
  },-.01)
}

function parakeet(p:Paper) {
  const dark='#234843'
  p.line('M-3 -10 L-3 -1 H-7 M7 -8 V-1 H3','#834e31',3)
  p.path('M9 -22 L46 23 L17 12 L-5 -11Z','#238758',dark,1.6)
  p.path('M-24 -32 Q-33 -57 -11 -61 Q10 -63 9 -36 Q25 -9 8 -6 Q-27 -2 -24 -32Z',p.grad(-15,-57,5,-10,'#c8e659','#94c94a','#439249'),dark,2)
  p.path('M-8 -31 Q10 -33 25 -5 Q0 1 -8 -31Z','#2c9857',dark,1.5)
  p.line('M0 -26 L15 -11 M2 -20 L12 -9','#9ec549',1.6)
  p.line('M-23 -37 Q-6 -24 7 -39','#275441',3)
  p.path('M-24 -51 Q-42 -51 -32 -33 L-23 -42Z',red,'#913021',1.4)
  p.oval(-14,-49,5,5,cream)
  p.oval(-15,-49,3,3,dark)
  p.oval(-16,-50,1,1,cream)
}

function windowView(p:Paper) {
  p.at(850,40,()=>{
    p.shadow(()=>p.box(0,0,322,269,'#a9482a',4,mahogany,4),17,'#25313889')
    // An actual aperture. The garden can move independently of the window.
    p.c.clearRect(14,15,294,239)
    p.box(14,15,294,239,'',1,mahogany,3)
    p.path('M15 17 H307 V34 H35 V253 H15Z','#10283b40')
    p.box(153,9,14,255,p.grad(153,0,167,0,'#763223','#efa04a'),1,mahogany,2)
    p.line('M14 173 H308 M14 217 H308','#624437',6)
    p.line('M14 171 H308 M14 215 H308','#ffcc69',2)
    p.at(121,173,()=>parakeet(p),0,.89)
    p.line('M6 257 V9 H313','#edb874',4)
    p.line('M162 18 V255 M311 13 V255','#f3aa55',3)
    p.shadow(()=>p.box(-12,259,346,18,'#b36739',2,mahogany,3),13)
    p.path('M-12 265 L4 250 L322 249 L334 264Z','#ffbc69',mahogany,2)
    p.line('M-8 264 H328','#ffe799',3)
    plant(p,180,254,.76,false)
  },-.01)
}

export function tiles(p:Paper) {
  p.box(0,0,1200,600,'#b3a270')
  for(let row=0;row<6;row++) for(let col=0;col<14;col++) {
    p.at(col*94-21,row*94-27,()=>{
      const colour=['#b4ddcc','#a5d8c9','#d0dfbb','#c7e6bd'][(row+col*3)%4]
      p.box(0,0,92,92,p.grad(2,90,64,4,'#94bdab',colour,'#e3edd4'),4,'#71a98b',1)
      p.line('M4 4 H87 M4 9 V87','#f5f2ce',2.4)
      p.path('M8 10 H82 L10 28Z','#fffcd82c')
      if(row===1||row===4) {
        for(let k=0;k<4;k++) p.at(46,46,()=>{
          p.path('M1 -6 Q-17 -18 0 -32 Q15 -19 1 -6Z','#8fc6ad')
          p.path('M-26 -26 L-13 -20 L-16 -14 L-24 -16Z','#ebbd64')
        },k*Math.PI/2)
        p.oval(46,46,5,5,'#e8ae60')
      }
    })
  }
  p.box(0,0,1200,450,p.grad(0,0,1200,0,'#2a314287','#2351510d','#fff6d64a','#fffaaf57','#82462c3b'))
  // Daylight pours through the bars, across the tiled wall and onto the counter.
  p.path('M851 60 L406 454 H992 L1123 150Z',p.grad(876,180,541,428,'#fff9b7af','#fffadc71'))
  p.path('M821 102 L428 452 H409 L841 78Z M875 185 L574 452 H559 L878 166Z M873 253 L661 452 H649 L877 239Z','#b285452d')
  p.box(0,0,1200,500,p.light(530,256,356,'#fffae0ac','#fff6ca3b','#ffefb800'))
  windowView(p)
  p.glow(864,140,171,'#fff98f4c')
  p.box(0,347,1200,104,p.grad(0,347,0,451,'#3c344200','#753e2f41'))
  p.box(0,449,1200,151,p.grad(0,449,0,467,'#f3b454','#8e4829','#773829'))
  p.box(0,467,1200,83,p.grad(0,467,0,550,'#a4512e','#e78542','#bd6232'))
  p.path('M403 467 H967 L823 550 H212Z',p.grad(191,533,876,451,'#ffcb60b1','#ffe27e','#ed913ddd'))
  p.path('M559 467 H574 L384 550 H365Z M654 467 H666 L490 550 H473Z M780 467 H801 L641 550 H620Z','#7c373651')
  p.line('M0 503 H1200 M0 537 H1200','#ab5d3e75',2.5)
  p.line('M0 506 H1200 M0 540 H1200','#ffdc7165',1.6)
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
    p.line('M-6 -49 H6',cream,1.6)
    p.line('M-31 -23 H32 M-31 -17 H32','#567065',1.5)
    p.line('M-24 -21 V-9 M-22 -75 V-31 M-27 -91 H-2','#ffffd888',4)
  },0,s)
}

// A glazed stoneware bharni with a little checked cloth tied over the lid.
function pickle(p:Paper,x:number,y:number,s:number,dye:string) {
  p.at(x,y,()=>{
    const ceramic=p.grad(-40,0,40,0,'#a6623e','#e9bc74','#ffdf92','#ffebc2','#edb671')
    p.path('M-32 -3 C-42 -18 -41 -65 -34 -72 L-23 -81 V-91 H23 V-80 L34 -72 Q44 -61 36 -10 Q35 1 25 1 H-18Z',ceramic,mahogany,2.6)
    p.path('M-38 -61 Q-36 -74 -25 -81 H26 Q38 -73 38 -61 Q30 -50 19 -59 Q10 -45 0 -58 Q-13 -48 -20 -57 Q-32 -49 -38 -61Z','#b55e2f')
    p.path('M-35 -13 Q0 -7 36 -13 L32 -2 Q0 3 -31 -3 Z','#8c4a34')
    p.line('M-36 -49 Q-2 -45 37 -48 M-37 -20 Q0 -16 36 -20',dye,3)
    for(let i=-2;i<3;i++) p.at(i*15,-33-i*i*.45,()=>{
      p.path('M0 -10 L6 0 L0 10 L-6 0Z',dye)
      p.oval(0,0,2,2,cream)
    })
    p.line('M23 -67 Q31 -61 28 -30','#fff8dfbb',4)
    p.path('M-38 -82 L-27 -98 L-13 -106 L20 -106 L30 -97 L39 -81 L31 -76 L18 -81 L3 -79 L-6 -85 L-17 -78 L-24 -84Z',dye,mahogany,2)
    p.line('M-28 -95 H29 M-31 -88 H32 M-14 -103 L-22 -83 M-2 -104 L-6 -86 M9 -104 L13 -81 M18 -103 L24 -83','#ffe1a7a6',2)
    p.line('M-27 -95 L30 -95','#ffc367',4)
    p.line('M29 -95 Q51 -89 42 -84 Q34 -80 29 -95 Q48 -106 47 -99 L29 -95 L36 -75',cream,2.2)
  },0,s)
}

function plates(p:Paper) {
  for(let i=0;i<5;i++) p.at(i*28+22,224,()=>{
    p.oval(0,-31,22,57,silver(p,-22,44),rim,2)
    p.oval(-2,-31,14,46,'#52676e',cream,1.3)
    p.oval(-1,-31,10,43,silver(p,-11,21))
    p.path('M-9 -63 L4 -31 L-6 -25Z','#fffacd99')
  },-.15)
  p.box(-2,221,221,6,'#495260')
  p.line('M0 222 H217','#d4e7c9',1.8)
  for(let i=0;i<5;i++) {
    const x=19+i*28
    p.line(`M${x} 251 v-44`,rim,6)
    p.line(`M${x+1} 251 v-44`,cream,1.6)
  }
}

function masala(p:Paper,x:number,y:number,s:number,spice:string,shine:string) {
  p.at(x,y,()=>{
    p.path('M-51 -40 L-42 -18 Q-35 2 -11 2 H10 Q41 2 51 -40Z',silver(p,-51,102),rim,2.5)
    p.oval(0,-40,52,11,'#445259',rim,3)
    p.oval(0,-40,47,8,spice)
    p.path('M-45 -41 Q-7 -59 5 -65 Q18 -53 45 -41 Q-1 -28 -45 -41Z',spice)
    p.path('M-42 -40 L5 -65 L43 -42 Q11 -52 16 -48 L8 -51Z',shine)
    p.line('M-49 -39 Q-8 -22 49 -39 M25 -21 L17 -10',cream,2.3)
    p.oval(8,-45,2,2,shine)
    p.oval(-3,-50,1.7,1.7,shine)
    p.oval(22,-43,1.7,1.7,shine)
  },0,s)
}

function chilli(p:Paper,x:number,y:number,angle:number,s:number) {
  p.at(x,y,()=>{
    p.path('M-6 -2 C-19 33 19 38 9 63 Q36 50 9 -2Z',p.grad(0,0,10,42,'#a81e28','#e73121','#fb6934'),'#86231f',1.8)
    p.path('M-7 -1 Q-5 -7 2 -5 Q12 -4 10 4 L4 2 L-2 6 L-8 4Z','#699236','#424727',1.4)
    p.line('M0 -4 Q-4 -10 1 -16','#496539',3)
    p.line('M4 9 Q4 17 12 28','#ffb386',2.2)
  },angle,s)
}

function mixer(p:Paper) {
  p.at(1122,480,()=>{
    const black='#423341'
    const body=p.grad(-62,0,62,0,'#2c605b','#378980','#85c5a2','#b7d79d','#5c9980')
    p.box(-52,-8,26,12,black,3)
    p.box(28,-8,26,12,black,3)
    p.path('M-69 -6 Q-65 -89 -42 -106 H41 Q64 -83 69 -6Z',body,black,3)
    p.path('M-56 -83 H56 L61 -67 H-61Z',red,mahogany,1.5)
    p.line('M-52 -79 H54 M-61 -16 H62',cream,2.4)
    p.line('M-48 -97 H49','#204d52',7)
    p.line('M-39 -104 H39',black,9)
    p.oval(-2,-42,24,22,'#1c5251',black,2)
    p.oval(0,-44,21,20,p.grad(-10,-64,8,-26,'#ffffc9','#f09645'),black,2)
    for(let i=0;i<6;i++) p.at(0,-43,()=>p.line('M1 -17 V-13',mahogany,2),-1.38+i*.53)
    p.oval(0,-44,11,11,red,black,2.1)
    p.line('M-1 -44 L-6 -52',cream,2.4)
    for(let i=0;i<3;i++) p.line(`M${34+i*6} -51 l2 17`,'#245556',3)
    p.line('M43 -63 L48 -57','#ffffc8',3.4)
    p.line('M43 -182 Q79 -197 73 -157 L66 -136 Q61 -126 37 -131',black,15)
    p.line('M46 -185 Q76 -198 74 -165','#f06c3c',4)
    p.path('M-55 -192 H55 Q44 -113 31 -103 H-31 Q-48 -117 -55 -192Z',silver(p,-54,108),black,3)
    p.path('M-54 -188 H54 L49 -165 L-50 -149Z','#283a4969')
    p.line('M-40 -124 Q-3 -120 38 -124 M-38 -117 H36',rim,2)
    p.line('M33 -170 L28 -132 M-17 -153 L-14 -134','#ffffcd',3.4)
    p.path('M-53 -195 Q-40 -220 -21 -220 H22 Q45 -213 52 -195Z',body,black,2.8)
    p.line('M17 -216 Q34 -211 40 -204',cream,3)
    p.box(-61,-197,121,13,black,4,black,2)
    p.line('M-56 -194 H56','#84818b',2.3)
    p.box(-18,-228,36,11,black,5)
    p.line('M-10 -225 H8','#b38168',2)
  })
}

function tools(p:Paper) {
  p.line('M21 7 H618',mahogany,10)
  p.line('M26 5 H614','#f7ac6b',4)
  for(let i=0;i<4;i++) p.at(296+74*i,0,()=>{
    p.line('M0 1 Q18 5 5 17 L0 21',rim,4)
    p.box(-6,18,12,72,silver(p,-6,12),4,rim,2)
    p.line('M0 29 V53',i%2?'#d25433':teal,7)
    p.line('M2 29 V48','#fff7bd80',1.8)
    if(i<2) {
      p.oval(0,106,26,30,silver(p,-26,52),rim,2)
      p.line('M-18 107 Q-18 93 0 86',cream,2)
      if(i===1) for(let j=0;j<6;j++) p.at(0,106,()=>p.oval(0,-14,3,3,rim),j*Math.PI/3)
    } else {
      p.path('M-7 72 H7 L23 129 Q0 137 -23 129Z',silver(p,-23,46),rim,2)
      if(i===2) p.line('M-7 98 L-10 120 M0 97 V120 M8 98 L10 120',rim,3.4)
    }
  },(i%2?.07:-.06),.94)
  p.line('M565 8 V30 M601 8 V21 M583 8 V41','#d99547',3)
  chilli(p,565,34,.14,1.06)
  chilli(p,601,24,-.13,.93)
  chilli(p,583,48,.09,.89)
}

export function kitchen(p:Paper) {
  p.shadow(()=>p.box(0,-4,217,422,'#4a7975',1,rim,3),10)
  p.path('M217 0 H236 V390 L217 419Z',p.grad(217,0,236,0,'#357769','#6daf83'),rim,2)
  for(let i=0;i<3;i++) p.at(0,i*136,()=>{
    p.box(0,0,204,130,p.grad(0,0,0,120,'#202939','#3c5357','#618277'))
    p.path('M0 0 H204 V25 L0 75Z','#211f394d')
    if(i===0){
      canister(p,26,120,.83,teal)
      canister(p,98,120,1.02,red)
      pickle(p,170,120,.75,teal)
    } else if(i===1) {
      p.at(0,-136,()=>plates(p))
      canister(p,175,120,.78,teal)
    } else {
      pickle(p,39,120,1,red)
      pickle(p,122,120,.84,teal)
      canister(p,181,120,.56,red)
    }
    p.path('M0 115 H227 L239 123 H0Z','#fec270',mahogany,2)
    p.shadow(()=>p.box(-3,123,242,12,'#bb6e3e',1,mahogany,2.2),6)
    p.line('M0 125 H236','#ffd287',2.4)
    p.line('M207 3 V113','#8eb994',2)
  })
  p.relief(14,-6,630,150,tools,'wall',1.48)
  p.oval(91,493,121,18,'#914b365c')
  p.relief(91,336,133,151,q=>pickle(q,154,480,1.25,red),'floor',1,7)
  p.relief(-5,317,125,185,q=>canister(q,56,492,1.55,teal),'floor',1,10)
  p.relief(76,430,111,84,q=>masala(q,130,508,.94,'#d84c1c','#ff9936'),'floor',1,6)
  chilli(p,195,494,-1.22,.91)
  chilli(p,192,502,-.93,.76)
  p.line('M1200 435 Q1148 425 1150 465',rim,5)
  p.relief(1040,244,170,248,mixer,'floor',.86,9)
  p.relief(942,414,142,94,q=>masala(q,1015,497,1.17,'#eb8214','#ffd13c'),'floor',1.3,11)
  p.relief(1096,459,93,61,q=>masala(q,1144,515,.72,'#8b3923','#df6531'),'floor',1.11,5)
  p.at(1078,509,()=>{
    p.oval(-7,12,24,5,'#68203955')
    p.oval(0,0,18,17,gold,mahogany,1.3)
    p.oval(-2,-1,15,14,'#fff6ae')
    for(let j=0;j<7;j++) p.at(-2,-1,()=>p.path('M0 -1 L-4 -11 Q1 -14 4 -11Z','#efbf35'),j*.9)
  },-.14)
  p.glow(999,383,158,'#ffce6530')
  p.box(0,0,1200,550,p.grad(0,0,1200,0,'#19204459','#15444200','#ffd58400','#ecaa6500','#9e35262b'))
}
