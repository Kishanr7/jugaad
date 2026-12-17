import { Paper, cream, red, gold, teal } from './paper'
import { pigeon, plant } from './outdoors'

const wire = '#533747', shade = '#974e58'

function tank(p:Paper,x:number,y:number,s:number) {
  p.at(x,y,()=>{
    const barrel=p.grad(0,0,160,0,'#251d3b','#403250','#493551','#6a3d57','#a1555a')
    p.line('M-24 -97 H35 M142 -25 H181 V92 H154',wire,13)
    p.line('M-24 -97 H35 M142 -25 H181 V92 H154','#e48c69',8)
    p.box(172,17,17,10,'#fead77',2,wire,2)
    p.shadow(()=>p.path('M3 -8 L3 -131 Q3 -144 43 -156 H118 Q159 -146 159 -134 V-5 Q88 6 3 -8Z',barrel,'#3b293a',3))
    p.path('M5 -131 Q43 -179 151 -146 L157 -134 Q95 -150 5 -131Z','#4c3554')
    p.line('M8 -135 Q71 -144 153 -136 M126 -152 Q157 -144 158 -132 L157 -8','#ffba73',2.6)
    p.line('M132 -127 V-9 M141 -126 V-11','#ffad6145',4)
    for(let i=0;i<5;i++) p.at(0,-113+i*24,()=>{
      p.line('M3 0 Q78 -3 160 0','#2c2639',9)
      p.line('M4 -2 Q79 -5 158 -2','#736078',4)
      p.line('M101 -4 L157 -3','#df885d',2)
      p.line('M128 -4 L156 -3','#ffc882',1.8)
    })
    p.box(34,-166,91,14,'#433346',4,'#3b293a',3)
    p.line('M38 -164 H122 L123 -157','#f4a057',2)
    p.at(83,-76,()=>{
      p.oval(-3,4,33,32,'#2c183f99')
      p.oval(0,0,31,31,p.grad(0,-30,0,26,'#7c4153','#563951'),'#db9668',2)
      p.path('M0 -23 Q3 -15 12 -4 C31 23 -23 28 -15 0Z','#f5a051')
      p.line('M-8 2 Q-9 9 -2 11',cream,3)
    },-.05)
  },0,s)
}

function kite(p:Paper,x:number,y:number,s:number,colour:string,angle:number) {
  p.at(x,y,()=>{
    p.line('M0 51 C44 76 -13 117 38 127',wire,1.9)
    for(const [X,Y] of [[11,68],[16,94],[26,118]]) p.at(X,Y,()=>{
      p.path('M-10 -6 L10 6 V-6 L-10 6 Z',colour,wire,1.5)
    },Y===118?-.6:.1)
    p.shadow(()=>p.path('M-45 0 L0 -44 L45 0 L0 54 Z',colour,wire,2.5),4)
    p.path('M-43 0 L0 -42 L0 0Z M0 0 L42 0 L0 52Z',p.grad(-19,-35,12,33,'#fff58f',gold))
    p.path('M-42 0 L1 0 L0 50Z','#72154655')
    p.line('M-35 -1 L-5 -32 M7 33 L33 3 M15 -19 L27 -6','#fff0b2',2)
    p.line('M-45 0 Q0 -32 45 0 M0 -43 V54',wire,2)
    p.oval(0,5,10,10,cream,wire,2)
    p.path('M0 44 L-13 58 H13 Z',gold,wire,2)
  },angle,s)
}

function washing(p:Paper) {
  p.line('M-5 0 Q347 184 675 -16 M650 -17 Q1009 188 1215 0 M934 0 Q1073 191 1213 69',wire,3)
  const linen=[['#cb4761','#ffbf65'],[teal,cream],['#e7783e','#ffdd83']]
  for(let i=0;i<3;i++) {
    const [dye,trim]=linen[i]
    p.at(43+i*76,[24,51,70][i],()=>{
      p.shadow(()=>p.path('M0 0 Q22 5 48 0 Q47 26 63 75 L8 78 Q-4 34 0 0Z',dye,wire,2),4)
      p.line('M7 62 L56 59 M8 69 L58 66',trim,3)
      p.path('M28 4 Q23 31 34 74 L46 74 Q35 39 38 3Z','#68294233')
      p.path('M6 1 L19 1 Q11 24 24 76 L11 76Z','#fff5cc23')
      for(let k=0;k<3;k++) p.path(`M${11+13*k} 41 l4 -7 4 7 -4 6 Z`,trim)
      p.line('M48 2 Q47 26 63 75 L30 76','#ffcb7f',2.2)
      for(const x of [5,38]) p.box(x,-6,6,18,'#ffd389',1,shade,1.5)
    },[-.05,.05,.02][i])
  }
  p.at(1047,76,()=>{
    p.shadow(()=>p.path('M-19 0 H22 L53 17 L42 40 L28 34 L33 80 H-31 L-27 35 L-39 40 L-50 18Z',cream,wire,2))
    p.line('M-17 2 Q0 28 16 2 M-29 72 H30 M-46 28 L-31 20 M34 21 L47 28','#ed8750',5)
    p.path('M-24 28 L-7 39 L-8 77 L-28 77Z M12 12 L28 23 L30 78 L22 78 Z','#be744134')
    p.path('M-15 39 L0 24 L15 39 L0 57Z',red)
    p.path('M-15 39 L0 24 V39Z M0 39 H15 L0 57Z',gold)
    p.box(-16,-6,6,18,gold,1,wire,1.5)
    p.box(10,-6,6,18,gold,1,wire,1.5)
  },-.24)
  kite(p,887,69,.85,'#d34268',.46)
  kite(p,431,73,.64,teal,-.23)
  pigeon(p,328,88,-.75)
}

// A simple pierced balustrade. Its holes are the same shape in the sunset cast.
function parapet(p:Paper) {
  for(let i=0;i<21;i++) p.at(i*58,421,()=>{
    const tile='M0 0 H58 V47 H0Z M29 4 L21 14 L11 15 L10 22 L5 24 L11 27 L13 34 L21 34 L29 43 L37 34 L46 34 L47 27 L53 24 L46 21 L45 14 L37 14Z'
    p.path(tile,p.grad(0,0,0,47,'#903e60','#da7359','#a84e5a'))
    p.line('M3 1 V45 M13 33 L22 33 L29 42 L36 33 L45 33','#f7935e',1.8)
    p.path('M29 12 L38 24 L29 35 L20 24 Z','#d86753')
    p.line('M21 24 L29 13 L37 24','#ffc475',1.7)
    p.line('M29 3 V44 M4 24 H53','#d36b5c',2.2)
  })
  p.path('M0 407 H1200 V421 H0Z M0 467 H1200 V475 H0Z',p.grad(0,407,0,473,'#ffb65d','#d26253','#ad4454'))
  p.line('M0 409 H1200 M0 468 H1200','#ffd880',3)
  p.line('M0 421 H1200','#96385b',3)
}

export function rooftop(p:Paper) {
  p.box(0,475,1200,75,p.grad(0,475,0,550,'#ffae57','#ffbf6b','#e27c53'))
  p.glow(640,489,340,'#fff2938f')
  p.line('M0 504 H1200 M0 535 H1200','#9c464580',2)
  p.line('M0 507 H1200 M0 538 H1200','#ffe77875',2)
  for (let i=0;i<10;i++) p.line(`M${120*i} 477 l${(i-5)*25} 75`,'#a44e5a62',2)
  p.relief(0,405,1200,72,parapet,'floor',2.48,2)
  p.path('M0 465 H219 L112 550 H0Z M996 460 L1200 451 V550 H767Z','#66234769')
  p.path('M0 312 L213 318 V485 L0 505Z',p.grad(3,362,210,317,'#793555','#b44f57','#dc6c4e'),wire,2.5)
  p.path('M0 315 L213 315 L213 342 L0 389Z','#59234553')
  p.path('M213 318 L227 321 L226 476 L213 485Z','#ff995c',shade,2)
  p.shadow(()=>p.path('M0 300 L228 306 V323 L0 319Z','#f09a70',wire),8)
  p.line('M0 302 L225 309 M213 327 V469','#ffdc7f',2.8)
  for(const [x,y] of [[16,352],[49,376],[153,346],[162,449],[117,433]]) p.box(x,y,36,13,'#dc7b66',1,shade,1.5)
  tank(p,19,299,1.02)
  p.line('M-4 174 H16 V295 Q14 335 39 339 H75 V499',wire,13)
  p.line('M-4 174 H16 V295 Q14 335 39 339 H75 V499','#f0a36d',7)
  p.box(65,416,20,10,'#ffc083',1,wire,2)
  p.relief(163,252,106,275,q=>{
    q.line('M173 269 L208 516 M218 261 L261 506',wire,11)
    for(let i=0;i<7;i++) {
      q.line(`M${178+i*5} ${289+i*34} l46 -7`,wire,8)
      q.line(`M${181+i*5} ${286+i*34} l42 -7`,'#da7e5b',2)
    }
    q.line('M176 269 L211 514 M221 261 L264 505','#ffb474',2.4)
    q.line('M168 276 L178 275 M170 282 L180 281 M214 267 L222 266 M214 273 L224 272','#e97451',3)
  },'wall',2.58)
  pigeon(p,134,131,.94)
  p.path('M994 345 L1200 315 V494 L994 474Z',p.grad(997,340,1180,447,'#ffb65a','#bd5260','#84345b'),shade,3)
  p.path('M994 345 L1200 315 V357 L995 401Z','#7629576e')
  p.shadow(()=>p.path('M978 344 L1200 318 V335 L978 358Z','#ffbc6b',shade,3))
  tank(p,1026,334,.86)
  p.line('M982 346 L1200 319 M998 363 V467','#ffe181',3)
  p.line('M986 352 V236 M973 237 H1007 M993 221 L994 250 M981 223 V246',wire,4)
  p.path('M968 258 Q1006 252 1018 304 Q972 314 968 258Z','#ae6977',wire,2)
  p.line('M1001 270 L1018 252',wire,4)
  p.relief(1063,376,137,134,q=>plant(q,1133,503,1.3,false),'floor',1.78,8)
  p.relief(985,385,101,107,q=>plant(q,1038,486,.91),'floor',1.78,6)
  p.relief(1063,458,90,71,q=>plant(q,1104,523,.68),'floor',1.78,6)
  p.oval(959,494,26,5,'#9e535455')
  p.relief(930,449,57,49,q=>pigeon(q,958,492,1.13),'floor',2,6)
  p.glow(720,405,308,'#ffa9574e')
  p.box(0,0,1200,550,p.grad(0,0,1200,0,'#36173955','#60184200','#ffab5300','#611b4500','#381b4544'))
  washing(p)
}
