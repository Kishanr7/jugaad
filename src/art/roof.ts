import { Paper, cream, red, gold, teal } from './paper'
import { pigeon, plant } from './outdoors'

const wire = '#533747', shade = '#974e58'

function tank(p:Paper,x:number,y:number,s:number) {
  p.at(x,y,()=>{
    const barrel=p.grad(0,0,160,0,'#513a51','#59475e','#494055','#343042')
    p.line('M-24 -97 H35 M142 -25 H181 V92 H154',wire,13)
    p.line('M-24 -97 H35 M142 -25 H181 V92 H154','#e48c69',8)
    p.box(172,17,17,10,'#fead77',2,wire,2)
    p.shadow(()=>p.path('M3 -8 L3 -131 Q3 -144 43 -156 H118 Q159 -146 159 -134 V-5 Q88 6 3 -8Z',barrel,'#3b293a',3))
    p.line('M8 -135 Q71 -144 153 -136','#ad7266',2)
    for(let i=0;i<5;i++) p.at(0,-113+i*24,()=>{
      p.line('M3 0 Q78 -3 160 0','#2c2639',9)
      p.line('M4 -2 Q79 -5 158 -2','#736078',4)
      p.line('M9 -3 L36 -4','#ba8073',2)
    })
    p.box(34,-166,91,14,'#433346',4,'#3b293a',3)
    p.line('M38 -163 H76','#d27c5b',2)
    p.at(83,-76,()=>{
      p.oval(0,0,31,31,'#563951','#db9668',2)
      p.path('M0 -23 Q3 -15 12 -4 C31 23 -23 28 -15 0Z','#e29a65')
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
    p.path('M-43 0 L0 -42 L0 0Z M0 0 L42 0 L0 52Z',gold)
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
      for(const x of [5,38]) p.box(x,-6,6,18,'#ffd389',1,shade,1.5)
    },[-.05,.05,.02][i])
  }
  p.at(1047,76,()=>{
    p.shadow(()=>p.path('M-19 0 H22 L53 17 L42 40 L28 34 L33 80 H-31 L-27 35 L-39 40 L-50 18Z',cream,wire,2))
    p.line('M-17 2 Q0 28 16 2 M-29 72 H30 M-46 28 L-31 20 M34 21 L47 28','#ed8750',5)
    p.box(-16,-6,6,18,gold,1,wire,1.5)
    p.box(10,-6,6,18,gold,1,wire,1.5)
  },-.24)
  kite(p,887,69,.85,'#d34268',.46)
  kite(p,431,73,.64,teal,-.23)
  pigeon(p,328,88,-.75)
}

export function rooftop(p:Paper) {
  // The parapet and floor form two shallow tiers of the paper stage.
  p.path('M0 412 H1200 V489 H0Z','#de816d',shade,2)
  p.box(0,407,1200,10,'#ffbd73',0,shade,2)
  p.box(0,417,1200,7,'#bd6359')
  for(let i=0;i<24;i++) p.at(5+i*51,429,()=>{
    p.path('M0 8 L13 0 L26 8 L13 15 Z M0 29 L13 21 L26 29 L13 36Z','#c76b65')
  })
  p.path('M0 475 H1200 V550 H0Z',p.grad(0,475,0,550,'#ffb573','#f4a863'))
  p.path('M0 462 L1200 470 L1200 505 L980 477 L170 477 L0 522Z','#9a4a5559')
  p.line('M0 505 H1200 M0 535 H1200','#c778655f',2)
  for (let i=0;i<10;i++) p.line(`M${120*i} 477 l${(i-5)*25} 75`,'#ac5e5a44',2)
  p.path('M0 312 L213 318 V485 L0 505Z','#bf615f',wire,2.5)
  p.shadow(()=>p.path('M0 300 L228 306 V323 L0 319Z','#f09a70',wire))
  for(const [x,y] of [[16,352],[49,376],[153,346],[162,449],[117,433]]) p.box(x,y,36,13,'#dc7b66',1,shade,1.5)
  tank(p,19,299,1.02)
  p.line('M-4 174 H16 V295 Q14 335 39 339 H75 V499',wire,13)
  p.line('M-4 174 H16 V295 Q14 335 39 339 H75 V499','#f0a36d',7)
  p.box(65,416,20,10,'#ffc083',1,wire,2)
  p.line('M173 269 L208 516 M218 261 L261 506',wire,9)
  for(let i=0;i<7;i++) p.line(`M${178+i*5} ${289+i*34} l46 -7`,wire,6)
  pigeon(p,134,131,.94)
  p.path('M994 345 L1200 315 V494 L994 474Z','#e68c68',shade,3)
  p.shadow(()=>p.path('M978 344 L1200 318 V335 L978 358Z','#ffbc6b',shade,3))
  tank(p,1026,334,.86)
  p.line('M986 352 V236 M973 237 H1007 M993 221 L994 250 M981 223 V246',wire,4)
  p.path('M968 258 Q1006 252 1018 304 Q972 314 968 258Z','#ae6977',wire,2)
  p.line('M1001 270 L1018 252',wire,4)
  plant(p,1133,503,1.3,false)
  plant(p,1038,486,.91)
  plant(p,1104,523,.68)
  p.oval(959,494,26,5,'#9e535455')
  pigeon(p,958,492,1.13)
  washing(p)
}
