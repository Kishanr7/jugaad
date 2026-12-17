import type { Model } from './model'
import { type Pt, cedar, chalk, cord, gold, ink, kite, lemon, petrol, red, saffron, spool, teak } from './chhatCraft'

const tau=Math.PI*2
const ivory='#fff0c9', rose='#b64a32', sea='#278584:tin'

// Reticulated brass strip, folded along its centre to pick up the sun.
function fold(m:Model,a:Pt,b:Pt,r:number,colour=gold) {
  const [x,y,z]=a,[u,v,w]=b
  const t=Math.atan2(v-y,u-x)
  const dx=r*Math.sin(t),dy=-r*Math.cos(t)
  const p:Pt=[x,y,z-r*.64],q:Pt=[u,v,w-r*.64]
  m.quad([x-dx,y-dy,z],[u-dx,v-dy,w],q,p,colour)
  m.quad([x+dx,y+dy,z],[u+dx,v+dy,w],q,p,colour)
}

function arch(m:Model,screen:boolean) {
  // A cusped opening. Each run connects a pair of lobes cut through the
  // spandrel, with true reveals under the paper and a brass binding.
  const curve=[[0,5],[6,9],[15,12],[23,13],[29,13],[34,17],[36,22],[43,21],[51,22],[57,25],
    [62,30],[63,36],[69,36],[75,39],[79,44],[81,51],[80,57],[86,58],[91,62]]
  for(const f of [-1,1]){
    for(let i=1;i<curve.length;i++){
      const [x,y]=curve[i-1],[u,v]=curve[i]
      const a:Pt=[x*f,y,-3],b:Pt=[u*f,v,-3]
      m.quad([f*x,-3,-3],[f*u,-3,-3],b,a,ivory)
      m.quad([f*x,-3,3],[f*u,-3,3],[f*u,v,3],[f*x,y,3],rose)
      m.quad(a,b,[f*u,v,3],[f*x,y,3],rose)
      fold(m,a,b,2)
    }
    for(const [x,y,r] of [[49,9,7],[73,15,12]]){
      for(let n=0;n<8;n++){
        const a=n*tau/8,b=a+tau/16
        m.tri([f*x,y,-3.35],[f*x+r*Math.cos(a),y+r*Math.sin(a),-3.35],
          [f*x+r*.44*Math.cos(b),y+r*.44*Math.sin(b),-3.35],rose)
      }
      m.ball(x*f,y,-4,2.8,2.8,1.7,gold,6)
    }
    // open, interlaced filigree in the arch's shoulders
    for(let n=0;n<4;n++){
      const x=86-14*n,y=[53,35,23,19][n]
      const p:Pt=[x*f,y,-1],q:Pt=[(x-14)*f,y-9,-1],t:Pt=[(x-10)*f,y+11,-1]
      fold(m,p,t,1.6)
      fold(m,t,q,1.6)
      fold(m,t,[(x-15)*f,y-2,-1],1)
    }
  }
  if(!screen)return
  m.box(0,105,0,177,5,7,cedar)
  m.box(0,136,0,177,6,8,cedar)
  for(let n=-2;n<=2;n++){
    const x=n*34
    for(let i=0;i<8;i++){
      const p=(j:number):Pt=>[x+Math.sin(tau*j/8)*16,120+Math.cos(tau*j/8)*15,-1]
      fold(m,p(i),p(i+2),1.4)
    }
    m.box(x+17,120,0,2.8,32,3,gold)
  }
}

// A pierced peacock cut from the same brass as the arches. Its broad tail
// serves as the wind vane. A little counterweight hangs below its beak.
function vane(m:Model) {
  m.rod([0,-25,0],[0,8,0],2.4,gold,7)
  m.rod([-46,-21,0],[44,-21,0],1.45,lemon,6)
  m.tri([-52,-21,0],[-41,-26,0],[-41,-16,0],gold)
  m.ball(-5,-28,0,14,8,3,gold,10)
  m.rod([-14,-28,0],[-17,-43,0],6,gold,8,3.2)
  m.ball(-18,-44,0,6,5,3,gold,8)
  m.tri([-29,-43,0],[-22,-46,0],[-22,-41,0],lemon)
  m.ball(-20,-44,-3,1.45,1.45,.85,ink,6)
  for(const f of [-1,0,1]){
    fold(m,[-17,-45,0],[-16+5*f,-54+f*f,0],.85)
    m.ball(-16+5*f,-54+f*f,0,1.6,2,1.4,gold,5)
  }
  for(let i=0;i<5;i++){
    const x=23+10*Math.sin(i*.6)+3*i,y=-56+i*8
    const a:Pt=[x,y,1],b:Pt=[-2,-27,1]
    m.rod(a,b,5.1,gold,6,1.3)
    m.ball(x,y,.7,6.6,5.1,2,gold,6)
    m.ball(x,y,-1.5,3,2.2,1,petrol,6)
  }
  m.ball(-25,-14,0,3,4,3,gold,6)
  m.rod([-25,-21,0],[-25,-14,0],.8,gold,4)
}

function canopy(m:Model) {
  // Eight broad copper leaves, each made of six gores. Radii at the ribs
  // are smaller so the profile gathers and flutes as it reaches the neck.
  const panels=['#329795:tin','#408e85:tin','#2a827e:tin','#5baa96:tin',
    '#449c93:tin','#39908a:tin','#5ba89a:tin','#2a8580:tin']
  const profile:[number,number,number,string?][]=[
    [4,-160,0,teak],[158,-154,8,rose],[159,-159,8,lemon],[103,-174,0,sea],
    [102,-179,0,gold],[109,-194,4],[108,-208,6],[101,-222,7],[88,-233,6],
    [70,-242,5],[47,-248,4],[26,-254,1.5],[13,-262,0,gold],
  ]
  const point=(i:number,j:number):Pt=>{
    const [r,y,lift]=profile[j],t=tau*i/48+tau/16
    const s=Math.sin(Math.PI*(i%6)/6)
    const rad=r+lift*s
    return [Math.sin(t)*rad,y+(j<3?s*6:0),-Math.cos(t)*rad]
  }
  for(let i=0;i<48;i++){
    for(let j=1;j<profile.length;j++){
      const a=point(i,j-1),b=point(i,j)
      m.quad(a,point(i+1,j-1),point(i+1,j),b,profile[j][3]??panels[Math.floor(i/6)])
      if(i%6===0&&j>=3)m.rod(a,b,j===3?2.5:1.85,lemon,5)
    }
    if(i%6===0){
      const [x,y,z]=point(i,1)
      m.rod([x,y,z],[x,y+11,z],1,gold,5)
      m.rod([x,y+10,z],[x,y+18,z],2.4,gold,7,5)
      m.ball(x,y+19,z,2,2.4,2,cedar,6)
    }
  }
  m.rod([0,-258,0],[0,-267,0],17,gold,12,10)
  m.ball(0,-269,0,8,7,8,lemon,10)
  m.group(0,-272,0,.27,()=>vane(m))
}

export function chhatri(m:Model) {
  m.box(0,-4,0,212,8,212,rose)
  m.box(0,-10,0,206,6,206,ivory)
  m.box(0,-14,0,196,3,196,petrol)
  for(let i=0;i<4;i++){
    m.group(0,0,0,i*tau/4,()=>{
      m.box(0,-154,-91,206,11,18,teak)
      m.box(0,-148,-91,201,4,15,gold)
      m.group(0,-150,-91,0,()=>arch(m,i!==0))
      m.box(-91,-27,-91,19,28,19,rose)
      m.box(-91,-41,-91,22,6,22,ivory)
      m.rod([-91,-41,-91],[-91,-117,-91],8.7,chalk,8,6.7)
      m.rod([-91,-52,-91],[-91,-56,-91],9,gold,8)
      m.rod([-91,-100,-91],[-91,-112,-91],9,gold,8,13)
      m.box(-91,-126,-91,15,45,15,ivory)
      m.box(-91,-142,-91,22,8,22,rose)
    })
  }
  canopy(m)
  // The kite maker is testing a fresh pair of sails. One has already
  // escaped the stand and the other still has its reel on the low bench.
  m.box(0,-39,-27,132,7,39,cedar)
  for(const x of [-56,56])m.box(x,-26,-27,6,24,30,teak)
  cord(m,[-38,-155,-35],[-38,-118,-35],0,1,gold,1)
  kite(m,-30,-84,-34,36,'#e73025',saffron,.48,.15,0,-.16)
  kite(m,24,-75,-6,30,saffron,chalk,.58,-.14,0,-.18)
  spool(m,44,-55,-45,12,red,.31)
  cord(m,[44,-55,-45],[68,-31,-63],4,.8,red,6)
  cord(m,[68,-31,-63],[49,-16,-69],7,.8,red,6)
}
