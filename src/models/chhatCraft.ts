import type { Model } from './model'

export type Pt = [number,number,number]
export const gold='#dba352:brass', lemon='#f9d48d:brass', iron='#244449:tin',
  cedar='#93492d:wood', teak='#623829:wood', chalk='#ffe6bd', red='#df492c',
  petrol='#18525a', saffron='#ffab2a', ink='#222d38'

// Cords are made of two crossing strips. The edge of one is hidden as the
// other faces the lens. Only the lashing at each end needs a solid section.
export function cord(m:Model,a:Pt,b:Pt,dip:number,r=.7,c=teak,n=12) {
  let p=a
  for(let i=1;i<=n;i++){
    const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t+dip*4*t*(1-t),z=a[2]+(b[2]-a[2])*t
    const [u,v,w]=p
    const ang=Math.atan2(y-v,x-u),dx=r*Math.sin(ang),dy=r*Math.cos(ang)
    m.quad([u-dx,v+dy,w],[x-dx,y+dy,z],[x+dx,y-dy,z],[u+dx,v-dy,w],c)
    m.quad([u,v,w+r],[x,y,z+r],[x,y,z-r],[u,v,w-r],c)
    p=[x,y,z]
  }
}

export function spool(m:Model,x:number,y:number,z:number,r:number,dye:string,ry:number,rz=0) {
  m.group(x,y,z,ry,()=>{
    m.rod([-2.45*r,0,0],[2.45*r,0,0],r*.13,cedar,7)
    m.rod([-1.12*r,0,0],[1.12*r,0,0],r*.8,dye,12)
    for(const f of [-1,1]){
      m.rod([1.1*r*f,0,0],[1.24*r*f,0,0],r,teak,12)
      m.rod([1.23*r*f,0,0],[1.3*r*f,0,0],r*.89,cedar,12)
      m.rod([1.3*r*f,0,0],[1.54*r*f,0,0],r*.33,gold,8,r*.18)
      for(const t of [.6,.82])m.rod([r*f*t,0,0],[r*f*(t+.07),0,0],r*.818,chalk,12)
    }
  },rz)
}

// Each patang has a bowed cane, a folded centre seam and a rice-paper patch
// at its heel. The projecting spine makes it catch light in two halves.
export function kite(m:Model,x:number,y:number,z:number,r:number,a:string,b:string,ry:number,rz:number,tail=0,rx=0) {
  m.group(x,y,z,ry,()=>{
    const top:Pt=[0,-1.18*r,0],heel:Pt=[0,1.06*r,0],bow:Pt=[0,-.24*r,-.2*r]
    const mid:Pt=[0,.5*r,-.1*r]
    for(const f of [-1,1]){
      const wing:Pt=[f*r,0,.07*r],patch:Pt=[f*r*.34,.7*r,.024*r]
      const knuckle:Pt=[f*r*.55,-.18*r,-.09*r]
      m.tri(top,wing,knuckle,a)
      m.tri(top,knuckle,bow,a)
      m.tri(bow,knuckle,mid,f<0?a:b)
      m.tri(knuckle,wing,mid,f<0?a:b)
      m.tri(mid,wing,patch,a)
      m.tri(mid,patch,heel,b)
      m.tri(heel,patch,[f*r*.3,1.24*r,.06*r],b)
      const cane=r*.012
      m.rod(wing,knuckle,cane,teak,4)
      m.rod(knuckle,bow,cane,teak,4)
    }
    m.rod(top,bow,.014*r,cedar,4)
    m.rod(bow,heel,.014*r,cedar,4)
    let prev=heel
    for(let j=1;j<=tail;j++){
      const t=j/tail
      const p:Pt=[r*(.35*Math.sin(4*t)+1.6*t*t),r*(1.06+2.55*t),r*t*.4]
      cord(m,prev,p,0,r*.012,teak,1)
      for(const f of [-1,1])m.tri(p,[p[0]+r*.16*f,p[1]+r*.12,p[2]],[p[0]+r*.2*f,p[1]-.06*r,p[2]+r*.06],j%2===0?b:a)
      prev=p
    }
  },rz,rx)
}

export function pot(m:Model,x:number,y:number,z:number,r:number,colour=red,leaves=true) {
  m.rod([x,y,z],[x,y-r*1.4,z],r*.67,colour,9,r)
  m.rod([x,y-r*1.26,z],[x,y-r*1.48,z],r*1.08,colour,9)
  m.rod([x,y-r*1.48,z],[x,y-r*1.52,z],r*.9,teak,9)
  if(!leaves)return
  for(let i=0;i<11;i++){
    const a=i*2.4,s=Math.sin(a),c=Math.cos(a),h=2.8+.46*Math.sin(i*4),w=1.25+.61*Math.sin(i*7)
    const root:Pt=[x,y-r*1.5,z],tip:Pt=[x+r*s*w,y-r*(h+.8-w*.63),z+r*c*w]
    const rib:Pt=[x+r*s*w*.47,y-r*h,z+r*c*w*.47]
    for(const f of [-1,1])m.quad(root,[rib[0]+f*r*c*.38,rib[1]+r*.29,rib[2]-f*r*s*.38],tip,rib,
      i%3===0?(f===1?'#537850':'#89a75d'):(f===1?'#2b6452':'#679754'))
  }
}

// The kite line has snagged on a paw. The tail curls down the front of
// the parapet, clear of the reel so the silhouette reads from the side.
export function mouser(m:Model) {
  const coat='#26323b',milk='#fff2d6'
  m.group(891,507.5,204,-.25,()=>{
    m.ball(6,-12,0,16,14,10,coat,9)
    m.rod([0,-12,0],[-12,-33,0],13,coat,9,9)
    m.ball(-12,-24,-5,7,11,5,milk,8)
    m.rod([-10,-20,-6],[-10,-4,-8],4.1,coat,7,3.3)
    m.ball(-12,-3,-8,6,3,3.4,milk,7)
    m.rod([-16,-21,0],[-32,-19,0],4.6,coat,7,3.8)
    m.ball(-34,-19,0,5,4,4,milk,7)
    m.rod([-11,-32,0],[-13,-36,0],10,red,9)
    m.ball(-20,-33,-6,2.7,2.7,2.7,gold,6)
    m.group(-16,-43,0,.74,()=>{
      m.ball(0,0,0,14,12,10,coat,10)
      for(const f of [-1,1]){
        const tip:Pt=[f*11,-20,0],edge:Pt=[f*15,-3,-3],base:Pt=[f*2,-9,-7]
        m.tri(tip,edge,base,coat)
        m.tri(tip,edge,[f*7,-6,7],coat)
        m.tri([f*11,-16,-1.9],[f*12,-8,-4],[f*6,-10,-5.7],'#c88063')
        m.ball(6*f,-1,-9,3,2.5,1.3,'#f0c535',7)
        m.ball(6*f-.7,-1,-10.3,.8,2,1,ink,6)
        m.ball(2.4*f,5,-9,4.1,3.4,2,milk,7)
      }
      m.tri([-2.3,2,-11.5],[2.3,2,-11.5],[0,4.6,-11.5],red)
    },-.19)
    const curve:Pt[]=[[13,-9,0],[22,-6,-10],[25,1,-18],[25,11,-19],[21,18,-19],[14,20,-19],[10,17,-18]]
    for(let i=1;i<curve.length;i++){
      m.rod(curve[i-1],curve[i],3.7,i===6?milk:coat,7)
      m.ball(...curve[i],3.7,3.7,3.7,i===6?milk:coat,6)
    }
  })
  spool(m,812,506,205,12,'#e23925:cloth',1.19)
  cord(m,[821,503,198],[859,488,196],5,1.1,red)
  cord(m,[859,488,196],[875,528,190],11,1.1,red)
}

// Four corners of a square turned back and pinned onto a skewer.
export function pinwheel(m:Model,x:number,y:number,z:number,r:number) {
  m.rod([x,y,z+17],[x,y,z-2],2.2,teak)
  m.spin(x,y,z,2.2,()=>{
    for(let i=0;i<4;i++){
      m.group(x,y,z,0,()=>{
        const tip:Pt=[r,r*.56,0],crease:Pt=[r*.12,r*.46,r*.16]
        const hub:Pt=[0,0,-.14*r],curl:Pt=[.41*r,.43*r,-.35*r]
        m.tri(hub,tip,crease,i%2===0?red:saffron)
        m.tri(tip,crease,curl,chalk)
        m.tri(crease,curl,hub,i%2===0?chalk:red)
      },i*Math.PI/2)
    }
    m.ball(x,y,z-r*.18,.16*r,.16*r,.1*r,gold,7)
  })
}
