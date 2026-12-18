import { Paper } from './paper'

const latte = '#ffdd99', brick = '#b8664d', dusk = '#864551'

// A little folded house. The painted front creases away from the narrow end wall.
function house(p:Paper,x:number,y:number,s:number,direction:number,wall:string,shutter:string,strip:string) {
  p.at(x,y,()=>{
    const end = 'M0 -241 L108 -200 L154 -207 V-29 L108 -22 L0 0Z'
    p.shadow(()=>p.path(end,brick),6,'#92433266')
    p.path('M108 -200 L154 -207 V-29 L108 -22Z',p.grad(0,-205,0,-9,wall,brick))
    p.path('M108 -200 L154 -207 V-29 L108 -22Z',direction>0?'#ffe5a92e':'#66295553')
    p.path('M0 -241 L108 -200 V-22 L0 0Z',p.grad(0,-227,0,-12,wall,latte,wall))
    p.path('M0 -239 L108 -199 V-190 L77 -190 L0 -217Z M0 -121 L109 -113 V-90 L0 -74Z', '#81383c55')
    p.path('M106 -202 L155 -210 V-201 L106 -193Z',latte)
    p.path('M-5 -248 L108 -204 V-192 L-5 -236Z M-3 -132 L110 -125 L109 -114 L-3 -117Z',wall,brick,1.6)
    p.line('M-4 -247 L108 -203 L154 -209 M-3 -133 L111 -126 L154 -130 M108 -192 V-23','#ffe6a7',3)
    for (const [X,Y,S] of [[14,-205,1],[65,-189,.79],[118,-190,.78]]) p.at(X,Y,()=>{
      p.c.transform(1,X>108?-.11:.22,0,1,0,0)
      p.box(0,0,30,53,dusk,1,latte,3)
      p.box(4,4,23,47,shutter)
      p.box(-4,52,38,5,latte)
      p.path('M7 2 L7 40 L24 5 Z','#fff9c73b')
      p.line('M15 2 V51 M1 13 H29',latte,2)
    },0,S)
    // The projecting balcony casts a scalloped shadow on the shop below.
    p.path('M-10 -120 L102 -114 L112 -120 L0 -126Z',dusk)
    for(let i=0;i<8;i++) p.line(`M${i*15-7} ${-151+i} v32`,shutter,3.5)
    p.line('M-9 -151 L104 -143 L113 -148 L113 -119',shutter,4)
    p.path('M12 -147 L45 -144 L42 -121 L10 -122Z',strip)
    p.line('M12 -129 L43 -126',latte,2)
    p.path('M-12 -127 L103 -121 L112 -124 V-115 L104 -110 L-12 -113Z',latte,brick,2)
    p.path('M10 -93 L94 -94 V-21 L10 -4Z',dusk)
    for(let i=0;i<11;i++) p.path(`M12 ${-90+i*7.5} L91 ${-91+i*6.3} v5 L12 ${-85+i*7.5}Z`,shutter)
    for(let i=0;i<8;i++) {
      const a=i*12
      p.path(`M${a+5} -102 h12 l-6 17 q-7 13 -13 0Z`,i%2?strip:latte)
    }
    p.path('M-4 -84 L94 -84 L93 -73 L52 -79 L10 -68Z','#572d405c')
    p.path('M-4 1 L109 -22 L154 -29 L164 -26 L111 -14 L-4 9Z',latte)
  },0,s*direction,s)
}

// A neighbourhood single-screen cinema stops the view down the lane.
// The road bends behind it to the right.
function cinema(p:Paper) {
  const green='#37857a', tile='#ad4d44', purple='#684359', peach='#ffbc61'
  p.path('M398 418 L610 421 L630 435 L384 450Z','#9f49504f')
  p.at(434,424,()=>{
    p.shadow(()=>p.path('M0 7 V-96 L34 -108 H155 L181 -84 V4Z',tile),8,'#5f354453')
    p.path('M4 7 V-89 L42 -99 H160 V10Z',p.grad(10,-98,96,4,'#ef9752','#f7ba68','#df8048'))
    p.path('M160 -101 L183 -86 V5 L160 10Z',purple)
    p.path('M64 -75 V-117 H77 V-132 H92 V-147 H115 V-130 H131 V-117 H144 V-74Z',green)
    p.path('M144 -117 L162 -109 V-73 H144Z M115 -147 L130 -140 V-131 H115Z','#266960')
    p.line('M65 -116 H140 M76 -132 H131 M92 -146 H114 M70 -108 H136',peach,3)
    p.box(74,-106,62,68,'#6a3f51')
    for(let i=0;i<7;i++) p.box(78+i*8,-104,4,45,tile)
    p.oval(104,-112,20,20,peach,tile,3)
    p.oval(104,-112,16,16,green)
    for(let i=0;i<5;i++) p.at(104,-112,()=>p.oval(0,-9,4,4,latte),Math.PI*2*i/5)
    p.oval(104,-112,2,2,latte)
    p.path('M32 -75 H163 V-15 L34 -24Z','#8f4041')
    for(let i=0;i<3;i++) p.at(47+39*i,-2,()=>{
      p.path('M0 0 V-38 Q14 -61 28 -38 V0Z',purple)
      p.box(4,-27,20,28,green)
      p.line('M14 -27 V0 M2 -28 H26',peach,2)
      p.box(-7,-50,4,52,peach)
    })
    p.path('M24 -85 H172 V-58 H24Z',tile,brick,1.5)
    p.path('M31 -80 H166 V-64 H31Z',latte)
    p.line('M36 -72 H63 M132 -72 H160 M82 -72 H116',tile,4)
    for(const j of [71,124]) p.path(`M${j} -78 l6 6 -6 6 -6 -6 Z`,green)
    p.path('M32 -57 H172 L154 -42 H19Z',green)
    p.line('M18 -43 H155 L172 -58',peach,3.5)
    for(let i=0;i<12;i++) p.oval(25+11*i,-47,1.7,1.7,'#fff394')
    p.path('M25 0 H161 V4 H25Z M18 5 H166 V9 H18Z',peach,brick,1)
  })
  // Walkway on the other side of the alley, partly hidden by the tree.
  p.path('M650 415 V348 H776 V433 L651 427Z','#de7951')
  for(let j=0;j<5;j++) p.box(659+24*j,370,13,48,purple,6)
  p.path('M641 354 H790 V368 H641Z',latte)
  p.path('M631 425 L684 418 L761 434 L685 434Z','#a0504555')
  p.path('M718 439 L697 439 L704 380 L692 362 L712 370 L746 344 L718 383Z',purple)
  for(const [x,y,r] of [[684,371,25],[712,350,36],[754,354,29],[727,328,21],[677,335,18]]) {
    p.oval(x,y,r,r,p.grad(x-r,y,x+r,y,'#4e806a','#99ae4b'))
    p.path(`M${x-r} ${y} q${r} ${-r} ${2*r} 0 q${-r*.8} ${-r*1.9} ${-2*r} 0 Z`,'#bfd062')
  }
}

export function lane(p:Paper) {
  // Recede in scale and saturation toward the centre of the play space.
  cinema(p)
  house(p,420,439,.42,1,'#d48c64','#906862','#bd6551')
  house(p,800,436,.43,-1,'#e3b66b','#a36857','#bd6551')
  house(p,329,451,.76,1,'#d3836d','#855869','#c86245')
  house(p,863,450,.68,-1,'#79afa1','#458779','#be5a3f')
  house(p,177,478,1.35,1,'#e28b53','#4f867e','#c94738')
  house(p,1042,469,1.28,-1,'#d46f66','#705172','#318c82')
  // Criss-crossing power lines give the distant lane a roof of its own.
  p.line('M121 102 Q246 298 334 297 Q657 427 927 298 Q1073 238 1092 92 M311 299 Q535 449 901 299','#775353a3',1.6)
  p.line('M193 230 Q495 404 851 293','#674454b0',1.7)
  for(let i=0;i<22;i++) {
    const t=(i+1)/24, x=193+604*t+54*t*t, y=230+348*t-285*t*t
    p.path(`M${x} ${y} l12 ${6-10*t} l-5 15 Z`,['#be4845','#f49534','#488c7f'][i%3])
  }
}

export function auto(p:Paper,x:number,y:number,s:number) {
  p.at(x,y,()=>{
    const black='#57394a', green='#28746e', yellow='#ffba39'
    p.oval(12,2,67,7,'#78382c55')
    for(const a of [-28,26,59]) {
      p.oval(a,-6,10,11,black)
      p.oval(a-1,-6,5,6,latte)
    }
    p.path('M-40 -18 L-39 -62 Q-39 -76 -21 -78 L43 -76 Q51 -76 55 -66 L68 -35 L67 -19Z',black)
    p.path('M-40 -17 L-41 -62 Q-39 -76 -21 -78 L43 -76 Q51 -76 55 -66 L68 -35 L67 -19 L60 -19 L49 -65 L16 -66 L16 -35 L-40 -31Z',yellow,black,2)
    p.path('M-32 -62 H7 V-45 L-28 -41Z M46 -61 L53 -36 H22 V-61Z','#724854')
    p.path('M26 -58 H44 L30 -40 H26Z','#ffefb66b')
    p.path('M-40 -35 L16 -38 L53 -37 L67 -39 V-16 L53 -13 H3 V-7 H-22 Q-25 -19 -40 -18Z',green,black,2)
    p.line('M-37 -30 L14 -33 V-15 M20 -33 H54',latte,2)
    p.box(-43,-29,12,8,'#c63929',1,latte,1.5)
    p.box(-17,-21,18,9,yellow,1,black,1)
    p.box(28,-29,18,8,latte,1)
    p.oval(62,-25,7,8,latte,black,2)
    p.path('M52 -11 Q65 -23 73 -7 L64 -10Z',green,black,2)
    p.box(-42,-71,95,5,black,2)
    p.box(22,-81,18,7,latte,2,black,2)
  },0,s)
}
