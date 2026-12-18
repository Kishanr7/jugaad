import { bake, Paper } from '../art/paper'
import { auto } from '../art/lane'
import type { SetBuilder } from './set'

// Paint in the model's units, reserving the highest texel density for close-ups.
export function card(id:string,w:number,h:number,scale:number,paint:(p:Paper)=>void,blur=0) {
  return bake('bazaar-'+id,w*scale,h*scale,p=>p.at(0,0,()=>{
    paint(p)
    if(blur){
      p.c.filter=`blur(${blur*p.c.canvas.width/w}px)`
      p.c.globalCompositeOperation='copy'
      p.c.drawImage(p.c.canvas,0,0,w,h)
    }
  },0,scale))
}

export function noise(seed:number) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

const ivory='#ffdf9d', shadow='#623649', tile='#176365'

function horizon(p:Paper) {
  const r=noise(433)
  p.box(0,0,4100,1250,p.grad(0,0,0,1040,'#3da5b5','#91d9cd','#ffe0a1','#ffb65e'))
  p.glow(2630,535,1080,'#fff4adf0')
  p.oval(2630,535,118,118,'#ffffd5')
  for(let i=0;i<24;i++){
    const x=r()*4100,y=230+r()*540
    p.path(`M${x} ${y} q34 -31 77 -27 q111 -123 225 -35 q104 -12 171 27 Z`,'#fffdd633')
  }
  for(const [j,hue] of ['#bb8b7e','#a3635e','#814d59'].entries()) {
    p.c.globalAlpha=.36+j*.19
    for(let x=-10;x<4100;){
      const w=100+r()*174,y=600+j*114+r()*255
      p.box(x,y,w,1250-y,hue)
      p.box(x+13,y+18,w*.84,1210-y,j===2?'#de9462':'#ffcb83')
      p.box(x-7,y,w+16,12,'#ffe49d')
      if(r()<.46){
        p.box(x+18,y-63,64,65,hue)
        p.oval(x+50,y-63,32,33,hue)
        p.box(x+48,y-129,4,66,hue)
      } else {
        p.box(x+w-41,y-81,5,82,hue)
        p.box(x+w-52,y-70,39,4,hue)
      }
      for(let a=0;a<4;a++)for(let b=0;b<2;b++){
        p.box(x+20+a*(w-30)/4,y+43+b*69,w*.095,39,hue,6)
      }
      x+=w-4
    }
  }
  p.c.globalAlpha=1
  p.box(0,0,4100,1250,p.grad(0,580,0,1200,'#ffe08300','#ffe09c75','#ffcf758e'))
  p.glow(2310,876,650,'#fff3b8c9')
}

function alley(p:Paper) {
  const r=noise(113)
  for(let i=0;i<6;i++){
    const x=i*120,y=[110,55,207,155,72,121][i]
    p.box(x,y,120,402-y,i%2?'#db9057':'#9a5754')
    p.box(x+30,y,90,402-y,i%2?'#ffe8ae':'#efbc7b')
    p.box(x+30,y,90,9,shadow)
    p.box(x+28,y-12,95,12,ivory)
    p.box(x+92,y-56,4,55,shadow)
    p.path(`M${x+94} ${y-50} l48 13 -48 8Z`,i%2?'#dd3425':tile)
    for(let j=0;j<2;j++){
      p.box(x+45+34*j,y+31,26,49,tile,9)
      p.box(x+43+34*j,y+69,31,5,'#ffdb88')
    }
    p.box(x+26,y+93,98,201,'#844547')
    p.box(x+31,y+101,87,251,i%2?tile:shadow)
    for(let j=0;j<6;j++)p.path(`M${x+24+j*17} ${y+86} h18 l-9 31 q-8 14 -18 0Z`,j%2?ivory:'#c5402a')
    for(let j=0;j<26;j++){
      const a=r()*Math.PI*2,b=r()*74
      p.oval(x+b*Math.cos(a),300+b*Math.sin(a),19,19,r()<.5?'#7a8b46':'#345f51')
    }
    p.box(x-4,306,10,99,'#724542')
  }
  p.box(0,388,720,44,'#efb769')
  p.path('M0 382 H720 V398 L215 415 H0Z','#974854')
  p.at(388,407,()=>auto(p,0,0,1.27),0,-1,1)
  p.c.globalCompositeOperation='source-atop'
  p.box(0,0,720,432,p.grad(0,0,90,352,'#ffde8c8f','#ffda81ac','#ffa26064'))
  p.glow(449,135,261,'#fff4b294')
}

function rangoli(p:Paper) {
  p.oval(0,0,137,137,'#ba552e94','#fff0b0ba',5)
  p.oval(0,0,109,109,'#d6814e','#fff6ceac',4)
  for(let i=0;i<16;i++)p.at(0,0,()=>{
    p.path('M0 -101 Q-32 -64 0 -33 Q32 -64 0 -101Z',i%2?'#fbc769':'#358783','#ffe8ae',3)
    p.path('M0 -160 Q-21 -143 0 -121 Q21 -143 0 -160Z','#b55132','#ffe8ae',3)
    p.oval(0,-112,5,5,'#fff6ce')
  },i*Math.PI/8)
  p.oval(0,0,39,39,'#dd5230',ivory,4)
  p.oval(0,0,21,21,ivory)
}

// Coordinates on this sheet are x and -z. Shadows stay pinned to the paving
// even as the player looks first across a shop front and then down its side.
function paving(p:Paper) {
  const r=noise(9183)
  p.box(-630,-1450,2460,1470,p.grad(0,-1200,0,0,'#ffa95b','#ecc075','#f5ca8b','#ce8759'))
  for(let i=0;i<28;i++){
    for(let j=-1;j<25;j++){
      const x=j*108-649+(i%2)*54,y=-i*56-28
      p.box(x,y,106,54,['#fff7b532','#fff9e532','#9d45371d','#7f3a2921'][Math.floor(r()*4)],4)
      p.line(`M${x+106} ${y+4} h-102 v45`,'#ffedaf68',1.7)
      p.line(`M${x+106} ${y+6} v47 h-100`,'#823e364d',2.6)
    }
  }
  for(const x of [254,919]){
    p.box(x,-1420,58,1398,'#983f2b97')
    for(let i=0;i<33;i++)p.at(x+29,-22-i*44,()=>{
      p.path('M0 -22 L25 0 L0 22 L-25 0Z',i%2?'#355d5d':'#a66543',ivory,2)
    })
    for(const a of [1,54])p.box(x+a,-1420,3,1398,ivory)
  }
  p.at(632,-344,()=>rangoli(p))
  p.path('M-700 -1450 H1850 V-800 H-700Z','#ffdfa6')
  p.path('M-730 -880 H251 L420 -720 L800 -260 L829 -288 L1272 -822 L1910 -832 V-1440 H-730Z','#ffd99364')
  // The gateway, far colonnade, and the lower pair of shop awnings.
  p.path('M274 -869 H942 L660 -710 H63 Z M-500 -840 H326 L93 -93 H-610Z M865 -866 H1960 V-73 H877 L905 -172 L638 -160 L567 -244 L730 -352Z','#68374c68')
  p.path('M-660 -646 H272 L33 -130 L175 -111 L71 -39 L-660 -11Z M971 -692 H1850 V-15 H809 L705 -83 L909 -290 L785 -386Z','#402b475e')
  p.path('M-624 -286 H199 L-5 -85 H-626Z M927 -315 L1764 -308 V-75 H670Z','#411f3c82')
  for(const [x,z,rx,ry] of [[221,290,167,55],[841,574,150,47],[970,191,136,52],[459,872,328,45]]){
    p.at(x,-z,()=>p.glow(0,0,rx,'#301436bf'),0,1,ry/rx)
  }
  p.at(862,-170,()=>{
    p.c.transform(1,0,-1.9,1,0,0)
    p.box(0,0,520,14,'#4f1f38a1')
    p.box(-55,94,460,7,'#4f1f38a1')
    for(let i=0;i<14;i++){
      p.box(i*28,14,7,80,'#4f1f3880')
      p.path(`M${i*28+3} 38 l12 16 -12 16 -12 -16Z`,'#4f1f3880')
    }
  })
  for(let i=0;i<110;i++){
    const x=50+r()*1120,y=-10-r()*500
    p.oval(x-4,y+3,7,3,'#68233738')
    p.oval(x,y,5,3,i%3?'#ea9428':'#b14324')
  }
  p.glow(770,-730,662,'#ffdfa55c')
}

function cupola(p:Paper) {
  p.line('M0 0 V61',shadow,6)
  p.line('M2 0 V61','#ffe591',2)
  for(const [y,r] of [[12,7],[25,12],[35,17]])p.oval(0,y,r,r*.65,p.grad(-r,y,r,y,'#81422e','#e99a39','#fff4ac'))
  const dome='M-80 132 C-109 72 -27 62 0 32 C29 62 110 75 80 132Z'
  p.path(dome,p.grad(-82,0,86,0,'#213c50','#13656a','#39a090','#9ed598'),shadow,3)
  for(let i=-3;i<=3;i++){
    const x=i*24
    p.path(`M0 34 C${x*.43} 60 ${x*1.42} 80 ${x} 131 L${x-20} 132 Q${x*.97-16} 79 0 34Z`,i<0?'#20224245':'#fffbb52b')
    p.line(`M0 34 C${x*.43} 60 ${x*1.42} 80 ${x} 131`,i<0?'#64b18e':'#d9e692',2.4)
  }
  p.path('M-87 124 Q0 110 87 124 L104 141 H-104Z',tile,shadow,3)
  p.line('M-103 140 H103 M-82 125 Q0 112 82 125','#ffd37c',4)
  p.box(-98,143,196,10,shadow)
  p.box(-85,151,170,84,p.grad(0,151,0,235,'#4e233b','#aa5044'))
  for(const x of [-78,-26,26,78]) {
    p.box(x-6,149,13,90,p.grad(x-6,0,x+7,0,'#ab5b41','#ffcd7f','#ffecac'))
    p.box(x-11,163,23,8,ivory)
    if(x<70)p.path(`M${x+7} 222 v-32 q0 -10 19 -18 q19 8 19 18 v32Z`,'#482e40',ivory,2.5)
  }
  p.box(-91,223,182,14,'#ce7849',2,ivory,3)
}

function flower(p:Paper) {
  for(let i=0;i<8;i++)p.at(0,0,()=>p.path('M0 0 Q-14 -11 0 -27 Q14 -11 0 0Z',ivory,'#ce6645',1.7),i*Math.PI/4)
  p.oval(0,0,7,7,tile)
}

const arch='M-125 633 V423 Q-124 389 -96 390 Q-99 362 -74 361 Q-71 331 -43 334 Q-34 310 0 292 Q34 310 43 334 Q71 331 74 361 Q99 362 96 390 Q124 389 125 423 V633'

function gateway(p:Paper) {
  p.at(327,0,()=>{
    p.at(0,4,()=>cupola(p))
    for(const x of [-242,242])p.at(x,128,()=>cupola(p),0,.72)
    p.box(-322,267,644,360,p.grad(-325,410,325,120,'#8e3340','#dc7051','#ffb05e'))
    p.path('M-319 267 H316 L262 329 H-320Z','#782c386b')
    for(const x of [-236,236]){
      p.box(x-91,270,182,350,p.grad(x-94,460,x+92,460,'#ac4743','#db684a','#f78d4d'))
      p.box(x-76,296,152,313,'#cc504019',3,ivory,3)
      p.box(x-63,334,126,150,'#8f3c3b',4,ivory,4)
      p.path(`M${x-52} 470 v-71 q0 -32 52 -53 q52 21 52 53 v71Z`,shadow,ivory,4)
      for(let i=-2;i<=2;i++){
        p.box(x+18*i-4,366+Math.abs(i)*10,8,97-Math.abs(i)*10,'#de8756',3)
        for(let j=0;j<3;j++)p.path(`M${x+i*18} ${392+j*24} l12 11 -12 11 -12 -11Z`,'',ivory,2)
      }
      p.path(`M${x-70} 486 h140 l-39 29 h-117Z`,'#8331439f')
      p.box(x-75,477,150,11,ivory,2,shadow,2)
      p.at(x,549,()=>flower(p),0,1.4)
      for(const a of [0,1,2])p.box(x-77+a*27,300,12,12,ivory,4)
      for(const a of [-1,1]){
        p.box(x+a*81-5,286,11,332,a<0?'#80333d':'#ffbf73')
        for(let i=0;i<15;i++)p.oval(x+a*66,310+i*19,3,3,ivory)
      }
    }
    for(const x of [-321,-148,148,321]){
      p.box(x-6,275,12,342,p.grad(x-6,324,x+6,325,shadow,'#eb724e',ivory))
      p.box(x-12,400,24,9,ivory)
      p.box(x-15,585,30,37,tile)
    }
    for(let i=-15;i<16;i++){
      p.path(`M${i*20-9} 271 v-21 l9 -11 9 11 v21Z`,'#e7955d',ivory,2)
      p.oval(i*20,255,3,5,shadow)
    }
    for(const [y,c] of [[268,ivory],[278,tile],[286,ivory]] as const)p.box(-327,y,654,8,c)
    for(const [w,c] of [[30,shadow],[26,ivory],[18,'#b34940'],[8,'#f5c572']] as const)p.line(arch,c,w)
    for(const x of [-111,111])p.at(x,330,()=>flower(p),0,.73)
    p.c.globalCompositeOperation='destination-out'
    p.path(arch,'#000')
    p.c.globalCompositeOperation='source-over'
    p.path('M-314 292 H-191 L-243 618 H-327Z','#6e293d38')
    p.c.globalCompositeOperation='source-atop'
    p.path('M-320 230 L-62 620 H-330Z M-130 201 H91 L43 330 H-225Z','#46183441')
    p.box(-327,0,654,621,p.grad(-40,22,125,608,'#e9bb6227','#ffc86c0c','#ffd28746'))
    p.glow(205,255,255,'#ffcf7161')
  })
}

function clock(p:Paper) {
  p.at(114,67,()=>{
    p.shadow(()=>p.box(-96,-14,192,76,tile,3,shadow,4),6)
    for(let i=0;i<13;i++)p.box(i*14-86,2,6,47,'#57aa88',3,ivory,1.7)
    p.box(-111,54,222,16,'#245255',2,shadow,3)
    p.line('M-109 54 H109 M-111 70 H111',ivory,3)
    p.oval(0,0,59,59,'#7c413f',shadow,4)
    p.oval(0,-3,56,56,tile,ivory,4)
    p.oval(0,-3,43,43,'#ffc96f',shadow,5)
    p.oval(0,-4,40,40,'#fff1b7')
    for(let i=0;i<12;i++)p.at(0,-3,()=>p.box(-2,-38,4,8,shadow),i*Math.PI/6)
    p.line('M-18 -22 L0 -3 L28 -18',shadow,6)
    p.oval(0,-3,6,6,shadow)
    p.glow(17,-23,52,'#fffebb73')
  })
}

export function court(s:SetBuilder) {
  s.face(card('horizon',4100,1250,.255,horizon,7),-1450,-700,1450,4100,1265)
  s.quad(card('stone',2460,1470,.395,p=>p.at(630,1450,()=>paving(p))),
    [-630,550,1450],[1830,550,1450],[1830,550,-20],[-630,550,-20])
  s.face(card('alley',720,432,.48,alley,3.7),250,118,1220,720,432)
  const front=card('gate',654,620,.75,gateway,1.64)
  // A second, darker cut-through card gives the central arch a visible reveal.
  s.face(card('reveal',654,620,.55,p=>{
    p.c.drawImage(front,0,0,654,620)
    p.c.globalCompositeOperation='source-atop'
    p.box(0,0,654,620,p.grad(175,335,465,367,'#914341','#41243a','#723443'))
  }),283,-70,963,654,620)
  s.face(front,283,-70,863,654,620)
  s.face(card('clock',228,143,.83,clock,1.23),496,78,822,228,143)
}
