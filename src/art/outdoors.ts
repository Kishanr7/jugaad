import { Paper, cream, gold, teal, red } from './paper'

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
    for(let i=-2;i<=2;i++) {
      p.at(0,-26,()=>{
        const len=i%2 ? 52 : 40
        p.path(`M0 3 Q-14 -26 0 -${len} Q15 -23 0 3`,i%2?'#4b8960':'#738e38','#315e44',1.5)
        p.line('M0 0 L1 -31','#315e44',1.5)
        if(bloom && i%2===0) {
          p.oval(0,-39,8,7,red)
          p.oval(-3,-41,6,6,gold)
          p.oval(3,-39,4,4,'#ffa30e')
        }
      },i*.53)
    }
    p.path('M-20 -27 H20 L14 0 H-14Z','#c65836',umber,2)
    p.path('M-18 -24 H11 L6 -2 H-13Z','#ef8058')
    p.box(-23,-30,46,8,'#ff9e65',2,umber,2)
    p.line('M-15 -16 L14 -15 M-13 -9 H12','#ffe1af',2)
  },0,s)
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

function skyline(p:Paper,chhat:boolean) {
  for(let i=0;i<18;i++) {
    const y=chhat ? 254+(i*37)%78 : 296+(i*33)%68
    p.at(i*70,y,()=>{
      p.box(0,0,72,430-y,chhat?'#da8283':'#e3b18a')
      p.box(38,-10,30,10,chhat?'#de8a7e':'#e3b18a')
      for(let j=0;j<3;j++) p.box(20*j+10,9,9,13,'#76504a1a')
      if(i%3) {
        p.line('M27 0 V-32 M11 -28 H43 M18 -32 L19 -24 M35 -32 V-24',chhat?'#b67479':'#cba480',2)
      }
    })
  }
  const palette = chhat ? ['#af6677','#be6f79','#955566'] : ['#f0b87f','#f2ce99','#da9f6b']
  for(let i=0;i<13;i++) block(p,i*98,(chhat?320:360)+(i*27)%42,98,palette[i%2],palette[0],palette[2])
}

export function outdoors(p:Paper,chhat:boolean) {
  p.box(0,0,1200,600,chhat
    ? p.grad(0,0,0,440,'#573982','#d95983','#ff9363','#ffd880','#ffddab')
    : p.grad(0,0,0,415,'#47b6c5','#9bdedb','#ffebb8','#ffcb8c'))
  const sunX=chhat?758:875, sunY=chhat?228:148
  p.box(0,0,1200,600,p.light(sunX,sunY,475,'#fffaacd0','#fff0a46b','#ffca6500'))
  p.oval(sunX,sunY,134,134,'#ffedac29')
  p.oval(sunX,sunY,98,98,'#fffaa94d')
  p.oval(sunX,sunY,75,75,p.grad(0,sunY-75,0,sunY+45,'#fffee3','#fff3a4'),'#fff9da',3)
  cloud(p,138,124,1.1)
  cloud(p,385,217,.66)
  cloud(p,764,chhat?274:208,1.2)
  cloud(p,916,113,.55)
  cloud(p,585,115,.46)
  p.line('M702 146 q9 -3 15 5 q4 -9 14 -9 M746 119 q9 -2 15 5 q4 -10 16 -10 M743 161 q5 -2 10 4 q4 -7 11 -7','#86543caa',2.7)
  skyline(p,chhat)
  if(chhat) {
    p.box(0,417,1200,183,'#b8747c')
    return
  }
  for(const [x,y,w,colour] of [[360,291,89,'#e9ac76'],[783,284,97,'#ecb884'],[285,226,112,'#e29b68'],[848,238,135,'#dca478'],[183,166,136,'#de8c67'],[911,171,140,'#ebb376']] as const) {
    p.shadow(()=>p.box(x,y,w,430-y,colour),10,'#ac562f47')
    block(p,x,y,w,colour,'#ffd298','#ae6d56')
  }
  p.path('M215 325 L396 363 V434 L206 482 Z M860 342 L979 302 V461 L860 429 Z','#e7a774')
  for(const x of [326,913]) p.at(x,0,()=>{
    p.path('M0 283 L6 446 L-2 446 L-5 286Z','#965f58')
    p.line('M-21 302 H25 M-13 296 V305 M9 304 V296','#965f58',3)
  })
  p.line('M121 102 Q246 298 334 297 Q657 427 927 298 Q1073 238 1092 92 M311 299 Q535 449 901 299','#775353a3',1.6)
  p.path('M0 427 L1200 424 L1200 600 H0Z',p.grad(0,430,0,550,'#e9b47e','#efc590','#f2cc96'))
  p.path('M0 418 L489 425 L0 515 Z M1200 424 L786 424 L1200 500Z','#d59668')
  p.path('M0 464 L405 443 L306 471 L366 477 L0 510Z M1200 429 L884 455 L979 474 L920 480 L1200 501Z','#bc74483f')
  p.line('M20 523 L408 453 M1170 513 L877 448 M477 492 L536 469 M685 456 L740 479 M599 527 H679 M343 484 L324 489 M745 495 H765','#bd795642',3)
  // Air between the rear cut-outs and the foreground playing pieces.
  p.box(0,0,1200,550,p.light(608,398,455,'#fff8cf85','#ffefc04a','#ffebbb12'))
  p.path('M779 192 L906 183 L406 549 H113 Z M935 171 L967 170 L572 550 H482Z','#fff7ce36')
  p.box(0,0,1200,550,p.grad(0,460,0,550,'#7d2b3200','#9944340e','#792b3845'))
}

function wires(p:Paper) {
  p.path('M915 15 L932 15 L957 475 L944 475Z','#74544b',tar,2)
  p.line('M919 20 L942 454','#b9865c',4)
  p.line('M881 67 L969 64 M895 89 L955 87',tar,8)
  for(const x of [888,907,941,961]) {
    p.box(x,52,8,15,tar,1)
    p.line(`M${x-1} 55 h10 M${x-1} 60 h10`,'#665461',3)
  }
  p.line('M105 -9 Q441 223 895 54 Q1093 138 1243 -30 M66 -21 Q439 263 910 54 Q1077 146 1205 1 M438 -47 Q797 178 945 53 L1177 -25',tar,2.8)
  p.line('M210 -30 C469 89 627 123 880 66 M940 51 Q1106 172 1241 83 M906 93 Q746 177 718 93 M943 92 Q1025 330 1182 134','#59383b',1.6)
  p.line('M888 91 Q786 114 722 91 M954 88 Q1042 181 1240 103',tar,2.2)
  p.oval(721,95,4,5,tar)
  pigeon(p,825,82,-.93)
  pigeon(p,784,94,.76)
}

// Drawn in strokes so the tea seller's sign has the same lettering everywhere.
function teaBoard(p:Paper) {
  p.at(0,170,()=>{
    p.shadow(()=>p.path('M-20 -11 L202 3 L202 79 L-20 67Z','#114e50',tar,3),8)
    p.path('M-11 -4 L196 9 L196 73 L-10 62Z',teal,'#fac852',2.8)
    const letters='M48 21 C10 -4 6 67 48 46 M62 15 L61 51 M85 15 L85 51 M64 33 L83 33 M99 51 L112 16 L118 16 L131 52 M105 39 L125 39 M145 17 H167 M156 19 V51 M144 52 L167 52'
    p.at(3,4,()=>p.line(letters,tar,10),.06)
    p.at(0,0,()=>p.line(letters,'#ffdf77',9),.06)
    p.line('M176 28 l7 -5 M177 38 H187 M176 48 l7 6',cream,3)
    p.tape(182,7,.3,.65)
  },-.08)
}

function awning(p:Paper,x:number,y:number,n:number,dye:string) {
  p.at(x,y,()=>{
    p.shadow(()=>p.path(`M0 0 h${n*26} l14 39 H-14Z`,tar),7)
    for(let i=0;i<n;i++) {
      const colour = i%2 ? dye : '#ffdf9f'
      const a = i*26, b = a-14+i*28/n, end=b+26+28/n
      p.path(`M${a} 0 l26 0 L${end} 34 H${b} Z`,colour,umber,1.4)
      p.path(`M${b} 34 H${end} v5 q-14 21 -${end-b} 0Z`,colour,umber,1.8)
      p.line(`M${b+3} 38 h${end-b-6}`,'#fff9c652',3)
    }
  },-.045)
}

function shop(p:Paper) {
  p.shadow(()=>p.path('M-5 -1 L184 -5 L195 464 L-5 485Z','#eba13f',umber,2))
  p.box(13,10,164,132,'#c25235',3,umber,3)
  p.box(27,15,133,116,'#4e3834',1,umber,2)
  for(const x of [39,106]) {
    p.box(x,20,43,119,teal,1,tar,2)
    p.box(x+5,26,32,89,'#246059',0,'#eda558',2)
    for(let y=33;y<112;y+=12) p.box(x+8,y,27,5,'#217b70')
  }
  p.box(0,98,191,30,'#d7633c')
  p.line('M0 96 H185 M0 126 H186','#ffe4a7',4)
  for(let i=0;i<8;i++) p.path(`M${i*24} 113 l12 -10 10 10 -10 9 Z`,gold)
  p.shadow(()=>p.box(-8,131,211,15,'#f7bb57',0,umber,2))
  plant(p,165,129,.66)
  p.box(0,246,174,150,'#55322b',0,umber,3)
  p.box(0,337,174,9,'#bc6a38',0,umber,2)
  for(const x of [12,44,76]) {
    p.box(x,308,26,28,'#a48157',4,'#eab16b',2)
    p.box(x,306,26,5,red,1,umber,1)
    for(let i=0;i<3;i++) p.box(x+4,316+6*i,18,4,'#f2ba69',1)
    p.box(x+2,312,3,14,'#fffdc196',1)
  }
  p.line('M146 331 v26 M133 344 h27','#fdb050',2)
  p.path('M135 332 L143 314 H149 L156 332 Z',gold,umber,1.5)
  p.line('M25 370 Q44 350 55 375 L67 363 L73 365 L57 386 M24 370 Q7 349 7 374 Q8 381 23 381','#9cafa2',6)
  p.path('M22 368 H52 L58 387 Q54 396 16 393Z','#9cafa2',tar,2)
  p.box(18,364,39,6,'#dbdac0',2,tar,2)
  p.oval(36,362,6,3,tar)
  for(let i=0;i<4;i++) p.at(78+i*21,373,()=>{
    p.path('M0 2 H17 L14 20 H4Z','#e48346','#ffe0ae',1.7)
    p.box(5,5,2,10,'#fac080')
  })
  p.box(0,398,188,64,teal,1,umber,3)
  p.box(0,414,178,38,'#30615b',0,'#f6c06e',2)
  p.box(-5,391,202,12,'#d57c36',0,umber,2)
  p.box(178,292,13,167,'#ba5e33',1,umber,2)
  p.line('M181 312 V443','#ec9852',3)
  teaBoard(p)
  awning(p,-2,237,8,red)
  p.path('M-10 467 L201 457 L222 469 L-8 485Z','#cc9067',umber,2)
  p.path('M-10 486 L222 469 V484 L-6 503Z','#ae6b4a',umber,2)
  plant(p,211,467,.88,false)
}

function cow(p:Paper) {
  const ivory = '#ffebbe', tan = '#a75c39', line = '#553633'
  p.oval(98,112,105,11,'#84483450')
  p.line('M177 71 Q211 98 184 106 Q175 107 175 99',line,4)
  p.path('M45 74 Q42 38 74 41 Q91 15 108 42 Q165 26 183 61 Q205 112 152 111 H52 Q30 107 45 74Z',ivory,line,3)
  p.path('M125 40 Q141 54 134 67 Q155 94 180 60 Q170 33 125 40Z M84 87 Q68 54 91 60 Q121 53 115 80Z',tan)
  p.path('M97 105 Q102 97 119 98 Q110 78 141 77 M87 90 Q65 116 47 111 L18 112 Q7 111 18 103 L54 98',ivory,line,2.5)
  p.path('M23 102 L31 111 L13 112 Q6 107 16 103Z',line)
  p.line('M52 72 L73 81',red,8)
  p.oval(56,83,7,7,gold,umber,2)
  p.path('M23 31 Q12 24 18 7 Q23 22 35 23Z M56 23 Q73 20 74 0 Q86 19 66 31Z','#523c39',line,2)
  p.path('M23 34 Q-4 18 -10 40 Q4 49 21 42 M59 30 Q89 21 96 43 Q74 54 61 37Z',tan,line,2)
  p.path('M19 44 Q14 16 45 19 Q77 17 69 50 Q58 80 23 72Z',ivory,line,2.8)
  p.path('M43 23 Q66 13 68 41 Q57 59 49 45 Q53 30 43 23Z',tan)
  p.oval(38,64,24,13,'#ec9d7c',line,2.3)
  p.oval(28,63,3,4,line)
  p.oval(45,62,3,4,line)
  p.line('M22 42 Q28 49 33 42 M47 41 Q54 48 60 40',line,2.6)
}

function dairy(p:Paper) {
  p.shadow(()=>p.path('M1012 -9 H1210 V461 L993 437Z','#e88768',umber,3))
  p.path('M1013 0 L1050 0 L1033 444 L997 439Z','#b75d50')
  p.box(1056,0,125,160,'#693d38',2,umber,4)
  for(const x of [1066,1123]) {
    p.box(x,10,48,121,green,0,tar,3)
    p.box(x+6,18,36,83,'#245c54',0,'#82b486',2)
    for(let i=0;i<6;i++) p.box(x+9,23+i*12,29,6,'#367565',1)
  }
  for(let i=0;i<15;i++) p.box(982+i*16,101,5,55,'#654344',1)
  p.box(972,96,241,9,'#f2b76e',1,umber,2)
  p.path('M1061 92 L1117 92 L1114 149 L1058 146Z','#d34152',umber,2)
  p.line('M1059 128 L1115 131 M1059 136 L1115 139','#fbc85f',4)
  plant(p,1008,150,.72)
  plant(p,1161,151,.85,false)
  p.shadow(()=>p.path('M968 151 H1210 V179 L970 166Z','#fcb666',umber,3),7)
  p.box(1021,267,199,178,'#275d54',2,umber,3)
  for(let y=302;y<427;y+=14) p.box(1027,y,184,7,'#3e7660')
  p.line('M1161 285 V415','#e2bd83',4)
  p.box(1002,257,205,16,'#fac467',2,umber,2)
  p.line('M1019 176 L1001 193 M1158 179 L1168 200',tar,3)
  p.at(953,188,()=>{
    p.shadow(()=>p.box(0,0,208,75,'#21655a',4,tar,3))
    p.box(5,5,198,65,'#ffe6a6',3,'#fbb642',2)
    const c=p.c
    c.font='bold 42px "Nirmala UI","Mangal",sans-serif'
    c.fillStyle='#b72d25'
    c.textAlign='center'
    c.fillText('दूध घर',104,47,173)
    p.path('M12 32 l6 -8 6 8 -6 9 Z M185 32 l6 -8 6 8 -6 9Z',teal)
    p.line('M30 56 h35 M143 56 h35',red,2)
  },.033)
  plant(p,1192,464,1.15)
  p.at(996,396,()=>cow(p),-.06,.92)
}

export function street(p:Paper) {
  p.path('M0 463 L187 440 L335 471 L228 473 L349 483 L128 536 L0 530 Z M899 476 L951 467 L886 453 L1200 426 V524Z','#913f3745')
  p.path('M949 473 L905 547 L880 547 L945 473Z','#7731324f')
  wires(p)
  shop(p)
  dairy(p)
  p.box(0,0,1200,550,p.grad(0,0,1200,0,'#5115313d','#ff883300','#ffdd8400','#ff883300','#51153142'))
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
