import { Paper, cream, gold, teal, red } from './paper'
import { auto, lane } from './lane'
import { horizon, terraces } from './dusk'

const umber = '#764432', green = '#30766c', tar = '#422d36'

function cloud(p:Paper,x:number,y:number,s:number) {
  p.at(x,y,()=>{
    const cut='M0 0 Q6 -20 34 -18 C32 -35 52 -48 72 -40 C102 -92 162 -76 173 -29 Q205 -37 217 -9 Q242 -16 246 0 Z'
    p.shadow(()=>p.path(cut,p.grad(90,-60,94,0,'#fffde9','#fff0cc','#ffddac'),'#ffffdc',1.8),6,'#8d4a333d')
    p.path('M2 0 Q33 -6 68 -4 Q87 -32 107 -21 Q138 -56 161 -14 Q185 -26 194 -9 L241 -1 Z','#fff9d9aa')
    p.box(30,6,81,4,cream,2)
    p.box(128,7,24,3,cream,2)
  },-.02,s)
}

export function pigeon(p:Paper,x:number,y:number,s:number) {
  p.at(x,y,()=>{
    p.line('M-4 -8 V0 H-8 M2 -8 V0 H-1',umber,2)
    p.path('M19 -9 Q9 -14 4 -21 C5 -39 -15 -34 -13 -24 Q-22 -1 5 -5 L19 -6Z','#4c5963',tar,1.4)
    p.path('M-5 -20 Q5 -19 15 -8 Q-4 -6 -5 -20Z','#92a3a0')
    p.line('M-11 -19 L-5 -16','#67978a',3)
    p.path('M-14 -27 L-21 -24 L-14 -23Z',gold)
    p.oval(-9,-27,2,2,cream)
    p.oval(-9,-27,1,1,tar)
  },0,s,Math.abs(s))
}

export function plant(p:Paper,x:number,y:number,s=1,bloom=true) {
  p.at(x,y,()=>{
    p.oval(-4,0,23,4,'#55182c6b')
    for(let i=-2;i<=2;i++) {
      p.at(0,-26,()=>{
        const len=[42,59,48,53,44][i+2]
        p.path(`M0 3 Q-18 -26 0 -${len} Q19 -23 0 3`,i%2?'#40835d':'#819d42','#245b46',1.4)
        p.path(`M0 2 Q-17 -26 0 -${len}Z`,i%2?'#91ba60':'#bdd257')
        p.line(`M0 0 L0 -${len-1}`,'#315e44',1)
        if(bloom && i%2===0) {
          p.at(0,-len,()=>{
            for(let j=0;j<7;j++) p.at(0,0,()=>p.oval(0,-5,4,5,j%2?'#ff9221':'#ffb116','#d96316',.8),j*.9)
            p.oval(0,0,5,5,'#ffde54')
          })
        }
      },i*.5)
    }
    p.path('M-20 -27 H20 L14 0 H-14Z',p.grad(-18,0,18,0,'#ae3b2d','#e25b37','#ff9b4a'),umber,2)
    p.path('M-20 -22 H19 L18 -18 H-18Z','#831a265c')
    p.box(-23,-30,46,8,p.grad(-18,0,18,0,'#cb552c','#ffa94c','#ffc268'),2,umber,1.8)
    p.line('M-15 -16 L14 -15 M-13 -6 H12','#ffe1af',1.4)
    for(const j of [-10,0,10]) p.path(`M${j} -14 l4 3 -4 3 -4 -3Z`,'#fff1ba')
  },0,s)
}

// Two-tone paper leaves, each visibly creased on its spine.
function creeper(p:Paper,x:number,y:number,angle:number,s:number) {
  p.at(x,y,()=>{
    p.line('M0 0 C35 5 81 -24 113 13 Q143 25 164 6','#345c42',5)
    p.line('M45 -4 Q67 22 58 51 M98 3 Q146 -9 148 -42','#345c42',3)
    for(let j=0;j<21;j++) {
      const X=j<15?j*11:j<18?58:130+j-17
      const Y=j<15?10*Math.sin(j*.57+2):j<18?(j-14)*15:-(j-17)*12
      p.at(X,Y,()=>{
        p.path('M0 0 Q3 -21 27 -24 Q30 1 0 0Z',j%3?'#286653':'#408559','#205148',1)
        p.path('M0 0 Q3 -20 27 -24Z',j%3?'#72a352':'#b4c456')
      },j%2?1.4+j*.02:-.63,1-j%4*.09)
    }
    for(const [x,y] of [[3,2],[43,-16],[61,24],[85,8],[141,-17],[166,12]]) p.at(x,y,()=>{
      for(let j=0;j<3;j++) p.at(0,0,()=>{
        p.path('M0 0 Q-12 -10 -6 -16 L3 -20 Q12 -9 0 0Z',j===2?'#db2951':'#fa5660','#b3304e',1)
        p.line('M0 -3 L1 -14','#ffbc8b',1.6)
      },j*2.1)
      p.oval(0,0,3,3,cream)
    },x*.1,.83)
  },angle,s)
}

// Perspective compresses from stacked terraces to the far end of the street.
function block(p:Paper,x:number,y:number,w:number,wall:string,roof:string,glass:string) {
  p.at(x,y,()=>{
    p.box(0,0,w,430-y,p.grad(0,0,0,430-y,wall,'#f9bd7f'))
    p.box(w*.65,0,w*.35,430-y,'#78406230')
    p.box(-2,-5,w+4,7,roof)
    p.box(0,2,w,9,'#93472827')
    p.box(0,-6,w,2,'#fff3bc')
    p.box(w*.65,2,2,430-y,'#fff3bc66')
    const step=w/3
    for(let t=18;t<413-y;t+=step*1.35+18) {
      for(let j=0;j<3;j++) {
        p.box(step*(.21+j),t,step*.5,step*.82,glass,1)
        p.box(step*(.2+j),t+1,step*.54,3,'#573d2720')
        p.box(step*(.13+j),t+step*.82,step*.65,3,roof)
      }
    }
  })
}

function skyline(p:Paper) {
  for(let i=0;i<18;i++) {
    const y=296+(i*33)%68
    p.at(i*70,y,()=>{
      p.box(0,0,72,430-y,'#e3b18a')
      p.box(38,-10,30,10,'#e3b18a')
      for(let j=0;j<3;j++) p.box(20*j+10,9,9,13,'#76504a1a')
      if(i%3) {
        p.line('M27 0 V-32 M11 -28 H43 M18 -32 L19 -24 M35 -32 V-24','#cba480',2)
      }
    })
  }
}

export function outdoors(p:Paper,chhat:boolean) {
  p.box(0,0,1200,600,chhat
    ? p.grad(0,0,0,420,'#452964','#b5467a','#ff8363','#ffbd6c','#ffe194')
    : p.grad(0,0,0,415,'#47b6c5','#9bdedb','#ffebb8','#ffcb8c'))
  const sunX=chhat?758:875, sunY=chhat?228:148
  p.box(0,0,1200,600,p.light(sunX,sunY,475,'#fffaacd0','#fff0a46b','#ffca6500'))
  p.oval(sunX,sunY,134,134,'#ffedac29')
  p.oval(sunX,sunY,98,98,'#fffaa94d')
  p.oval(sunX,sunY,75,75,p.grad(0,sunY-75,0,sunY+45,'#fffee3','#fff3a4'),'#fff9da',3)
  if(chhat) {
    for(let i=0;i<26;i++) {
      const x=(i*239)%1200, y=(i*97)%116
      p.oval(x,y,i%3?1:1.6,i%3?1:1.6,'#fff9deaa')
      if(i%5===0) p.line(`M${x-3} ${y} h6 M${x} ${y-4} v8`,'#ffd6adaf',1.3)
    }
    p.path('M-20 139 L167 112 Q222 82 280 104 L365 101 L260 121 L130 127Z M97 152 L216 131 L345 127 L251 140Z M1200 90 L1100 100 Q1043 91 1002 113 L883 125 L1073 125 L1200 110Z','#f48a9d9e')
    p.path('M-10 157 L202 134 L288 133 L200 142Z M288 167 L426 148 L506 149 L389 157Z M932 137 L1110 120 L1139 121 L1071 131Z','#ffb59a94')
    p.path('M554 253 L679 238 Q732 235 739 244 L837 240 L920 253Z M698 265 L820 255 L930 266Z','#ffd28cce')
  } else {
    cloud(p,138,124,1.1)
    cloud(p,385,217,.66)
    cloud(p,764,208,1.2)
    cloud(p,916,113,.55)
    cloud(p,585,115,.46)
  }
  p.line('M702 146 q9 -3 15 5 q4 -9 14 -9 M746 119 q9 -2 15 5 q4 -10 16 -10 M743 161 q5 -2 10 4 q4 -7 11 -7','#86543caa',2.7)
  if(chhat) horizon(p)
  else skyline(p)
  p.box(0,417,1200,183,chhat?'#b8747c':'#ffd095')
}

export function neighbourhood(p:Paper,chhat:boolean) {
  if(chhat) return terraces(p)
  for(let i=0;i<13;i++) block(p,i*98,360+(i*27)%42,98,i%2?'#f2ce99':'#f0b87f','#f0b87f','#da9f6b')
  p.path('M0 427 L1200 424 L1200 600 H0Z',p.grad(0,430,0,550,'#eca263','#ffd397','#efba7e'))
  p.path('M0 418 L489 425 L0 515 Z M1200 424 L786 424 L1200 500Z','#d59668')
  p.path('M0 464 L405 443 L306 471 L366 477 L0 510Z M1200 429 L884 455 L979 474 L920 480 L1200 501Z','#bc74483f')
  p.line('M20 523 L408 453 M1170 513 L877 448 M477 492 L536 469 M685 456 L740 479 M599 527 H679 M343 484 L324 489 M745 495 H765','#bd795642',3)
  lane(p)
  // Air between the rear cut-outs and the foreground playing pieces.
  p.box(0,0,1200,550,p.light(608,398,475,'#fff8cfb8','#ffefc06b','#ffebbb1e'))
  p.relief(798,390,99,75,q=>auto(q,835,460,.78),'floor',.93,4)
  p.glow(835,454,170,'#fff0c058')
  p.box(0,0,1200,550,p.grad(0,80,0,530,'#ffc86900','#ffe0b537','#ffc38a58'))
  p.path('M779 192 L906 183 L406 549 H113 Z M935 171 L967 170 L572 550 H482Z','#fff7ce36')
  p.box(0,0,1200,550,p.grad(0,460,0,550,'#7d2b3200','#9944340e','#792b3845'))
}

function wires(p:Paper) {
  p.path('M915 15 L932 15 L957 475 L944 475Z',p.grad(0,10,0,470,'#63505b','#a37665','#7e4b4b'),tar,2)
  p.line('M929 20 L953 470','#ffc97c',3)
  p.line('M881 67 L969 64 M895 89 L955 87',tar,8)
  for(const x of [888,907,941,961]) {
    p.box(x,52,8,15,tar,1)
    p.line(`M${x-1} 55 h10 M${x-1} 60 h10`,'#665461',3)
  }
  p.line('M105 -9 Q441 223 895 54 Q1093 138 1243 -30 M66 -21 Q439 263 910 54 Q1077 146 1205 1 M438 -47 Q797 178 945 53 L1177 -25',tar,2.8)
  p.line('M210 -30 C469 89 627 123 880 66 M940 51 Q1106 172 1241 83 M906 93 Q746 177 718 93 M943 92 Q1025 330 1182 134','#59383b',1.6)
  p.line('M888 91 Q786 114 722 91 M954 88 Q1042 181 1240 103',tar,2.2)
  p.oval(721,95,4,5,tar)
  p.path('M936 343 L951 340 V385 L938 388Z','#eed394',umber,1.3)
  p.line('M935 312 L951 309 M935 317 L952 314 M935 322 L951 319 M938 352 L949 350 M940 377 L949 375',umber,3)
  p.path('M945 354 L939 364 L944 365 L943 372 L950 361 L945 360Z','#d05333')
  pigeon(p,825,82,-.93)
  pigeon(p,784,94,.76)
}

// Drawn in strokes so the tea seller's sign has the same lettering everywhere.
function teaBoard(p:Paper) {
  p.at(0,170,()=>{
    p.shadow(()=>p.path('M-20 -11 L202 3 L202 79 L-20 67Z','#114e50',tar,3),8)
    p.path('M-11 -4 L196 9 L196 73 L-10 62Z',p.grad(0,7,10,65,'#19a592','#087874','#085653'),'#fac852',2.8)
    p.line('M4 1 L166 11 M7 59 L190 69','#fbd15d',1.2)
    const letters='M48 21 C10 -4 6 67 48 46 M62 15 L61 51 M85 15 L85 51 M64 33 L83 33 M99 51 L112 16 L118 16 L131 52 M105 39 L125 39 M145 17 H167 M156 19 V51 M144 52 L167 52'
    p.at(3,4,()=>p.line(letters,tar,10),.06)
    p.at(1,1.5,()=>p.line(letters,'#e58336',10),.06)
    p.at(0,0,()=>p.line(letters,'#ffe878',9),.06)
    p.line('M14 27 Q23 9 41 19 M61 18 V29 M86 23 V36 M118 27 L123 40 M146 25 H162','#fffee2',1.7)
    p.line('M176 28 l7 -5 M177 38 H187 M176 48 l7 6',cream,3)
    p.tape(182,7,.3,.65)
  },-.08)
}

function awning(p:Paper,x:number,y:number,n:number,dye:string) {
  p.at(x,y,()=>{
    p.shadow(()=>p.path(`M0 0 h${n*26} l14 39 H-14Z`,tar),7)
    for(let i=0;i<n;i++) {
      const colour = i%2 ? p.grad(0,0,0,34,'#9f302a',dye,'#ff7142') : p.grad(0,0,0,34,'#e08d51','#ffe49b','#fff5cc')
      const a = i*26, b = a-14+i*28/n, end=b+26+28/n
      p.path(`M${a} 0 l26 0 L${end} 34 H${b} Z`,colour,umber,1.4)
      p.path(`M${b} 34 H${end} v5 q-14 21 -${end-b} 0Z`,i%2?'#bc372d':'#fdcf80',umber,1.8)
      p.line(`M${a+3} 4 L${b+4} 31 M${b+1} 34 H${end-1}`,'#fffee48f',1.6)
      p.line(`M${b+3} 38 h${end-b-6}`,'#fff9c652',3)
    }
  },-.045)
}

function shop(p:Paper) {
  p.shadow(()=>p.path('M-5 -1 L184 -5 L195 464 L-5 485Z',p.grad(0,0,192,0,'#f38e29','#ffc555','#e47e33'),umber,2),13,'#7c293776')
  p.path('M183 -5 L199 0 L208 462 L193 464Z','#a04c36',umber,1.8)
  p.box(13,10,164,132,'#c25235',3,umber,3)
  p.box(27,15,133,116,'#4e3834',1,umber,2)
  for(const x of [39,106]) {
    p.box(x,20,43,119,teal,1,tar,2)
    p.box(x+5,26,32,89,'#246059',0,'#eda558',2)
    for(let y=33;y<112;y+=12) p.box(x+8,y,27,7,p.grad(0,y,0,y+7,'#429387','#207569'))
  }
  p.box(0,98,191,30,'#d7633c')
  p.line('M0 96 H185 M0 126 H186','#ffe4a7',4)
  for(let i=0;i<8;i++) p.path(`M${i*24} 113 l12 -10 10 10 -10 9 Z m7 0 l5 4 5 -4 -5 -5 Z`,gold)
  p.path('M0 93 L191 73 V98 L0 120Z','#54273644')
  p.shadow(()=>p.box(-8,131,211,15,'#f7bb57',0,umber,2))
  plant(p,162,129,.56)
  p.relief(-12,34,161,132,q=>creeper(q,-11,106,-.1,.76),'wall',.7)
  p.box(0,246,174,150,p.grad(14,275,152,402,'#311e30','#673029','#bb502c'),0,umber,3)
  p.path('M35 311 L159 275 L173 278 L99 352 L7 382Z','#ffcf6321')
  p.line('M0 299 Q61 334 170 274',tar,2)
  p.line('M143 276 V311',tar,3)
  p.path('M131 305 L143 291 L159 305Z','#ba6134',tar,1.8)
  p.glow(145,309,68,'#ffba2db9')
  p.oval(145,307,7,10,'#fff7bc')
  p.line('M131 305 H159',gold,3)
  p.box(0,337,174,9,'#bc6a38',0,umber,2)
  for(const x of [12,44,76]) {
    p.box(x,308,26,28,'#a48157',4,'#eab16b',2)
    p.box(x,306,26,5,red,1,umber,1)
    for(let i=0;i<3;i++) p.box(x+4,316+6*i,18,4,'#f2ba69',1)
    p.box(x+2,312,3,14,'#fffdc196',1)
  }
  p.line('M25 370 Q44 350 55 375 L67 363 L73 365 L57 386 M24 370 Q7 349 7 374 Q8 381 23 381','#d6bd8f',6)
  p.path('M22 368 H52 L58 387 Q54 396 16 393Z',p.grad(16,0,58,0,'#58636a','#fff7c2','#9cafa2','#53666d'),tar,2)
  p.line('M19 385 H55 M19 389 H54','#41545a',1.4)
  p.box(18,364,39,6,'#dbdac0',2,tar,2)
  p.oval(36,362,6,3,tar)
  for(let i=0;i<4;i++) p.at(78+i*21,373,()=>{
    p.path('M0 2 H17 L14 20 H4Z',p.grad(0,0,0,20,'#ffe39d','#db6227','#9a391b'),'#ffe0ae',1.5)
    p.box(5,6,2,10,'#ffdc91')
  })
  p.box(0,398,188,64,teal,1,umber,3)
  p.box(0,414,178,38,p.grad(3,414,3,452,'#124442','#216958'),0,'#f6c06e',2)
  p.path('M0 402 H197 L172 417 L0 446Z','#35283859')
  p.path('M66 424 H102 L96 441 H72Z M99 426 Q117 424 102 435 H98',gold,'#933f31',1.2)
  p.line('M65 444 H106 M55 431 H22 M50 436 H39 M115 431 H151 M120 436 H135 M79 421 q-5 -4 -1 -8 M86 421 q5 -5 0 -9',gold,2)
  p.box(-5,391,202,12,'#d57c36',0,umber,2)
  p.box(178,292,13,167,'#ba5e33',1,umber,2)
  p.line('M181 312 V443 M4 394 H194 M2 461 L180 458','#ffc675',3)
  teaBoard(p)
  p.relief(-15,224,242,74,q=>awning(q,-2,237,8,red),'wall',1.8)
  p.path('M-10 467 L201 457 L222 469 L-8 485Z','#cc9067',umber,2)
  p.path('M-10 486 L222 469 V484 L-6 503Z','#ae6b4a',umber,2)
  p.relief(167,378,89,92,q=>plant(q,211,467,.88,false),'floor',1,4)
  p.glow(207,189,113,'#ffcf542c')
}

function cow(p:Paper) {
  const ivory = p.grad(0,32,4,110,'#fffbdc','#ffefc6','#e8b380')
  const tan = p.grad(0,27,9,82,'#bd693e','#a64a30'), line = '#553633'
  p.oval(86,113,110,10,'#6d283552')
  p.line('M177 71 Q211 98 184 106 Q175 107 175 99',line,4)
  p.path('M45 74 Q42 38 74 41 Q91 15 108 42 Q165 26 183 61 Q205 112 152 111 H52 Q30 107 45 74Z',ivory,line,3)
  p.path('M125 40 Q141 54 134 67 Q155 94 180 60 Q170 33 125 40Z M84 87 Q68 54 91 60 Q121 53 115 80Z',tan)
  p.path('M99 108 Q102 97 119 98 Q110 78 141 77 M87 90 Q65 116 47 111 L18 112 Q7 111 18 103 L54 98',ivory,line,2.5)
  p.path('M178 60 Q185 99 128 102 L118 109 L166 109 Q201 102 178 60Z M41 72 L48 97 Q54 81 68 84 L75 54Z','#97432d36')
  p.line('M97 102 Q120 107 131 97 M112 45 Q136 35 164 48 M88 37 Q100 25 106 45','#fff9d1',2)
  p.path('M23 102 L31 111 L13 112 Q6 107 16 103Z',line)
  p.line('M52 72 L73 81',red,8)
  p.oval(56,83,7,7,gold,umber,2)
  p.line('M51 85 Q56 90 61 84 M54 79 H56',cream,1.5)
  p.path('M23 31 Q12 24 18 7 Q23 22 35 23Z M56 23 Q73 20 74 0 Q86 19 66 31Z','#523c39',line,2)
  p.path('M23 34 Q-4 18 -10 40 Q4 49 21 42 M59 30 Q89 21 96 43 Q74 54 61 37Z',tan,line,2)
  p.path('M19 44 Q14 16 45 19 Q77 17 69 50 Q58 80 23 72Z',ivory,line,2.8)
  p.path('M43 23 Q66 13 68 41 Q57 59 49 45 Q53 30 43 23Z',tan)
  p.path('M1 39 Q10 29 23 39 Q11 43 1 39 M68 36 Q87 30 91 43 Q78 47 68 36Z','#e98862')
  p.path('M24 48 Q13 16 36 19 L30 12 Q40 12 42 21 L49 15 L47 23 Q28 22 24 48Z',ivory,line,1.7)
  p.oval(23,50,5,3,'#f7775c99')
  p.oval(58,50,5,3,'#f7775c99')
  p.oval(38,64,24,13,p.grad(0,52,0,75,'#ffbf97','#ec8a73'),line,2.3)
  p.oval(28,63,3,4,line)
  p.oval(45,62,3,4,line)
  p.line('M30 69 Q37 74 45 68',line,1.7)
  p.line('M22 42 Q28 49 33 42 M47 41 Q54 48 60 40',line,2.6)
}

function dairy(p:Paper) {
  p.shadow(()=>p.path('M1012 -9 H1210 V461 L993 437Z',p.grad(1110,0,1110,432,'#a35657','#f48a59','#df724d'),umber,3),12)
  p.path('M1013 0 L1050 0 L1033 444 L997 439Z',p.grad(1000,0,1054,0,'#eb9d59','#c45e45'))
  p.line('M1016 4 L998 432 M1049 0 L1040 241','#ffd891',2.3)
  p.box(1056,0,125,160,'#693d38',2,umber,4)
  for(const x of [1066,1123]) {
    p.box(x,10,48,121,green,0,tar,3)
    p.box(x+6,18,36,83,'#245c54',0,'#82b486',2)
    for(let i=0;i<6;i++) p.box(x+9,23+i*12,29,6,'#367565',1)
  }
  p.path('M1013 0 H1200 V55 L1006 112Z','#1e214333')
  p.path('M983 101 L1060 150 H1200 L1200 177 L1023 166Z','#62283c42')
  for(let i=0;i<15;i++) {
    p.box(982+i*16,101,5,55,'#654344',1)
    p.box(982+i*16,103,1.7,41,'#ef9a56')
  }
  p.box(972,96,241,9,'#f2b76e',1,umber,2)
  p.shadow(()=>p.path('M1061 92 L1117 92 L1114 149 L1058 146Z',p.grad(1058,93,1119,97,'#ef5859','#af2143','#da4457','#ee5861'),umber,2),4)
  p.line('M1059 128 L1115 131 M1059 136 L1115 139','#fbc85f',4)
  for(let j=0;j<3;j++) p.path(`M${1070+17*j} 103 l5 8 -6 5 -5 -6 Z`,'#ffa95c')
  plant(p,1008,150,.72)
  plant(p,1161,151,.85,false)
  p.relief(1119,-15,107,165,q=>creeper(q,1187,-6,1.38,.72),'wall',.94)
  p.path('M1005 161 L1200 158 V238 L1194 216 L1074 203 L1049 229 L1010 212Z','#79253973')
  p.shadow(()=>p.path('M968 151 H1210 V179 L970 166Z','#fcb666',umber,3),7)
  p.line('M975 155 L1200 154','#ffeaa4',3)
  p.path('M1021 267 H1200 V445 Q1150 455 1021 445Z','#164647',umber,3)
  for(let y=277;y<440;y+=14) {
    p.box(1025,y,180,12,p.grad(0,y,0,y+11,'#4b9880','#32806e','#1e605c'))
    p.box(1025,y,174,2,'#9caf733d')
  }
  p.box(1159,271,8,165,'#154348')
  p.line('M1160 273 V435','#e2bd83',3)
  p.path('M1024 275 H1200 V313 L1102 333 L1026 404Z','#29153747')
  p.path('M990 436 L1200 441 V460 L985 459Z','#b86a4d',umber,2)
  p.line('M997 439 L1200 443','#f5aa5e',5)
  p.box(1002,257,205,16,p.grad(0,257,0,273,'#ffe985','#ea9c58'),2,umber,2)
  p.line('M1019 176 L1001 193 M1158 179 L1168 200',tar,3)
  p.at(953,188,()=>{
    p.shadow(()=>p.box(5,8,208,75,'#173f48',4,tar,3),9,'#5926389a')
    p.box(0,0,208,75,'#21655a',4,tar,2.5)
    p.box(5,5,198,65,p.grad(0,5,0,70,'#fff6bd','#ffe8a9','#ffd380'),3,'#fbb642',2)
    p.path('M7 8 H106 L25 68 H7Z M123 8 H146 L62 68 H42Z','#ffffd73d')
    const c=p.c
    c.font='bold 42px "Nirmala UI","Mangal",sans-serif'
    c.textAlign='center'
    c.fillStyle='#d87c40'
    c.fillText('दूध घर',105,49,173)
    c.fillStyle='#ae261f'
    c.fillText('दूध घर',104,47,173)
    p.path('M12 32 l6 -8 6 8 -6 9 Z M185 32 l6 -8 6 8 -6 9Z',teal)
    p.line('M30 56 h35 M143 56 h35',red,2)
    p.line('M12 11 H193 M12 64 H196','#b67942',1)
    p.line('M6 3 H198','#f9db79',2)
  },.033)
  p.at(1118,439,()=>{
    const metal=p.grad(-24,0,24,0,'#4d7275','#ffefb8','#91a69a','#405464')
    p.line('M-20 -51 C-22 -92 20 -91 20 -51','#ffd693',3)
    p.path('M-24 0 V-50 L-14 -63 V-71 H14 V-63 L24 -50 V0Z',metal,'#583e3e',2)
    p.box(-18,-74,36,6,metal,2,'#594037',2)
    p.line('M-22 -48 H22 M-22 -44 H22 M-21 -11 H21','#405063',2)
    p.line('M-12 -39 V-15','#fffee1',3)
    p.path('M1 -38 Q16 -21 1 -20 Q-14 -21 1 -38Z','#1e796e')
  })
  p.glow(1000,213,190,'#ffd16b2f')
  p.path('M1066 450 Q1112 388 1178 412 L1195 462 L1059 481Z','#48213961')
  plant(p,1192,464,1.15)
  p.relief(980,378,218,130,q=>q.at(996,396,()=>cow(q),-.06,.92),'floor',1.13,14)
}

export function street(p:Paper) {
  p.path('M0 463 L187 440 L296 470 L204 478 L252 484 L78 548 L0 541Z M899 476 L951 467 L886 453 L1200 426 V524Z','#79314242')
  p.path('M958 473 L832 550 H790 L944 473Z','#65304857')
  // Light grazes the road through the dairy's balcony railing.
  p.at(1054,472,()=>{
    p.c.transform(1,-.03,-2.28,1,0,0)
    const fade=p.grad(0,-4,0,75,'#45243773','#56253b43','#682c3714')
    p.box(-12,5,258,7,fade)
    p.box(-14,50,259,7,fade)
    for(let i=0;i<12;i++) {
      const x=21*i
      p.box(x,12,5,38,fade)
      p.path(`M${x-6} 31 l9 -10 9 10 -9 11Z`,fade)
    }
  })
  p.path('M-10 454 L208 455 L152 486 L0 529Z','#5531455e')
  wires(p)
  shop(p)
  dairy(p)
  p.box(0,0,1200,550,p.grad(0,0,1200,0,'#51153126','#ff883300','#ffdd8400','#ff883300','#51153129'))
}

export function pavement(p:Paper, accent:string) {
  p.box(0,550,1200,50,'#cd8a4d')
  p.flutes(0,575,1200,14)
  p.box(0,591,1200,9,'#ae683a')
  p.path('M-1 550 L224 550 L229 552 L320 550 H825 L830 552 L1201 550 V568 L957 568 L951 566 L624 570 L330 568 L0 570Z',accent,tar,2.8)
  p.line('M1 554 H222 M239 554 H822 M835 554 H1199','#ffecbdad',3)
  for(let i=0;i<14;i++) p.at(i*88,560,()=>p.line('M6 2 H21 M27 2 h3 M72 -3 h6','#63382c6e',1.7))
  for (const x of [121,593,1085]) p.tape(x,581,x===593?.13:-.2,1.04)
}
