import type { Paper } from '../art/paper'
import { neighbour } from '../art/puppets'
import { card, noise } from './bazaarCourt'
import type { SetBuilder } from './set'

const ink='#321d2e', cream='#ffe9ac', ochre='#d48836', plum='#7a2739'

function kettle(p:Paper,x:number,y:number,scale:number) {
  p.at(x,y,()=>{
    const copper=p.grad(-36,0,32,0,'#582b2f','#cc6437','#ffd064','#9e4631','#ffe4a1')
    p.line('M-24 -41 Q-47 -100 -59 -38 Q-59 -13 -24 -11',ink,9)
    p.line('M-24 -41 Q-47 -100 -59 -38 Q-59 -13 -24 -11',ochre,3)
    p.path('M14 -33 Q39 -39 48 -64 L64 -63 L37 -17 L18 -10Z',copper,ink,3)
    p.path('M-26 0 Q-38 -4 -29 -29 L-21 -53 H23 L31 -26 Q39 -4 26 0Z',copper,ink,3)
    p.box(-24,-58,48,9,copper,2,ink,2)
    p.oval(0,-61,8,6,ochre,ink,2)
    p.line('M-26 -7 H28 M-29 -26 H30 M-25 -31 H28 M38 -32 L54 -60',cream,2.4)
    p.line('M-25 -20 H26 M-20 -48 L-25 -34',ink,3)
  },0,scale)
}

export function kite(p:Paper,x:number,y:number,angle:number,scale:number,red:boolean) {
  p.at(x,y,()=>{
    const a=red?'#ac2231':'#006375',b=red?'#fc5431':'#20ab99'
    p.path('M0 -46 L39 -4 L0 45 L-39 -4Z',b,ink,1.6)
    p.path('M0 -46 L-39 -4 L0 45Z',a)
    p.path('M-38 -4 Q0 -34 38 -4 L0 17Z',red?'#ffbd23':'#ff7740')
    p.path('M0 37 L19 54 H-19Z',a,ink,1.4)
    p.line('M0 -45 V44 M-39 -4 Q0 -34 39 -4',cream,1.6)
    p.oval(0,-2,6,6,cream)
    p.line('M0 54 Q-17 70 2 89 Q11 102 -5 113',cream,1.4)
    p.path('M-17 65 L4 70 L3 60 L-16 74Z M-4 91 L14 84 L14 94 L-5 82Z',b)
  },angle,scale)
}

export function display(p:Paper,tea:boolean) {
  if(tea) {
    p.at(200,337,()=>p.shadow(()=>neighbour(p,'Gali'),5),0,.71)
    p.oval(169,443,51,5,'#140c20a8')
    kettle(p,161,443,.79)
    for(let i=0;i<4;i++){
      const x=244+20*i
      p.path(`M${x} 442 l-3 -21 h18 l-4 21Z`,'#a74d24',cream,1.5)
      p.oval(x+6,421,9,2,ink,cream,1.2)
      p.box(x,424,2,13,'#fffcd9ac')
    }
    p.path('M201 390 C172 371 226 341 196 320 C241 344 183 371 201 390Z M213 391 Q199 378 227 357 Q211 376 213 391Z','#fffed899')
    // Painted by hand so the shape and metrics are independent of system fonts.
    p.at(213,472,()=>{
      p.line('M0 0 H79 M27 0 V30 M26 9 H7 Q14 29 27 21 M37 0 V30 M45 4 Q55 20 45 19 Q52 33 68 22 M68 0 V30','#ffca64',4)
      p.line('M-114 9 H-20 M-98 21 H-34 M88 10 H99',ochre,2.7)
      p.path('M-71 8 l7 7 -7 7 -7 -7Z',cream)
    })
  } else {
    p.shadow(()=>{
      kite(p,184,340,.24,1.2,true)
      kite(p,89,363,-.17,1.25,false)
      kite(p,280,374,-.19,.99,false)
    },7)
    for(let i=0;i<7;i++){
      const x=50+39*i,y=442
      p.box(x,y-24,26,23,i%2?'#d67135':'#4e8a70',1,ink,2)
      p.box(x-3,y-27,32,5,ochre,1,ink,1.5)
      p.box(x+10,y-36,5,10,cream)
      for(let j=0;j<4;j++)p.line(`M${x+2} ${y-5-4*j} l22 -3`,'#fff8e29f',1.5)
    }
    for(let i=0;i<10;i++)p.path(`M${59+i*27} 472 l12 15 -12 14 -12 -14Z`,i%2?ochre:cream)
  }
}

// Canvas strips wrap beneath the lip. Use the same stitching and spacing on
// both planes so the stripe turns down over the wooden rod without a seam.
function canvas(p:Paper,tea:boolean,hem:boolean) {
  for(let i=0;i<11;i++) {
    const x=i*36
    const colours=i%2?['#d68651','#fff2b2','#ffe099','#b76536']:
      tea?['#8e2539','#fc5d2c','#d73225','#87232c']:['#174049','#399386','#195363','#172840']
    const cloth=p.grad(x,0,x+36,0,...colours)
    if(hem){
      p.path(`M${x} 0 h36 v14 q-18 34 -36 0Z`,cloth,ink,1.8)
      p.line(`M${x+1} 12 q17 28 34 0`,cream,1.8)
    } else {
      p.box(x,0,36,102,cloth)
      p.line(`M${x+1} 0 V102`,ink,1.7)
      for(let j=0;j<10;j++)p.box(x+3,4+j*9,1.3,4,cream)
    }
  }
  if(hem)p.box(0,0,396,6,p.grad(0,0,0,6,cream,ochre,plum))
  else {
    p.box(0,0,396,102,p.grad(0,0,0,103,'#31142888','#54352100','#ffc84223'))
    p.path('M0 0 H311 L123 102 H0Z','#40172d32')
    p.box(0,98,396,4,cream)
  }
}

function teaSign(p:Paper) {
  p.line('M4 77 Q16 10 81 12 Q122 28 77 41 Q57 42 71 29 M4 10 H128 M5 0 V89',ink,6)
  p.line('M6 8 H129 M9 51 Q20 16 43 15',ochre,2)
  p.line('M38 10 V55 M105 10 V55',ink,3)
  p.shadow(()=>{
    p.oval(72,94,57,50,plum,ink,4)
    p.oval(74,90,56,48,'#104450',cream,3)
    p.oval(74,90,50,42,'#122c3d',ochre,2)
    kettle(p,76,114,.69)
    p.line('M109 63 Q101 57 111 53',cream,2.8)
    p.oval(76,134,5,5,ochre,ink,1.8)
  },4)
}

export function canopy(s:SetBuilder,tea:boolean,x:number,y:number,z:number) {
  const a=x-18,b=x+378,front=z-97
  s.quad(card('cloth'+tea,396,102,.84,p=>canvas(p,tea,false)),
    [a,y,z],[b,y,z],[b,y+87,front],[a,y+87,front])
  s.face(card('hem'+tea,396,36,.97,p=>canvas(p,tea,true)),a,y+86,front,396,36)
  if(tea) {
    s.quad(card('tea-sign',146,150,1,teaSign),
      [b-21,y+2,z],[b+112,y+2,z+45],[b+112,y+152,z+45],[b-21,y+152,z])
  } else {
    s.face(card('kite-line',151,252,.9,p=>{
      p.line('M151 0 Q11 58 23 89 M86 18 V112',ink,3)
      kite(p,41,83,-.26,.83,true)
      kite(p,96,143,.27,.91,false)
    }),a-128,y-29,z-8,151,252)
  }
}

export function vine(p:Paper) {
  const r=noise(4323)
  for(let i=0;i<13;i++){
    const x=15+i*19,y=49+Math.cos(i*.55)*28+r()*28+(i===1?58:0)
    p.line(`M143 5 Q${x} 18 ${x} ${y}`,'#4a3821',4)
    for(let j=0;j<26;j++)p.at(x-16+r()*33,y*r()+17,()=>{
      p.path('M0 0 Q-15 -16 2 -31 Q15 -16 0 0Z',j%2?'#19483c':'#497639',ink,.8)
      p.path('M0 0 L2 -31 Q15 -16 0 0Z',j%2?'#428457':'#97b445')
    },r()*5-3,.42+.64*r())
    for(let j=0;j<14;j++)p.at(x-17+r()*41,y-35+r()*43,()=>{
      p.path('M0 0 L-9 -6 Q-10 -18 5 -13 Q12 -11 0 0Z',j%3?'#c52552':'#ff547b','#6f2440',1)
      p.path('M0 0 L2 -11 L8 -8Z','#ff827d')
      p.oval(0,-1,1.6,1.6,cream)
    },r()*6,.48+r()*.81)
  }
}
