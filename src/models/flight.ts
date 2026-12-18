import type { Model, P } from './model'

const tau=2*Math.PI
const brass='#eda937:brass', gold='#ffdb77:brass', steel='#b6d4d5:tin', dark='#28505a:tin'
const enamel='#198b85:glass', pale='#ffecb6:glass', red='#ed4825:glass'

// A profile on the Y axis, pressed slightly shallower than it is wide.
// Each row gives the height, radius and finish up to the next fold.
function press(m:Model,profile:[number,number,string][],depth:number,n=28) {
  const pt=(i:number,j:number):P=>[Math.sin(i*tau/n)*profile[j][1],profile[j][0],-Math.cos(i*tau/n)*profile[j][1]*depth]
  for(let j=0;j<profile.length-1;j++)for(let i=0;i<n;i++){
    m.quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),profile[j][2])
  }
}

function balloon(m:Model) {
  // A hemispherical crown blends into a cubic taper. Both tangents are
  // vertical at the join. The foil follows the skin right down to the knot.
  const surface=(t:number,a:number,extra=0):P=>{
    const v=1-t
    const y=t<0?-11-29*Math.sin(-t*tau/4):-11*v*v*v+18*v*v*t+84*v*t*t+30*t*t*t
    const r=(t<0?30*Math.cos(t*tau/4):30*v*v*v+90*v*v*t+36*v*t*t+2.5*t*t*t)+extra
    return [r*Math.sin(a),y,-r*.68*Math.cos(a)]
  }
  for(let i=0;i<48;i++)for(let j=-12;j<16;j++){
    const a=i*tau/48,b=(i+1)*tau/48,k=j<0?12:16,t=j/k,v=(j+1)/k
    const dye=j>10?'#e51038:latex':j>5?'#f91735:latex':'#ff2135:latex'
    m.quad(surface(t,a),surface(t,b),surface(v,b),surface(v,a),dye)
  }
  const arc=(u:number,f:number):P=>surface(-.22+u*1.09,1.175-.39*u+f*.062*Math.sin(u*Math.PI),.23)
  for(let i=0;i<26;i++){
    const u=i/26,t=(i+1)/26
    m.quad(arc(u,-1),arc(u,1),arc(t,1),arc(t,-1),gold)
  }
  m.rod([0,29,0],[0,33,0],3.7,'#b31430:latex',10,3)
  m.rod([0,30,0],[0,31.7,0],4.4,brass,12)
  for(let i=0;i<18;i++){
    const tip=(j:number):P=>[6*Math.sin(tau*j/18),38.8+1.15*Math.sin(j*tau/6),-4*Math.cos(tau*j/18)]
    const neck=(j:number):P=>[2.6*Math.sin(tau*j/18),32,-2.6*Math.cos(tau*j/18)]
    m.quad(neck(i),neck(i+1),tip(i+1),tip(i),'#e51b32:latex')
    m.tri(tip(i),tip(i+1),[0,34,0],'#9b1530')
  }
}

function tiffin(m:Model) {
  const lip='#d5efe9:tin'
  for(let i=0;i<3;i++){
    m.group(0,-20+i*17,0,0,()=>press(m,[
      [-1,0,steel],[-1,23,lip],[0,25,dark],[1,25,enamel],[4,25,enamel],
      [5,24,lip],[6,24,steel],[15,24,'#92b3bd:tin'],[17,22,dark],[18,18,dark],[18,0,dark]
    ],.6))
  }
  press(m,[[-23,0,steel],[-23,18,lip],[-22,23,enamel],[-20,26,dark],[-18,26,dark],[-18,0,dark]],.61)
  // Folded handle, riveted through the lid, with an insulated top grip.
  for(const f of [-1,1]){
    m.rod([f*10,-22,0],[f*10,-29,0],2.1,steel,7)
    m.rod([f*10,-29,0],[f*7,-32,0],2.1,steel,7)
    m.box(f*10,-23,0,6,4,8,brass)
    m.box(f*6,4,-15,2.2,53,3,dark)
  }
  m.rod([-7.6,-31.7,0],[7.6,-31.7,0],2.25,pale,9)
  m.box(0,3.5,-16.3,10.6,52,3,'#cc3920:glass')
  m.box(0,-22.1,-7.2,10.6,3,18,red)
  m.box(0,26,-15.2,10.4,5,5,red)
  // Open buckle. The dark recess and moving tongue are separate pieces.
  m.box(0,-6,-18.2,16,13,2,dark)
  for(const f of [-1,1]){
    m.box(0,-6+5*f,-20,17,3.5,3.5,brass)
    m.box(7*f,-6,-20,3.6,10,3.5,gold)
  }
  m.box(0,-7.5,-21,2.2,6,2,brass,0,.08)
  for(const y of [-17,22])m.rod([0,y,-17.4],[0,y,-19.3],1.85,gold,8)
}

// Rolled wire rings around the fan's Z axis.
function hoop(m:Model,z:number,r:number,wire:number,color:string) {
  const pt=(i:number,j:number):P=>{
    const a=tau*i/36,b=tau*j/6,s=r+wire*Math.cos(b)
    return [s*Math.cos(a),s*Math.sin(a),z+wire*Math.sin(b)]
  }
  for(let i=0;i<36;i++)for(let j=0;j<6;j++)m.quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),color)
}

function fan(m:Model) {
  m.group(-3,0,0,0,()=>{
    press(m,[[32,0,enamel],[32,16,enamel],[34,23,enamel],[39,26,dark],
      [41,26,dark],[43,25,dark],[43,0,dark]],.62,22)
    m.rod([0,33,9.5],[0,3,14],6.3,enamel,10,5.4)
    m.rod([0,26,10.6],[0,29,10.1],7.3,brass,10)
    m.box(12,30,-3,10,5,9,red)
  })
  m.group(-3,-12,0,0,()=>{
    m.box(-22,0,10,23,23,15,enamel)
    for(let i=0;i<3;i++)m.box(-32+i*4.3,0,2,2.2,14,3,dark)
    m.rod([0,0,18],[0,0,10],12,dark,18,23)
    m.rod([0,0,10],[0,0,7],23,enamel,28,30)
    m.rod([0,0,7],[0,0,5],30,pale,32)
    hoop(m,4,30,1.75,dark)
    // The tips lead the root. The crease along each blade pitches its
    // leading edge out of plane, catching a glint once per revolution.
    m.spin(0,0,0,3.4,()=>{
      for(let i=0;i<3;i++)m.group(0,0,0,0,()=>{
        const rim:P[]=[[-3,-3,0],[-8,-11,.7],[-9,-18,1],[-7,-23,1],[-3,-26,1],
          [4,-26,-1],[10,-23,-2],[13,-17,-3],[10,-12,-3],[4,-6,-2],[2,-3,-1]]
        for(let j=0;j<rim.length;j++)m.tri([1,-14,-3],rim[j],rim[(j+1)%rim.length],red)
      },tau*i/3)
    })
    hoop(m,-6,30,1.65,enamel)
    hoop(m,-10,23,1.02,brass)
    for(let i=0;i<8;i++){
      const s=Math.sin(i*tau/8),c=Math.cos(i*tau/8)
      const a:P=[30*s,30*c,-6],b:P=[23*s,23*c,-10]
      m.rod([30*s,30*c,5],a,1.15,dark,5)
      m.rod(a,b,1.04,dark,5)
      m.rod(b,[0,0,-14],1.04,dark,5)
    }
    m.rod([0,0,4],[0,0,-14],6.7,dark,14)
    m.rod([0,0,-13],[0,0,-16],8,brass,16,7)
    m.ball(0,0,-16,6.3,6.3,2.6,gold,10)
  })
}

export function flight(m:Model,kind:'balloon'|'tiffin'|'fan',w:number,h:number):void {
  const [width,height]=kind==='balloon'?[60,80]:kind==='fan'?[76,88]:[52,68]
  m.group(0,0,0,kind==='tiffin'?-.115:0,()=>{
    if(kind==='balloon')balloon(m)
    else if(kind==='fan')fan(m)
    else tiffin(m)
  },0,0,Math.min(w/width,h/height))
}
