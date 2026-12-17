import type { Paper } from '../art/paper'
import { pigeon, plant } from '../art/outdoors'
import { card, noise } from './bazaarCourt'
import { display } from './bazaarTrades'

const plum='#392338', cream='#ffd990', jade='#105459', brass='#d18744'

// Each frontage has its own mix of limewash, timber and glazed tiles.
const paints=[
  ['#ac4c44','#f6b951','#ffe294','#207c71'],
  ['#275170','#2d918c','#92cfae','#87324a'],
  ['#8c423c','#dd713b','#ffc56a','#164852'],
  ['#284365','#176466','#55aeb0','#ad4936']
]

function cornice(p:Paper,y:number,w:number,accent:string) {
  p.path(`M0 ${y} h${w} l-30 36 H0Z`,'#55273a5e')
  p.box(0,y-8,w,18,p.grad(0,y-8,0,y+10,cream,brass,plum))
  p.box(0,y-21,w,15,accent)
  p.box(0,y-23,w,3,cream)
  for(let x=9;x<w;x+=17)p.path(`M${x} ${y-19} l6 5 -6 5 -6 -5Z`,cream)
  p.line(`M0 ${y-7} h${w}`,'#fff9c3',2)
}

function windowBay(p:Paper,x:number,y:number,trim:string,open:boolean) {
  p.at(x,y,()=>{
    p.path('M-54 -10 L-75 15 V125 H36 L55 97Z','#47284061')
    p.box(-49,-10,98,114,trim,2,plum,4)
    p.box(-40,-1,80,98,p.grad(-40,0,4,100,'#261d36','#523345','#9c5851'))
    p.line('M-48 102 V-10 H48 V101 M-40 96 H40 V-1',cream,3)
    p.line('M0 -1 V100 M-40 18 H40 M-37 56 H39',plum,5)
    p.path('M-39 1 H-12 L-38 92Z M24 0 H39 L5 91Z','#fff3be22')
    for(const sign of [-1,1])p.at(sign*(open?42:0),18,()=>{
      p.box(0,0,open?23:39,80,trim,2,plum,2)
      for(let j=0;j<9;j++){
        p.box(3,j*8+5,open?17:33,5,'#1019384f')
        p.box(3,j*8+5,open?17:33,2,'#ffe39680')
      }
      p.line('M0 77 V0 H17',cream,1.6)
    },open?sign*.045:0,sign,1)
    p.box(-59,100,118,12,p.grad(-1,100,1,112,cream,brass,plum),2)
    p.path('M-61 -10 Q-60 -24 -38 -26 L0 -42 L38 -26 Q60 -24 61 -10Z',trim,plum,2.6)
    p.line('M-57 -13 H57 M-42 -24 L0 -39 L42 -24',cream,2)
    p.path('M-12 -25 L0 -34 L12 -25 L0 -17Z',cream)
  })
}

export function balcony(p:Paper,w:number,cloth:string) {
  p.box(0,66,w,11,plum)
  p.box(0,63,w,5,cream)
  for(let x=4;x<w;x+=24) {
    p.box(x,9,5,54,plum)
    p.box(x+3,9,2,54,brass)
    p.path(`M${x+2} 21 l12 14 -12 14 -12 -14Z`,jade,plum,2)
    p.oval(x+3,35,3,4,cream)
  }
  p.box(0,6,w,8,p.grad(0,6,0,14,cream,brass,plum))
  p.shadow(()=>{
    p.path('M26 8 Q59 5 103 8 L111 81 Q74 87 22 81Z',p.grad(23,8,107,5,cloth,'#892843',cloth,'#c64634',cloth),plum,1.6)
    p.line('M28 68 Q71 74 108 68 M27 75 Q70 80 109 75 M30 12 H101',cream,2.4)
    for(let i=0;i<5;i++)p.path(`M${37+i*14} 53 l5 5 -6 5 -5 -5Z`,cream)
  },5)
  pigeon(p,w-28,8,-.9)
}

function arcade(p:Paper,trim:string,i:number) {
  p.path('M0 296 H360 V530 H0Z',p.grad(0,294,0,529,plum,'#a45a46','#e29152'))
  for(let i=0;i<3;i++)p.at(120*i,0,()=>{
    p.path('M8 508 V370 Q10 344 30 344 Q28 327 60 316 Q92 327 90 344 Q110 344 112 370 V508Z',p.grad(16,326,93,508,'#261d34','#392739','#75363d'),cream,5)
    p.box(17,392,88,120,trim,0,plum,3)
    for(let j=0;j<8;j++){
      p.box(18+11*j,394,5,112,'#2f172e48')
      p.box(22+11*j,394,1.8,112,'#ffde8b5c')
    }
    p.box(14,395,91,7,'#ffb96d7d')
    p.box(14,471,91,8,plum)
    p.box(18,425,86,6,plum)
    p.line('M56 393 V506',plum,4)
    p.oval(50,446,4,5,cream)
    p.oval(67,446,4,5,cream)
    p.line('M59 323 V358',plum,2.3)
    p.oval(59,364,7,10,'#ffefaa')
    p.glow(59,367,49,'#ff973ea6')
    p.box(0,350,10,165,p.grad(0,0,10,0,plum,brass,cream))
    p.box(-4,365,17,11,cream)
  })
  p.path('M0 304 H360 L285 413 H0Z','#31213970')
  for(let i=0;i<13;i++){
    const x=i*28
    p.path(`M${x} 300 h28 l-18 48 q-17 25 -29 0Z`,i%2?'#c53a37':cream,plum,1.6)
    p.line(`M${x-19} 346 q11 21 28 0`,'#fff2ae',2.1)
  }
  plant(p,i%2?52:314,522,i===0?.82:1)
}

function shutters(p:Paper,red:boolean) {
  const hue=red?'#a23c36':'#085663'
  p.box(0,291,360,234,p.grad(2,319,176,505,plum,hue,'#a05c4d'))
  for(const x of [11,184]){
    p.box(x,327,165,187,plum,0,cream,5)
    p.box(x+6,336,151,173,hue)
    for(let i=0;i<19;i++){
      const y=i*9+339
      p.box(x+7,y,149,3,'#18173253')
      p.box(x+8,y+4,147,2,'#ffebac4f')
    }
    p.box(x+6,498,150,6,brass)
    p.box(x+76,498,12,17,plum)
    p.oval(x+82,505,3,3,cream)
    p.box(x+5,311,155,12,cream,1,plum,3)
  }
  p.path('M0 292 H357 L87 512 H0Z','#1a142c76')
  p.box(0,294,360,226,p.grad(0,294,0,520,'#20122c98','#48233f00','#28112e82'))
  plant(p,red?230:65,524,1.3,false)
}

function bricks(p:Paper,i:number,side:boolean) {
  const [shade,middle,light,trim]=paints[i],r=noise(i+8453)
  const roof=side?34:24
  p.box(0,roof,360,550-roof,p.grad(20,43,315,539,shade,middle,light))
  for(let j=0;j<96;j++){
    const x=r()*365,y=43+r()*501
    p.box(x,y,4+r()*24,2+r()*7,j%3?'#fff7a61d':'#391e3a1c',2)
    if(j%5===0)p.box(x-7,y+10,18,8,'#391e3a21',2)
  }
  p.box(0,50,360,245,p.grad(0,43,0,285,'#30132f79','#39283000','#4b203733'))
  for(let x=0;x<3;x++)windowBay(p,61+119*x,118-(i===1?12:0),trim,x%2===i%2)
  if(i===1||i===3)p.path('M0 79 H339 L68 332 H0Z','#1a183740')
  for(const x of [3,341]){
    p.box(x,44,16,488,p.grad(x,0,x+16,0,shade,middle,light))
    p.box(x+3,54,2,431,cream)
  }
  if(i<2)arcade(p,trim,i)
  else if(side)shutters(p,i%2===1)
  else interior(p,i===2)
  p.box(0,520,360,30,p.grad(0,520,0,550,'#ffbe6d',shade,plum))
  p.line('M0 520 H360 M0 535 H360',cream,2.2)
  cornice(p,285,360,trim)
  cornice(p,roof+23,360,trim)
  if(side){
    p.at(28,193,()=>balcony(p,306,'#f17843'),0,1)
    p.box(0,34,360,516,i%2?'#25193384':'#ffdb782b')
  }
  p.box(0,roof,7,550-roof,'#271c2e70')
  p.box(355,roof,5,550-roof,'#ffe69d9c')
}

function interior(p:Paper,tea:boolean) {
  p.box(0,284,360,236,p.grad(43,294,189,544,'#21172c','#462433','#774238'))
  for(let i=0;i<11;i++){
    p.box(12+i*31,294,28,214,'#e9943b14')
    p.box(12+i*31,294,3,214,'#2b152947')
  }
  for(let j=0;j<3;j++){
    const y=327+43*j
    for(let i=0;i<10;i++){
      const x=i*33+20,h=22+(i*7+j*13)%13
      p.box(x,y-h,23,h,p.grad(x,y,x+24,y,'#5c2a29',i%3?'#b95729':'#2d9383','#381926'),4,plum,1.7)
      p.box(x-1,y-h,25,7,brass,1,plum,1.5)
      p.box(x+3,y-16,17,11,'#ffe49d',1)
      p.line(`M${x+5} ${y-h+5} v${h-8}`,'#ffefaa92',2.4)
    }
    p.box(14,y,332,9,p.grad(0,y,0,y+10,cream,brass,plum))
  }
  p.box(0,284,360,174,p.grad(0,291,0,450,'#261526cd','#37193638'))
  lamp(p,tea?282:64,310)
  for(const x of [8,330]){
    p.box(x,280,22,240,p.grad(x,0,x+22,0,plum,brass,cream,brass))
    p.box(x-5,339,32,8,cream)
    p.box(x-5,452,32,8,cream)
  }
  p.box(26,448,306,72,tea?jade:'#842f43',0,plum,4)
  p.box(13,444,334,12,p.grad(0,444,0,457,cream,brass,plum))
  p.box(42,465,275,45,'',0,brass,3)
  display(p,tea)
}

export function lamp(p:Paper,x:number,y:number) {
  p.at(x,y,()=>{
    p.line('M0 -36 V8',plum,3)
    p.oval(0,15,9,12,'#ffeba5')
    p.path('M-17 10 L-5 -2 H5 L17 10Z',brass,plum,2.3)
    p.glow(0,16,78,'#ffad329a')
    p.glow(0,16,28,'#ffff9ed9')
  })
}

export function wall(i:number,side:boolean) {
  return card('wall'+i+side,360,550,i<2?.55:side?.74:.93,p=>bricks(p,i,side))
}
