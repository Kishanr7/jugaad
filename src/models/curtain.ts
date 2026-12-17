import type { Model, P } from './model'

const teal='#176968:wood', blue='#123e49:wood', edge='#50a291:wood', cedar='#883d25:wood'
const brass='#dc9634:brass', bright='#ffd275:brass', coral='#ce452d:wood', cream='#ffe1a0'
const tau=Math.PI*2

// Each strip of the grille has two painted bevels and a deep unpainted
// return. Space between strips is open all the way through the screen.
function strip(m:Model,a:P,b:P,r:number,paint:string) {
  const [x,y,z]=a,[u,v,w]=b,angle=Math.atan2(v-y,u-x)
  const c=Math.cos(angle),s=Math.sin(angle)
  const start:P=[x-c*r*.64,y-s*r*.64,z-r],end:P=[u+c*r*.64,v+s*r*.64,w-r]
  for(const f of [-1,1]){
    const dx=f*s*r,dy=-f*c*r
    const A:P=[start[0]+dx,start[1]+dy,z],B:P=[end[0]+dx,end[1]+dy,w]
    m.quad(start,end,B,A,paint)
    m.quad(A,B,[B[0],B[1],w+6],[A[0],A[1],z+6],blue)
  }
}

function grille(m:Model) {
  // Eight-pointed rosettes meet at the four cardinal tips. The remaining
  // openings are joined by a second, recessed run of diagonal strips.
  for(let j=0;j<8;j++)for(let i=0;i<4;i++){
    const x=-148+i*56,y=21+j*56
    const point=(n:number,r:number,z=0):P=>[x+r*Math.cos(n*tau/16),y+r*Math.sin(n*tau/16),z]
    for(let k=0;k<8;k++){
      const valley=point(2*k+1,15.8),tip=point(2*k,28)
      strip(m,tip,valley,2.3,teal)
      strip(m,valley,point(2*k+2,28),2.3,teal)
      if(k%2===1)strip(m,tip,point(2*k,40,1),2.1,edge)
    }
    for(let n=0;n<4;n++){
      const p=point(4*n+1,15.8,1),q=point(4*n+5,15.8,1)
      strip(m,p,q,1.35,'#e49641:wood')
    }
  }
  for(const [top,h] of [[-360,352],[444,216]]){
    m.box(-64,top+h/2,7,228,h,10,blue)
    for(let j=0;j<7;j++)m.box(-160+j*32,top+h/2,0,28,h-7,8,j%2===0?teal:blue)
    m.box(-64,top+h/2,-5,227,7,7,cedar,0,.51)
  }
  for(const y of [-10,445]){
    m.box(-62,y,0,242,15,22,teal)
    m.box(-62,y,-12,238,4,5,brass)
  }
  m.box(-187,150,0,23,1020,26,blue)
}

function post(m:Model) {
  m.box(49,150,0,10,1020,14,blue)
  m.box(69,-133,0,40,454,36,teal)
  m.box(69,535,0,40,250,36,teal)
  for(const x of [54,83]){
    m.box(x,-149,-19,4,422,4,edge)
    m.box(x,544,-19,4,231,4,edge)
  }
  // Turned waist of the timber pillar, with two different carved collars.
  const profile:[number,number,string][]=[
    [60,26,blue],[72,26,brass],[76,24,coral],[88,24,blue],[92,25,teal],
    [99,20,edge],[105,24,teal],[115,24,teal],[133,15,brass],[138,17,blue],
    [143,14,teal],[309,17,teal],[353,18,brass],[358,21,coral],
    [367,21,blue],[372,23,teal],[380,21,teal],[391,16,edge],[403,24,blue],[413,26,brass],[419,26,teal]
  ]
  for(let i=1;i<profile.length;i++){
    const [a,r,c]=profile[i-1],[b,t]=profile[i]
    m.rod([69,a,0],[69,b,0],r,c,12,t)
  }
  for(let i=0;i<12;i++){
    const a=i*tau/12,s=Math.sin(a),c=Math.cos(a)
    m.rod([69+14*s,144,14*c],[69+17.8*s,351,17.8*c],1.65,i%3?teal:edge,5)
    const p=(k:number,r:number,y:number):P=>[69+r*Math.sin(a+k),y,r*Math.cos(a+k)]
    m.quad(p(0,24.5,113),p(.19,23,120),p(0,15.5,133),p(-.19,23,120),i%2?cream:brass)
  }
  // An inlaid lotus rises between the flutes on the face of the post.
  for(let i=-2;i<=2;i++){
    m.group(69,0,0,i*.57,()=>{
      const h=264+Math.abs(i)*17
      for(const f of [-1,1]){
        m.quad([0,h,-18.6],[4.8*f,314,-19.2],[0,347,-20.2],[0,314,-21],brass)
        m.quad([0,h+10,-19.7],[3*f,315,-20.5],[0,341,-21],[0,315,-22],i%2?coral:edge)
      }
      m.rod([0,h-7,-17],[0,h-7,-20],2.6,bright,7)
    })
  }
  for(const y of [54,422]){
    m.box(69,y,0,54,14,47,blue)
    m.box(69,y-6,0,58,4,49,brass)
    m.box(69,y-12,0,51,9,44,coral)
    m.rod([69,y,-24],[69,y,-28],5,bright,8)
  }
}

function bell(m:Model,x:number,top:number,z:number,length:number,r:number) {
  m.group(x,top,z,0,()=>{
    m.rod([0,0,0],[0,length,0],1.2,cedar,5)
    for(let y=7;y<length-5;y+=11){
      m.rod([0,y-4,0],[0,y,0],2,brass,6,4)
      m.rod([0,y,0],[0,y+4,0],4,y%2?coral:brass,6,2)
    }
    m.rod([0,length-2,0],[0,length+3,0],r*.26,bright,9,r*.57)
    m.rod([0,length+3,0],[0,length+r,0],r*.57,brass,12,r*.72)
    m.rod([0,length+r,0],[0,length+r*1.36,0],r*.72,brass,12,r)
    m.rod([0,length+r*1.36,0],[0,length+r*1.5,0],r*1.05,bright,12)
    m.ball(0,length+r*1.61,0,r*.28,r*.39,r*.28,brass,7)
  })
}

function arch(m:Model) {
  // Five cusps step up into the projecting chajja. Their curved cut edges
  // continue as a gold return around the side visible on the fly-by.
  const path=[[81,56],[91,54],[100,48],[107,36],[107,26],[119,27],[130,22],
    [137,14],[141,4],[139,-4],[151,-1],[162,-5],[170,-13],[174,-23],[173,-32],
    [184,-30],[197,-35],[204,-42],[209,-53],[208,-65],[218,-65],[225,-73],[226,-88]]
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[u,v]=path[i]
    m.quad([x,-89,-12],[u,-89,-12],[u,v,-12],[x,y,-12],teal)
    m.quad([x,y,-12],[u,v,-12],[u,v,13],[x,y,13],coral)
    m.quad([x,-89,13],[u,-89,13],[u,v,13],[x,y,13],blue)
    strip(m,[x,y,-14],[u,v,-14],2.8,brass)
  }
  m.box(145,-94,0,168,15,45,cedar)
  m.box(145,-99,0,170,7,53,brass)
  for(const [x,y,r] of [[121,-41,27],[173,-63,13],[104,0,8]]){
    for(let n=0;n<8;n++){
      const p=(k:number,t:number,z:number):P=>[x+t*Math.sin(tau*(n+k)/8),y+t*Math.cos(tau*(n+k)/8),z]
      m.quad(p(0,r,-14),p(.41,r*.57,-14),[x,y,-17],p(-.41,r*.57,-14),n%2?coral:cream)
    }
    m.ball(x,y,-18,r*.27,r*.27,3,brass,7)
  }
  bell(m,124,19,2,17,9)
  bell(m,173,-24,0,51,14)
  bell(m,209,-62,1,48,8)
}

function flowers(m:Model) {
  m.box(88,536,-38,169,14,83,cedar)
  m.box(88,528,-38,173,5,87,teal)
  m.box(88,539,-81,169,4,4,brass)
  m.box(66,574,-36,18,103,18,blue,0,0,.8)
  m.rod([96,526,-37],[96,471,-37],24,coral,13,35)
  m.rod([96,488,-37],[96,482,-37],35,cream,13)
  m.rod([96,480,-37],[96,469,-37],38,coral,13)
  m.rod([96,468,-37],[96,466,-37],34,'#4d2722',13)
  // Paper bracts are folded along the vein. Clumps of three meet around
  // the small cream flowers, following the droop of each stem.
  for(let i=0;i<8;i++){
    const a=i*2.4,s=Math.sin(a),c=Math.cos(a)
    let prev:P=[96,469,-38]
    for(let j=1;j<=5;j++){
      const t=j/5,d=(i%3===0?62:47)*t
      const x=96+s*d,y=469-31*Math.sin(t*2.8)+(i%3===0?99:18)*t*t,z=-38+c*d-21*t
      m.rod(prev,[x,y,z],1.8,'#45502f:wood',5,1.45)
      prev=[x,y,z]
      m.group(x,y,z,a+j,()=>{
        for(const f of [-1,1]){
          m.quad([0,0,0],[f*6,-7,1],[0,-17,7],[0,-9,-2],f===1?'#22614d':'#74934c')
        }
      },a+j*1.9)
      if(j<3)continue
      m.group(x,y,z,.64*Math.cos(a+j),()=>{
        for(let k=0;k<3;k++)m.group(0,0,0,0,()=>{
          for(const f of [-1,1])m.quad([0,0,0],[6*f,-7,-3],[0,-14,-1],[0,-7,-6],f===1?'#e8365d':'#ff7d75')
        },k*tau/3)
        m.ball(0,0,-2,2.3,2.3,2.1,cream,5)
      },a+j)
    }
  }
}

export function curtain(m:Model) {
  m.group(0,0,-140,0,()=>{
    grille(m)
    post(m)
    arch(m)
    flowers(m)
  })
}
