import type { Model } from './model'
import { blue, brass, chips, dark, dice, iron, ivory, pi, teak, tide, turn, wire, type Point } from './galiCraft'

const tin='#b6b4a1:tin',rubber='#292722'

// A peep of a black-and-yellow auto down the lane beyond the clock.
export function auto(m:Model) {
  m.group(610,550,1518,-.32,()=>{
    const yellow='#fbb530',body='#203832:tin'
    for(const [x,z] of [[0,-108],[-62,78],[62,78]]) {
      m.rod([x-11,-25,z],[x+11,-25,z],25,rubber,12)
      m.rod([x-12,-25,z],[x+12,-25,z],13,tin,8)
    }
    m.box(0,-51,13,137,19,204,body)
    m.box(0,-77,68,135,44,91,body)
    m.box(0,-95,107,136,116,17,rubber)
    m.box(0,-81,-78,117,55,75,body)
    m.box(0,-77,-113,96,43,16,body)
    m.box(0,-99,-120,99,5,6,yellow)
    m.box(0,-127,-88,103,47,9,'#355352:glass',0,0,.28)
    const hood=[[-72,-136],[-69,-151],[-54,-163],[-29,-169],[29,-169],[54,-163],[69,-151],[72,-136]]
    for(let i=1;i<hood.length;i++) {
      const [x,y]=hood[i-1],[u,v]=hood[i]
      m.quad([x,y,-103],[u,v,-103],[u,v,115],[x,y,115],yellow)
      for(const z of [-103,115])m.quad([x,y,z],[u,v,z],[u,-136,z],[x,-136,z],yellow)
    }
    m.box(0,-175,-84,32,14,18,iron)
    m.box(0,-59,-134,37,10,36,body)
    m.rod([0,-76,-132],[0,-76,-116],13,brass)
    m.rod([0,-76,-133],[0,-76,-132],9,ivory)
    for(const k of [-1,1]) {
      m.rod([k*54,-105,-98],[k*54,-150,-81],5,yellow,5)
      m.rod([k*66,-93,36],[k*66,-150,36],4,body,5)
      m.rod([k*52,-106,-98],[k*73,-123,-99],2,rubber,4)
      m.box(k*73,-123,-99,10,14,5,iron)
      m.box(k*46,-83,-122,12,8,5,'#c56d22')
    }
  },0,0,.76)
}

// Rolled rims and crossed steel spokes. A real hub keeps the parallax legible.
function wheel(m:Model,x:number,y:number,z:number,r:number,cart=false) {
  const steps=24,tire=cart?6:4
  const p=(i:number,radius:number,d=0):Point=>
    [x+radius*Math.cos(i*pi*2/steps),y+radius*Math.sin(i*pi*2/steps),z+d]
  for(let i=0;i<steps;i++) {
    for(const k of [-1,1]) {
      m.quad(p(i,r,k*2),p(i+1,r,k*2),p(i+1,r-tire,k*3),p(i,r-tire,k*3),rubber)
      m.quad(p(i,r-tire,k*3),p(i+1,r-tire,k*3),p(i+1,r-tire-2,k*2),p(i,r-tire-2,k*2),cart?teak:tin)
    }
    m.quad(p(i,r,-2),p(i+1,r,-2),p(i+1,r,2),p(i,r,2),rubber)
    if(i%2===0) {
      if(cart)m.rod(p(i,r-tire),[x,y,z],1.85,'#79553b:wood',4)
      else {
        m.rod(p(i,r-tire),p(i+6,4,-3),.58,tin,3)
        m.rod(p(i+1,r-tire),p(i-6,4,3),.53,iron,3)
      }
    }
    if(!cart&&i>=12&&i<23)m.quad(p(i,r+3,-6),p(i+1,r+3,-6),p(i+1,r+3,6),p(i,r+3,6),iron)
  }
  m.rod([x,y,z-9],[x,y,z+9],cart?8:5,iron)
  m.rod([x,y,z-11],[x,y,z-9],3,brass,6)
}

export function roadster(m:Model) {
  m.group(910,550,232,-.44,()=>{
    for(const x of [-71,71])wheel(m,x,-47,0,47)
    const paint='#24483d:tin',saddle:Point=[22,-109,0],cog:Point=[11,-43,0],head:Point=[-48,-108,0]
    m.rod(saddle,head,3.4,paint,6)
    m.rod(saddle,cog,3.8,paint,6)
    m.rod(head,cog,3.65,paint,6)
    for(const k of [-1,1]) {
      m.rod([-71,-47,k*7],[-54,-89,k*6],2.25,paint,6)
      m.rod([71,-47,k*7],cog,1.95,paint,6)
      m.rod([71,-47,k*7],saddle,1.8,paint,6)
      m.rod([71,-47,k*8],[94,-103,k*9],1.1,tin,4)
    }
    m.rod([-54,-89,0],[-43,-125,0],4,paint,6)
    m.rod([-43,-125,0],[-47,-134,0],2.5,tin,6)
    m.rod([-47,-134,-17],[-47,-134,17],2.2,tin,6)
    for(const k of [-1,1]) {
      m.rod([-47,-134,k*17],[-39,-134,k*29],2.2,tin,6)
      m.rod([-39,-134,k*29],[-24,-131,k*30],3.1,'#773a1c',6)
    }
    wire(m,[-37,-131,-26],[-48,-85,0],21,.88,rubber,5)
    m.rod(saddle,[26,-125,0],2.9,tin,6)
    m.ball(24,-124,0,17,4,9,'#6c3a21')
    m.box(65,-104,0,63,3,24,iron)
    m.rod([11,-43,-9],[11,-43,-7],12,tin,12)
    m.rod([11,-43,-10],[11,-43,-14],8,paint,8)
    m.rod([11,-43,-13],[1,-31,-13],2,tin,5)
    m.box(0,-30,-19,10,3,13,rubber)
    for(const k of [-1,1])m.rod([11,-43+k*12,-9],[71,-47+k*4,-9],1,rubber,4)
    // Milk run. The paired churns are lashed to the carrier.
    for(const z of [-20,20]) {
      turn(m,68,z,[[-61,12],[-63,14],[-100,14],[-106,9],[-113,9],[-115,11],[-117,11],[-117,0]],
        [iron,tin,tin,tin,iron,tin,tin],9)
      m.rod([68,-104,z-10],[68,-122,z-10],1.25,iron,4)
      m.rod([68,-104,z+10],[68,-122,z+10],1.25,iron,4)
      m.rod([68,-122,z-10],[68,-122,z+10],1.25,iron,4)
    }
    m.rod([37,-105,0],[71,-121,-10],1.9,'#b65b28:cloth',4)
    m.rod([71,-121,-10],[91,-105,0],1.9,'#b65b28:cloth',4)
    m.rod([27,-46,-6],[42,0,-19],1.75,iron,5)
  },0,-.068)
}

function umbrella(m:Model) {
  const count=10,rand=dice(517)
  const p=(i:number,r:number,h:number):Point=>[Math.sin(i*2*pi/count)*r,h,-Math.cos(i*2*pi/count)*r]
  const rust='#b74927:cloth',mango='#e2a43e:cloth',cream='#e7c682:cloth'
  const panels=[rust,mango,cream,rust,rust,cream,mango,rust,cream,mango]
  m.rod([0,0,0],[0,201,0],3.75,teak)
  m.rod([0,-9,0],[0,6,0],5,brass,6)
  for(let i=0;i<count;i++) {
    const a=p(i,71,16),b=p(i+1,71,16)
    const c=p(i,126,53),d=p(i+1,126,53),e=p(i+.5,121,58)
    const f=p(i,126,65),g=p(i+1,126,65),h=p(i+.5,121,74+rand()*4)
    const fabric=panels[i]
    m.tri([0,0,0],a,b,fabric)
    m.tri(a,c,e,fabric)
    m.tri(a,e,b,fabric)
    m.tri(b,e,d,fabric)
    m.quad(c,e,h,f,fabric)
    m.quad(e,d,g,h,fabric)
    m.rod([0,63,0],a,1.45,teak,4)
    m.rod(a,c,1.25,teak,4)
    m.rod(c,f,1.15,ivory,4)
  }
}

export function mangoCart(m:Model) {
  m.group(300,550,313,.17,()=>{
    for(const z of [-47,47]) {
      wheel(m,2,-54,z,54,true)
      m.box(-16,-99,z,268,10,11,teak)
      m.box(-135,-98,z,38,8,8,dark)
    }
    m.rod([2,-54,-54],[2,-54,54],4,iron)
    m.box(2,-78,0,11,54,85,dark)
    m.box(0,-109,0,223,10,121,blue)
    for(const k of [-1,1]) {
      m.box(k*109,-120,0,8,21,122,blue)
      m.box(0,-120,k*61,222,22,7,tide)
      m.box(0,-131,k*61,229,4,9,'#d3a443:wood')
      m.box(k*86,-55,0,8,112,8,teak,0,-.08)
    }
    m.box(1,-118,-65,222,3,2,'#e7c478')
    chips(m,0,-120,-65.5,192,17,'#b4844c',16)
    const rand=dice(391)
    for(let j=0;j<3;j++) {
      const x=(j-1)*65,shade=[['#d56a24','#ed8e2b','#c95724'],
        ['#a6aa40','#798d36','#b5ba54'],['#ecc43f','#eaa934','#d79423']][j]
      m.box(x,-130,0,64,22,93,teak)
      m.box(x,-140,-46,61,11,4,'#c29456:wood')
      for(let k=0;k<3;k++)for(let i=0;i<4-k;i++) {
        for(let t=0;t<3-k;t++)m.ball(x+16*(i-1.5+k*.5)+rand()*3,
          -148-13*k+rand()*3,-34+17*(t+k*.5),9,10,10,shade[Math.floor(rand()*3)],5)
      }
    }
    m.group(-10,-307,27,0,()=>umbrella(m),-.091,.03)
  })
}

export function teaBar(m:Model) {
  m.box(0,0,0,284,123,85,blue)
  for(let i=-5;i<=5;i++)m.box(24*i,-3,-45,22,104,6,i===4?tide:blue)
  for(const y of [46,-51])m.box(0,y,-51,284,10,7,tide)
  m.box(0,-65,0,293,13,115,teak)
  m.box(0,-71,0,296,4,117,'#ad8354:wood')
  chips(m,1,-44,-49,211,99,'#a77340',23)
  const copper='#b1703e:brass'
  m.group(68,-74,-5,.25,()=>{
    turn(m,0,0,[[0,22],[-4,26],[-24,27],[-35,17],[-37,18],[-41,15],[-43,0]],
      [iron,copper,copper,brass,copper,brass],14)
    m.ball(0,-46,0,5,4,5,dark,6)
    m.rod([-18,-12,0],[-38,-22,0],9,copper,8,6)
    m.rod([-38,-22,0],[-46,-36,0],6,copper,8,4)
    m.rod([-46,-36,0],[-47,-38,0],5,brass,8)
    for(const x of [-1,1])m.rod([x*23,-29,0],[x*16,-61,0],2.6,iron,6)
    m.rod([-16,-61,0],[16,-61,0],4.2,dark)
  })
  for(let i=0;i<4;i++) {
    const x=-7-19*i
    turn(m,x,-23,[[-73,5],[-91,8],[-91,0]],['#bb6638','#663421'],7)
  }
  for(let i=0;i<3;i++) {
    const x=-39-34*i
    turn(m,x,19,[[-73,12],[-110-i*7,12],[-112-i*7,10],[-117-i*7,11],[-118-i*7,0]],
      ['#a37139:glass',brass,brass,tin],8)
    m.box(x,-96,7,16,11,1,ivory)
  }
}
