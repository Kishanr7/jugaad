import type { Model } from './model'
import { type Pt, cedar, chalk, cord, gold, ink, kite, lemon, petrol, red, saffron, spool, teak } from './chhatCraft'

const tau=Math.PI*2
const ivory='#fff0c9', rose='#b64a32', sea='#197e79:glass'
const copper='#c76332:brass', bronze='#7e351e:tin', verdigris='#0d5256:glass'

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
  m.ball(-5,-28,0,14,8,3,copper,10)
  m.ball(-5,-29,-2,11,5.5,2,verdigris,10)
  m.rod([-14,-28,0],[-17,-43,0],6,verdigris,8,3.2)
  m.ball(-18,-44,0,6,5,3,petrol,8)
  m.tri([-29,-43,0],[-22,-46,0],[-22,-41,0],lemon)
  m.ball(-20,-44,-3,1.75,1.75,.85,lemon,6)
  for(const f of [-1,0,1]){
    fold(m,[-17,-45,0],[-16+5*f,-54+f*f,0],.85)
    m.ball(-16+5*f,-54+f*f,0,1.6,2,1.4,gold,5)
  }
  for(let i=0;i<5;i++){
    const x=23+10*Math.sin(i*.6)+3*i,y=-56+i*8
    const a:Pt=[x,y,1],b:Pt=[-2,-27,1]
    m.rod(a,b,5.1,gold,6,1.3)
    m.ball(x,y,.7,6.6,5.1,2,gold,6)
    m.ball(x,y,-1.5,3.8,2.9,1,petrol,6)
  }
  m.ball(-25,-14,0,3,4,3,gold,6)
  m.rod([-25,-21,0],[-25,-14,0],.8,gold,4)
}

// Eight copper stays sit proud of the glazed gores. The folded section
// changes width as it climbs, with a hammered spine and shadowed flanks.
function stay(m:Model) {
  const rings=[
    [162,-157,4,4],[139,-166,5,6],[108,-177,5,6],
    [106,-183,6,6],[113,-197,7,8],[111,-208,9,9],[102,-221,6,8],
    [86,-233,5,7],[65,-243,5,7],[42,-251,4,6],[23,-259,3,5],[13,-266,2,3],
  ]
  const section=[[-1,-.65],[-.81,.58],[-.44,.87],[0,1.24],[.44,.87],[.81,.58],[1,-.65]]
  const metal=[bronze,copper,lemon,gold,copper,bronze]
  const p=(i:number,j:number):Pt=>{
    const [r,y,w,h]=rings[i],[u,v]=section[j]
    const [a,b]=rings[Math.max(i-1,0)],[c,d]=rings[Math.min(i+1,rings.length-1)]
    const f=h*v/Math.hypot(c-a,d-b)
    return [w*u,y+(c-a)*f,-r+(d-b)*f]
  }
  for(let i=1;i<rings.length;i++)for(let j=1;j<section.length;j++)
    m.quad(p(i-1,j-1),p(i-1,j),p(i,j),p(i,j-1),metal[j-1])
  // A pointed leaf enclosing a second, glazed leaf. The fold is real relief.
  const leaf=[[0,-184,113],[7,-193,121],[10,-202,125],[7,-211,121],[0,-223,109]]
  for(const s of [-1,1])for(let j=1;j<leaf.length;j++) {
    const edge=(k:number,t:number):Pt=>{
      const [x,y,r]=leaf[k]
      return [s*x*t,y,-r-(1-t)*x*.68]
    }
    m.quad(edge(j-1,1),edge(j,1),edge(j,.56),edge(j-1,.56),s<0?lemon:gold)
    m.quad(edge(j-1,.56),edge(j,.56),edge(j,0),edge(j-1,0),s<0?sea:verdigris)
  }
}

// Curled lengths of gold strip form open lotus arches below the roof.
// Only the central lobe carries a pendant, leaving sky between them.
function lace(m:Model) {
  const at=(u:number,h:number,d:number):Pt=>{
    const a=u*tau/8,r=159+8*Math.sin(Math.PI*u)+d
    return [Math.sin(a)*r,-154+6*Math.sin(Math.PI*u)+h,-Math.cos(a)*r]
  }
  for(let i=0;i<3;i++) {
    const mid=i===1
    const outline=[[-1,-1],[-.94,6],[-.72,10],[-.44,10],[-.29,16],[0,21],
      [.29,16],[.44,10],[.72,10],[.94,6],[1,-1]]
    const edge=(j:number,h:number,d:number):Pt=>{
      const [x,y]=outline[j]
      return at((i+.5+x/2)/3,(mid?1:.76)*y+h,d)
    }
    for(let j=1;j<outline.length;j++) {
      m.quad(edge(j-1,-2.1,0),edge(j,-2.1,0),edge(j,0,2.6),edge(j-1,0,2.6),lemon)
      m.quad(edge(j-1,0,2.6),edge(j,0,2.6),edge(j,2.3,0),edge(j-1,2.3,0),copper)
    }
    const u=(i+.5)/3
    m.tri(at(u-.05,-1,1),at(u+.05,-1,1),at(u,mid?11:8,2),gold)
    if(mid) {
      const [x,y,z]=at(u,20,1)
      m.rod([x,y,z],[x,y+7,z],1.4,copper,5)
      m.rod([x,y+5,z],[x,y+11,z],1.6,lemon,7,4.5)
      m.rod([x,y+11,z],[x,y+17,z],4.5,gold,7,.4)
    }
  }
}

// The crown is spun from two layers of overlapping copper petals.
function crown(m:Model) {
  for(let i=0;i<16;i++) {
    const inner=i%2===0
    m.group(0,0,0,i*tau/16,()=>{
      const base:Pt=[0,-266,-12],tip:Pt=inner?[0,-238,-81]:[0,-247,-56]
      const a:Pt=inner?[0,-258,-54]:[0,-262,-38]
      for(const k of [-1,1]) {
        const b:Pt=inner?[k*14,-249,-42]:[k*9,-255,-29]
        m.tri(a,b,base,k===1?copper:gold)
        m.tri(a,b,tip,k===1?bronze:copper)
      }
      if(inner)m.rod(a,tip,1.7,lemon,5,.4)
    })
  }
  m.rod([0,-260,0],[0,-265,0],21,bronze,16,17)
  m.rod([0,-265,0],[0,-268,0],17,gold,16,13)
  m.ball(0,-269,0,8,7,8,lemon,10)
}

function canopy(m:Model) {
  // Eight broad copper leaves, each made of six gores. Radii at the ribs
  // are smaller so the profile gathers and flutes as it reaches the neck.
  const panels=['#15867f:glass','#197a78:glass','#237573:glass','#38977b:glass',
    '#178678:glass','#177c75:glass','#389a88:glass','#1b7777:glass']
  const profile:[number,number,number,string?][]=[
    [4,-160,0,teak],[158,-154,8,rose],[162,-157,8,bronze],[162,-161,8,lemon],
    [151,-163,7,copper],[112,-173,2,sea],[103,-174,0,verdigris],
    [103,-178,0,gold],[103,-182,0,bronze],[110,-194,9],[108,-208,12],
    [99,-221,12],[82,-233,11],[60,-243,8],[40,-251,5],[21,-259,2],[13,-266,0,gold],
  ]
  const point=(i:number,j:number):Pt=>{
    const [r,y,lift]=profile[j],t=tau*i/48+tau/16
    const s=Math.sin(Math.PI*(i%6)/6)
    const rad=r+lift*s
    return [Math.sin(t)*rad,y+(j<5?s*6:0),-Math.cos(t)*rad]
  }
  for(let i=0;i<48;i++){
    for(let j=1;j<profile.length;j++){
      const a=point(i,j-1),b=point(i,j)
      const glaze=i%6===0||i%6===5?verdigris:panels[Math.floor(i/6)]
      m.quad(a,point(i+1,j-1),point(i+1,j),b,profile[j][3]??glaze)
    }
    if(i%6===0){
      m.group(0,0,0,-tau*i/48-tau/16,()=>{
        stay(m)
        lace(m)
      })
      const [x,y,z]=point(i,1)
      m.rod([x,y,z],[x,y+11,z],1,gold,5)
      m.rod([x,y+10,z],[x,y+18,z],2.4,gold,7,5)
      m.ball(x,y+19,z,2,2.4,2,cedar,6)
    }
  }
  crown(m)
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
