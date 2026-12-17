import type { Platform } from '../types'
import type { Model, P } from './model'

const iron='#253f41:tin', rim='#3c6061:tin', teak='#844227:wood'
const brass='#d5953d:brass', cord='#54312a:wood', rust='#b94c28:tin'
const tau=Math.PI*2

// A cut sheet wheel with a rolled edge and an open web, so its shadow
// shows the spokes. The handle belongs only to the winding wheel.
function wheel(m:Model,x:number,y:number,z:number,r:number,crank=false) {
  const count=crank?16:12
  m.group(x,y,z,0,()=>{
    const pt=(i:number,k:number,h:number):P=>[r*k*Math.cos(tau*i/count),r*k*Math.sin(tau*i/count),h]
    for(let i=0;i<count;i++){
      m.quad(pt(i,1,-3),pt(i+1,1,-3),pt(i+1,.76,-3),pt(i,.76,-3),brass)
      m.quad(pt(i,1,-3),pt(i+1,1,-3),pt(i+1,1,3),pt(i,1,3),rust)
      m.quad(pt(i,.76,-3),pt(i+1,.76,-3),pt(i+1,.76,3),pt(i,.76,3),iron)
      if(crank)m.box(...pt(i,1.03,0),r*.22,r*.16,6,brass,0,tau*i/count)
    }
    for(let i=0;i<3;i++)m.box(0,0,0,r*1.72,r*.145,4,crank?rust:iron,0,i*tau/6+.25)
    m.rod([0,0,14],[0,0,-5],r*.31,iron,8)
    m.rod([0,0,-5],[0,0,-8],r*.17,brass,6)
    if(crank)m.rod(pt(6,.89,-3),pt(6,.89,-21),3.4,teak,7,4.6)
  })
}

function shoe(m:Model,x:number,y:number,z:number) {
  m.box(x,y-3,z,32,6,36,iron)
  m.box(x,y-8,z,20,5,24,rim)
  for(const dx of [-11,11])m.rod([x+dx,y-6,z-9],[x+dx,y-9,z-9],2.3,brass,6)
}

// Two crossed pairs, coupled by a horizontal lead screw. The diagonal on
// each side sits one sheet farther back so the pivots can actually pass.
function lift(m:Model,p:Platform,dx:number) {
  const top=p.y+p.h/2+5,foot=535,y=(top+foot)/2,span=Math.min(dx*.7,96)
  m.box(p.x,foot,61,2*dx+24,10,17,iron)
  m.rod([p.x-dx,y,56],[p.x+dx,y,56],3.4,rim)
  for(const side of [-1,1]){
    const x=p.x+side*dx,b=x-side*span,mid=(x+b)/2
    shoe(m,x,550,61)
    m.box(mid,top,53,span+17,8,21,teak)
    m.rod([x,top,58],[b,foot,58],8,iron,6)
    m.rod([b,top,45],[x,foot,45],7.5,rim,6)
    for(const u of [x,b])for(const h of [top,foot]){
      m.rod([u,h,64],[u,h,38],5.6,iron,8)
      m.rod([u,h,38],[u,h,35],3.2,brass,6)
    }
    m.rod([mid,y,68],[mid,y,35],9,iron,9)
    m.rod([mid,y,35],[mid,y,31],5,brass,6)
    if(side===-1)wheel(m,mid,y,29,Math.min(25,(foot-top)*.31),true)
  }
}

// The span lands on the kite stall's timber corner and the tank terrace.
// A shallow tension cable hangs under the beam, picked up at three points.
function bridge(m:Model,p:Platform,dx:number) {
  const y=p.y+p.h/2
  for(const side of [-1,1]){
    const x=p.x+side*dx,u=side<0?148:1061
    const post=side<0?133:140
    const h=side<0?189:187
    m.box(u,(y+h-18)/2,post,13,h-y+18,14,teak)
    shoe(m,u,h,post)
    m.rod([x,y-6,37],[u,y-6,post],8,iron,6)
    m.rod([x-side*39,y,40],[u,y+87,post],6.5,iron,6)
    m.rod([x,y+26,32],[u,y+87,post],4.2,brass,6)
    m.rod([u,y+80,post],[u,y+92,post],11,rim,8)
    m.box(x,y+12,49,9,30,24,iron)
  }
  const at=(t:number):P=>[p.x+dx*t,y+12*(1-t*t),57]
  for(let i=-8;i<8;i++)m.rod(at(i/8),at((i+1)/8),1.6,cord,5)
  for(const t of [-.5,0,.5]){
    const [x,v,z]=at(t)
    m.rod([x,y-4,40],[x,v,z],2.8,iron,5)
    m.rod([x,v,z+4],[x,v,z-5],3.7,brass,6)
  }
}

export function frame(m:Model,p:Platform,roof:boolean,platforms:readonly Platform[]=[]) {
  const a=(p.rot||0)*Math.PI/12,c=Math.cos(a),s=Math.sin(a)
  const dx=p.w*.5-Math.min(16,p.w*.17),flat=Math.abs(s)<.001
  const gap=550-p.y-p.h/2
  if(flat&&gap<10)return
  if(roof&&flat&&p.y<110&&p.w>600){
    bridge(m,p,dx)
    return
  }
  if(roof&&flat&&gap>68&&gap<192&&p.w>190&&p.w<420){
    lift(m,p,dx)
    return
  }
  const beam=roof&&platforms.find(q=>q!==p&&!q.rot&&q.y<110&&q.w>600&&
    q.y+74<p.y&&Math.abs(q.x-p.x)+dx<=q.w/2)
  for(const f of [-1,1]){
    // Turn only the attachment points. Columns and cables stay plumb even
    // under a ramp pitched in the opposite direction.
    const x=p.x+f*dx*c,y=p.y+f*dx*s
    m.box(x,y,51,14,p.h,26,iron,0,a)
    if(flat&&gap<209){
      const h=550-y-p.h/2
      m.box(x,y+p.h/2+h/2,61,12,h,13,roof?teak:iron)
      shoe(m,x,550,61)
      if(h>50)m.rod([x,Math.min(526,y+69),61],[x-f*Math.min(65,dx*.72),y+6,42],5,iron,6)
    }else if(beam){
      const top=beam.y+beam.h/2+14
      m.box(x,top-12,60,8,28,19,iron)
      wheel(m,x,top,49,14)
      for(const d of [-1,1])m.rod([x+d*13,top,48],[x+d*4,y-2,49],1.8,cord,6)
      m.rod([x,y-15,50],[x,y+9,50],5.4,brass,7)
    }else{
      m.rod([x,-195,58],[x,y,52],roof?2.5:2,iron,5)
      m.rod([x,y-21,52],[x,y,52],4.5,brass,6)
      m.rod([x,y,51],[x,y,34],6,rim,7)
    }
  }
}
