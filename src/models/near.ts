import type { Model } from './model'
import { brass, chips, dark, dice, iron, ivory, pi, teak, turn, wire, type Point } from './galiCraft'

// Close enough to see the little folded paper seams at the hem of the shade.
function shade(m:Model) {
  const rand=dice(119),count=7
  const at=(i:number,t:number):Point=>[2+i*35,254+i*1.1+44*t+9*Math.sin(pi*t)+4*Math.sin(i*.5)*t,92-82*t]
  const bands=['#a3321e:cloth','#c44d25:cloth','#e2a243:cloth','#ead09e:cloth',
    '#c34923:cloth','#b83921:cloth','#952e20:cloth']
  m.rod(at(0,0),at(count,0),4.2,teak)
  m.rod(at(0,1),at(count,1),4,iron)
  for(const i of [0,count]) {
    m.rod(at(i,1),at(i,0),3.6,teak,6)
    m.rod(at(i,1),[at(i,0)[0],349,89],3.25,teak,6)
  }
  for(let i=0;i<count;i++) {
    const cloth=bands[i]
    for(let j=0;j<5;j++)m.quad(at(i,j/5),at(i+1,j/5),at(i+1,(j+1)/5),at(i,(j+1)/5),cloth)
    const len=15+rand()*6
    const edge=(t:number,h:number):Point=>{
      const [x,y,z]=at(i+t,1)
      return [x,y+len+Math.sin(t*pi)*13+h,z-4-Math.sin(t*pi)*2]
    }
    for(let j=0;j<6;j++) {
      const t=j/6,u=(j+1)/6
      m.quad(at(i+t,1),at(i+u,1),edge(u,0),edge(t,0),cloth)
      m.quad(edge(t,0),edge(u,0),edge(u,3),edge(t,3),ivory)
    }
  }
}

function samosa(m:Model,light:string,roasted:string) {
  const a:Point=[-26,0,1],b:Point=[25,0,-2],c:Point=[1,1,19],d:Point=[-4,2,-16]
  const tip:Point=[6,-43,2],fold:Point=[-7,-17,-12]
  m.tri(a,c,tip,light)
  m.tri(c,b,tip,roasted)
  m.tri(b,d,tip,light)
  m.tri(a,fold,tip,light)
  m.tri(a,d,fold,roasted)
  m.tri(d,tip,fold,roasted)
  m.rod(a,d,2.7,roasted,5)
  m.rod(a,tip,2.4,'#f4bd5b',5,1)
  m.rod(d,b,2.5,roasted,5)
  m.quad(a,d,b,c,roasted)
}

function karahi(m:Model) {
  const rand=dice(937)
  const pan='#383133:tin',edge='#9a6935:brass'
  // Spun steel, with a brass lip and two raised wire handles.
  const point=(i:number,r:number,y:number):Point=>[136+113*r*Math.cos(i*pi/14),y,50+43*r*Math.sin(i*pi/14)]
  const profile=[[.58,550],[.75,545],[.94,527],[1,504],[1.015,499],[.96,496],[.9,511],[0,521]]
  for(let i=0;i<28;i++)for(let k=1;k<profile.length;k++) {
    const [r,y]=profile[k-1],[s,h]=profile[k]
    const a=point(i,r,y),b=point(i+1,r,y),c=point(i+1,s,h)
    if(s===0)m.tri(a,b,c,dark)
    else m.quad(a,b,c,point(i,s,h),k===4||k===5?edge:pan)
  }
  for(const side of [-1,1])for(let i=0;i<8;i++) {
    const p=(a:number):Point=>[136+side*(111+19*Math.sin(a)),510-24*Math.sin(a),50+18*Math.cos(a)]
    m.rod(p(i*pi/8),p((i+1)*pi/8),4,iron,6)
  }
  for(const [x,y,z,a] of [[62,510,57,-.3],[104,508,64,.31],[152,507,66,-.4],[199,507,61,.41],
    [85,507,33,.11],[134,506,31,.04],[184,508,34,-.17],[106,477,49,-.5],[155,478,53,.6]]) {
    m.group(x,y,z,rand()*.73-.26,()=>samosa(m,rand()<.6?'#e5a03c':'#f4b74f','#bd6525'),a)
  }
  for(const x of [98,168]) {
    m.rod([x-28,479,16],[x+2,484,13],4.5,'#63813b',6)
    m.rod([x+2,484,13],[x+19,477,16],4.5,'#67893b',6,1)
  }
}

export function nearStall(m:Model):void {
  m.box(135,579,51,258,42,80,'#245c59:wood')
  m.box(136,551,50,269,16,97,teak)
  m.box(136,544,50,270,5,99,'#b68a4b:wood')
  m.box(135,565,8,262,7,8,'#cb8639:wood')
  chips(m,128,581,10,219,26,'#b57746',19)
  m.rod([14,550,89],[7,255,90],7,teak,7)
  m.rod([242,550,88],[232,85,88],7.5,'#905e31:wood',8,5.3)
  m.rod([231,146,88],[296,107,83],4,teak,6)
  m.rod([194,105,89],[318,109,83],5.5,teak,7)
  for(const y of [98,105,112,119,250,257,264,271,356,363])
    m.rod([232+(y-85)*.022,y,88],[232+(y-85)*.022,y+5,88],8.4,'#c88b41:cloth',7)
  wire(m,[5,253,87],[234,112,86],42,1.8)
  wire(m,[238,117,89],[307,111,82],16,1.4)
  m.rod([305,108,83],[305,265,79],1.9,iron,5)
  turn(m,305,79,[[251,6],[261,6],[270,19],[274,19],[274,0]],[iron,'#366b60:tin',brass,ivory])
  m.ball(305,280,79,10,14,10,'#ffdc85:lamp')
  shade(m)
  karahi(m)
}
