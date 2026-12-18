import type { Paper } from '../art/paper'
import { pigeon } from '../art/outdoors'
import type { SetBuilder } from './set'
import { card, noise } from './bazaarCourt'

const ink='#312036', sun='#ffdd91', copper='#c2753b', green='#16605d'

function wheel(p:Paper,x:number,y:number,r:number) {
  p.at(x,y,()=>{
    p.oval(0,0,r,r,'',ink,6)
    p.oval(0,0,r-3,r-3,'',sun,1.7)
    for(let i=0;i<10;i++)p.at(0,0,()=>{
      p.line(`M${-r+3} 0 L${r-3} 0`,'#4f3840',1.4)
    },i*Math.PI/10)
    p.oval(0,0,6,6,copper,ink,2)
    p.oval(1,-1,2,2,sun)
  })
}

function parasol(p:Paper) {
  p.at(133,91,()=>{
    p.line('M0 -83 V114',ink,8)
    p.line('M2 -83 V114',sun,2)
    p.oval(0,-80,6,7,copper,ink,2)
    p.oval(0,1,113,19,'#86323b',ink,2)
    for(let i=0;i<7;i++){
      const a=32*i-112,b=a+32,h=2-Math.pow(i-3,2)
      p.line(`M0 41 L${b} 4`,ink,2.4)
      p.path(`M0 -74 Q${a*.85} -67 ${a} ${h} q16 29 32 0 Q${b*.75} -67 0 -74Z`,
        i%2?p.grad(a,-47,b,-4,'#e69743','#fff0a3','#ed9c3f'):p.grad(a,-47,b,-4,'#973345','#df3236','#a21f36'),ink,1.7)
      p.line(`M0 -74 Q${a*.85} -67 ${a} ${h} q16 26 32 0`,sun,2)
      p.line(`M${a} ${h} v20`,ink,2)
      p.oval(a,h+20,3,5,sun)
      p.path(`M${a} ${h+19} l-5 12 h10Z`,'#e65425',ink,1.4)
    }
    p.path('M0 -74 Q84 -65 114 -11 Q62 -48 0 -74Z','#fffeb76b')
    p.path('M-112 -7 Q-85 -52 0 -74 L-43 10Z','#2b132c3d')
  },-.057)
}

function mangoCart(p:Paper) {
  // The scale pan hangs from the umbrella stand.
  p.line('M133 11 H196 V50 M174 82 L196 50 L219 82',ink,2.6)
  p.path('M171 81 H220 Q197 102 171 81Z',copper,ink,2.4)
  p.line('M173 81 H219',sun,2)
  p.line('M74 140 L38 202 M130 116 L177 201',ink,8)
  p.box(14,111,221,35,green,3,ink,4)
  p.box(11,141,227,7,copper,2,ink,2)
  p.box(0,104,254,10,sun,2,ink,3)
  p.box(19,90,213,13,'#934031',2,ink,2)
  const r=noise(475)
  for(let j=0;j<3;j++){
    const colour=[['#a83920','#ffa322'],['#8d2131','#ed4733'],['#365323','#a1bd33']][j]
    for(let row=0;row<4;row++)for(let i=0;i<5-row;i++){
      p.at(34+69*j+14*i+row*7,94-row*11+r()*4,()=>{
        p.oval(0,0,8,10,p.light(3,-5,13,'#fff5a2',colour[1],colour[0]),ink,1)
        p.path('M0 -8 Q4 -17 13 -13 Q11 -5 0 -8Z','#709d32','#384831',1)
      },r()*.8-.4)
    }
    p.box(21+70*j,97,68,9,'#d78737',1,ink,1.7)
  }
  for(let i=0;i<13;i++)p.path(`M${28+i*16} 119 l8 8 -8 8 -8 -8Z`,sun)
  wheel(p,122,167,40)
  p.box(56,108,28,27,'#eed78e',1,ink,2)
  p.line('M61 114 H77 M61 119 H74 M65 114 Q76 121 63 123 L72 131',ink,2)
}

function cycle(p:Paper) {
  wheel(p,48,121,41)
  wheel(p,184,121,41)
  p.line('M35 70 H83 L49 121 H107 L45 70 M151 29 L184 121 M150 34 Q115 16 133 9 H152',ink,6)
  p.line('M22 69 H88',sun,2)
  const frame='M48 121 L86 63 L107 121 L160 57 L86 63 M107 121 L80 45 M151 34 L174 98'
  p.line(frame,ink,10)
  p.line(frame,'#d74034',6)
  p.line(frame,sun,1.5)
  p.oval(80,44,19,6,ink)
  p.line('M71 41 H90',copper,3)
  p.oval(108,121,15,15,copper,ink,3)
  p.oval(108,121,10,10,ink)
  p.line('M48 112 L108 106 M48 131 L108 136',ink,3)
  p.line('M100 101 L115 143 M90 101 H108 M110 143 H126',ink,5)
  p.line('M100 101 L115 143 M90 101 H108 M110 143 H126',sun,2)
  p.box(21,33,57,35,p.grad(21,33,73,33,'#563b32',copper,sun),5,ink,3)
  p.line('M31 35 L34 65 M53 35 L56 65 M20 46 H78 M20 53 H78',ink,2)
  for(let i=0;i<7;i++)p.at(26+i*7,29,()=>{
    p.path('M0 0 Q-21 -8 -17 -26 Q-7 -23 0 0Z',i%2?'#36713f':'#83a12a',ink,1)
    p.oval(0,-i%3*3,8,8,p.light(2,-7,10,'#fff687','#ffb624','#ce4d1b'),ink,1)
  },i*.4-1.2)
  p.line('M21 36 H76',copper,6)
  p.oval(175,53,11,10,ink)
  p.oval(179,51,7,9,sun)
  p.glow(186,49,22,'#ffcc6685')
}

function lampPost(p:Paper) {
  p.box(83,57,14,323,p.grad(83,0,97,0,'#14162d',green,'#81ad7b',ink))
  p.box(75,325,30,63,p.grad(75,0,105,0,ink,green,'#85c299',ink),6,ink,3)
  for(const y of [73,172,287,322,334,363,381])p.box(y<305?79:72,y,y<305?22:36,8,copper,2,ink,2)
  p.line('M90 74 Q93 4 42 19 Q17 32 29 60 M90 103 Q44 95 53 63 Q78 49 70 75',ink,7)
  p.line('M93 71 Q93 7 42 20',sun,2)
  p.path('M8 54 H51 L44 102 H16Z',p.grad(14,62,38,95,'#ff8c1b','#fffbb6','#ff9c28'),ink,5)
  p.path('M3 54 L28 35 L55 54Z',green,ink,4)
  p.line('M28 56 V101 M15 101 H45',ink,3)
  p.glow(30,79,56,'#ffb3299e')
  p.glow(32,74,31,'#fffecaad')
  pigeon(p,62,20,-.59)
}

function garland(p:Paper) {
  const r=noise(165)
  p.line('M0 12 Q436 160 890 1 M0 7 Q312 182 890 2',ink,2.5)
  for(let i=1;i<25;i++){
    const t=i/25,x=872*t*(1-t)+890*t*t,y=12*(1-t)**2+320*t*(1-t)+t*t
    p.at(x,y,()=>{
      if(i%2===0){
        const fill=['#f19a28','#076f73','#db3b2e','#d47c46'][i/2%4]
        p.path('M-15 -1 H15 L2 34Z',fill,ink,1.5)
        p.path('M-14 0 L2 32 L-6 0Z','#fff5b05e')
      }else {
        p.box(-4,0,8,11,ink)
        p.oval(0,15,5,7,'#fff0a6',ink,1.4)
        p.glow(0,15,25,'#ffca47ab')
      }
    },.29-.65*t+r()*.18)
  }
}

function props() {
  return [
    [card('parasol',266,213,.84,parasol),180,246,465,266,213],
    [card('produce',258,216,.86,mangoCart),180,340,435,258,216],
    [card('lamp',168,398,.78,p=>p.at(34,0,()=>lampPost(p))),799,165,394,168,398],
    [card('cycle',235,172,.91,p=>{
      cycle(p)
      p.c.globalCompositeOperation='source-atop'
      p.box(0,0,235,172,'#36253b4b')
    },.72),792,383,311,235,172]
  ] as const
}

// Cast each cut-out onto the same floor, including the negative space between
// the bicycle spokes. The sun enters from high on the right, behind the lamp.
export function streetShadows(s:SetBuilder) {
  for(const [i,[canvas,x,y,z,w,h]] of props().entries()){
    const shade=card('cast'+i,w,h,.61,p=>{
      p.c.filter='blur(1.2px)'
      p.c.drawImage(canvas,0,0,w,h)
      p.c.globalCompositeOperation='source-in'
      p.box(0,0,w,h,p.grad(0,0,0,h,'#3820398c','#241328b0'))
    })
    const a=550-y,b=a-h
    s.quad(shade,[x-.74*a,550,z-.63*a],[x+w-.74*a,550,z-.63*a],
      [x+w-.74*b,550,z-.63*b],[x-.74*b,550,z-.63*b])
  }
}

export function streetLife(s:SetBuilder) {
  for(const [canvas,x,y,z,w,h] of props())s.face(canvas,x,y,z,w,h)
  s.quad(card('garland',890,153,.8,garland),
    [154,62,214],[1044,30,385],[1044,183,385],[154,215,214])
}

export function sunlight(s:SetBuilder) {
  // A translucent card picks up the warm shafts and suspended paper dust.
  // It sits inside the colonnade, behind the nearest signs and shop fronts.
  const light=card('light',1512,656,.37,p=>{
    const r=noise(527)
    p.box(0,0,1512,656,p.grad(0,0,1512,0,'#220e34b3','#38173529','#ffcb5300','#11324e2d','#15122db2'))
    p.box(0,0,1512,656,p.grad(0,315,0,656,'#32204300','#411f3e04','#2d15365f'))
    p.box(0,0,1512,656,p.grad(564,226,768,497,'#ffef9600','#fff39829','#fff6ae09','#ffdc7900'))
    p.path('M1065 0 H1114 L402 649 H210Z M1157 0 H1171 L674 621 H614Z',
      p.grad(0,0,0,591,'#ffffc221','#ffe88512','#fff9c908'))
    p.glow(928,198,364,'#ffe89d44')
    for(let i=0;i<138;i++){
      const x=r()*1024+246,y=r()*557+68
      p.glow(x,y,r()*4+1,'#fff6bd96')
    }
    p.c.globalCompositeOperation='destination-in'
    p.box(0,0,1512,656,p.grad(0,545,0,654,'#fff','#ffffff00'))
  })
  s.face(light,-156,-96,193,1512,656)
}
