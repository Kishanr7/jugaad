import { Paper, cream, red, gold, teal } from './paper'
import { pigeon, plant } from './outdoors'
import { dovecote, leftWall, pipework } from './backyard'

const wire = '#533747', shade = '#974e58'

function tank(p:Paper,x:number,y:number,s:number) {
  p.at(x,y,()=>{
    const barrel=p.grad(0,0,160,0,'#13102d','#242447','#25243c','#4a234e','#975054','#e77f42')
    p.line('M-24 -97 H35 M142 -25 H181 V92 H154',wire,13)
    p.line('M-24 -97 H35 M142 -25 H181 V92 H154','#e48c69',8)
    p.box(172,17,17,10,'#fead77',2,wire,2)
    p.shadow(()=>p.path('M3 -8 L3 -131 Q3 -144 43 -156 H118 Q159 -146 159 -134 V-5 Q88 6 3 -8Z',barrel,'#2a193a',3),9,'#2a0e2aa4')
    p.path('M5 -131 Q43 -179 151 -146 L157 -134 Q95 -150 5 -131Z','#4c3554')
    p.line('M8 -135 Q71 -144 153 -136 M126 -152 Q157 -144 158 -132 L157 -8','#ffba73',2.6)
    p.line('M132 -127 V-9 M141 -126 V-11','#ffad6159',4)
    p.path('M7 -115 Q88 -133 150 -117 L113 -84 L10 -32Z','#1915356e')
    for(let i=0;i<5;i++) p.at(0,-113+i*24,()=>{
      p.line('M3 0 Q78 6 160 0','#190f2d',10)
      p.line('M4 -2 Q79 4 158 -2','#5a415e',4)
      p.line('M101 0 L157 -3','#df885d',3)
      p.line('M128 -3 L156 -4','#ffd872',2)
    })
    p.box(34,-166,91,14,'#433346',4,'#3b293a',3)
    p.line('M38 -164 H122 L123 -157','#ffb84f',2)
    p.path('M35 -148 L123 -150 L104 -142 L22 -142Z','#27192e92')
    for(let j=0;j<10;j++) p.line(`M${39+j*9} -161 v5`,'#a2615d',1.8)
    p.at(83,-76,()=>{
      p.oval(-6,6,33,32,'#190d2dbe')
      p.oval(0,0,31,31,p.grad(-26,20,19,-26,'#143447','#207578'),'#dfa55e',2.4)
      p.oval(0,0,27,27,'','#e7bb69',1.4)
      p.path('M0 -23 Q3 -15 12 -4 C31 23 -23 28 -15 0Z',p.grad(-10,0,12,0,'#ea7836','#ffce63'))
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

const grille='M0 0 H58 V47 H0Z M29 3 L21 10 L10 11 L9 19 L3 24 L10 29 L11 37 L21 37 L29 45 L37 37 L47 37 L48 29 L55 24 L48 19 L47 11 L37 10Z'

// The slotted panels and the cast use the same punches. Project the pattern
// along the tiles so even the tiny centre diamonds survive the low sun.
function throughLight(p:Paper) {
  p.at(0,475,()=>{
    p.c.transform(1,0,1.02,-.91,0,0)
    const shadow=p.grad(0,0,0,-71,'#28163abc','#44133898','#59214383')
    p.box(0,-8,1280,8,shadow)
    p.box(0,-69,1280,15,shadow)
    for(let i=0;i<22;i++) p.at(i*58,-54,()=>{
      p.path(grille,shadow)
      p.path('M29 13 L40 24 L29 36 L19 24Z M1 22 H21 V25 H1Z M37 22 H58 V25 H37Z',shadow)
    })
  })
}

function parapet(p:Paper) {
  for(let i=0;i<21;i++) p.at(i*58,421,()=>{
    p.path(grille,p.grad(0,0,0,47,'#522345','#ae4a42','#882c4b'))
    p.path('M29 3 L21 10 L10 11 L9 19 L3 24 L10 29 L11 37 L17 33 L16 27 L11 23 L16 20 L17 14 L23 14Z','#491a3b')
    p.path('M29 45 L37 37 L47 37 L48 29 L55 24 L48 19 L47 11 L43 16 L44 23 L38 29 L38 34Z','#ffc454')
    p.line('M3 1 V45 M12 37 L21 37 L29 45 L37 37 L47 37','#ff9b49',1.9)
    p.path('M29 13 L40 24 L29 36 L19 24Z',i%3?'#bb4d47':'#295f6a')
    p.line('M19 24 L29 13 L40 24','#ffcd60',2.2)
    p.line('M4 24 H53','#b64944',2.2)
    p.oval(29,24,3.3,3.3,'#ffbb59')
  })
  p.path('M0 407 H1200 V421 H0Z M0 467 H1200 V475 H0Z',p.grad(0,407,0,473,'#e97a36','#d26253','#762541'))
  p.path('M0 405 H1200 L1193 410 H0Z',p.grad(0,0,1200,0,'#ffa148','#ffe495','#ffb649'))
  p.line('M0 408 H1200 M0 467 H1200','#ffde72',3.6)
  p.line('M0 412 H1200 M0 470 H1200','#ff9b38',2)
  p.line('M0 419 H1200','#7a284d',3)
  p.box(0,420,1200,12,p.grad(0,420,0,433,'#341333be','#34133300'))
  for(let i=0;i<21;i++) {
    p.line(`M${58*i+4} 405 l-4 4 v10`,'#8d3f37',1.3)
    p.line(`M${58*i+6} 405 l-4 4 v8`,'#ffe174',1.3)
  }
}

export function rooftop(p:Paper) {
  p.box(0,475,1200,75,p.grad(0,475,0,550,'#ea702d','#ffbc51','#d4653d'))
  p.glow(650,493,440,'#fff484bc')
  for(let j=0;j<3;j++) for(let i=0;i<12;i++) {
    const a=(i-5.5)*112, b=(i-5.5)*17, y=[475,494,520,550][j]
    const gap=[19,26,30][j]
    const x=600+a+b*j
    p.path(`M${x} ${y} h${111+j*17} l${b+17} ${gap} h-${128+j*17} Z`,(i+j)%3===0?'#a83a3826':'#ffe27723','#90344d80',1.6)
    p.line(`M${x+3} ${y+2} h${102+j*17}`,'#fff08db2',2)
  }
  p.box(0,471,1200,79,p.grad(0,471,0,550,'#ffdb8818','#ffaa4347','#69254869'))
  throughLight(p)
  parapet(p)
  p.box(0,474,1200,9,p.grad(0,475,0,482,'#351130ab','#38143a00'))
  p.path('M0 465 H219 L95 550 H0Z M996 460 L1200 451 V550 H719Z','#3b19459a')
  p.path('M226 465 L0 455 V550 H77Z M995 452 H1200 V523 L875 541Z','#32122f57')
  p.path('M0 312 L213 318 V485 L0 505Z',p.grad(3,362,210,317,'#793555','#b44f57','#dc6c4e'),wire,2.5)
  p.path('M0 315 L213 315 L213 342 L0 389Z','#59234553')
  p.path('M213 318 L227 321 L226 476 L213 485Z','#ff995c',shade,2)
  p.path('M0 300 L33 281 L211 285 L228 306Z','#f8723a',wire,1.8)
  p.shadow(()=>p.path('M0 300 L228 306 V323 L0 319Z','#da653f',wire),8)
  p.at(0,304,()=>{
    p.flutes(0,0,220,8)
    p.box(0,0,218,8,'#57243883')
  },.02)
  p.path('M0 301 L192 305 L203 298 L190 285 L12 282Z','#46203d95')
  p.line('M0 302 L225 309 M213 327 V469','#ffdc7f',2.8)
  for(const [x,y] of [[16,352],[49,376],[153,346],[162,449],[117,433]]) p.box(x,y,36,13,'#dc7b66',1,shade,1.5)
  leftWall(p)
  tank(p,19,299,1.02)
  pipework(p)
  p.path('M205 512 L116 548 L141 550 L215 513Z M253 503 L155 550 H171 L263 505Z','#36143799')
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
  p.path('M994 345 L1200 315 V494 L994 474Z',p.grad(997,340,1180,447,'#ea823d','#a63648','#43214c'),shade,3)
  p.path('M1062 348 L1197 330 V475 L1060 460Z','#30132e86')
  for(let j=0;j<9;j++) p.line(`M${1063+15*j} ${352-2*j} v113`,'#9b3740',6)
  p.path('M979 344 L1016 322 L1200 303 V320Z','#ffae50',shade,1.4)
  p.path('M994 345 L1200 315 V357 L995 401Z','#7629576e')
  p.shadow(()=>p.path('M978 344 L1200 318 V335 L978 358Z','#ffbc6b',shade,3))
  dovecote(p)
  p.line('M982 346 L1200 319 M998 363 V467','#ffe181',3)
  p.line('M1007 338 V239 M994 239 H1028 M1014 223 L1015 252 M1002 225 V248',wire,4)
  p.path('M989 258 Q1027 252 1039 304 Q993 314 989 258Z',p.grad(996,253,1021,303,'#df7e60','#69305a'),wire,2)
  p.line('M992 259 Q1009 260 1036 302 M1022 270 L1039 252','#f5c869',3)
  p.relief(1063,376,137,134,q=>plant(q,1133,503,1.3,false),'floor',1.78,8)
  p.relief(985,385,101,107,q=>plant(q,1038,486,.91),'floor',1.78,6)
  p.relief(1063,458,90,71,q=>plant(q,1104,523,.68),'floor',1.78,6)
  p.oval(959,494,26,5,'#9e535455')
  p.relief(930,449,57,49,q=>pigeon(q,958,492,1.13),'floor',2,6)
  p.glow(720,405,272,'#ffad5321')
  p.box(0,0,1200,550,p.grad(0,0,1200,0,'#1d103d53','#60184200','#ffab5300','#611b4500','#29133946'))
  washing(p)
}
