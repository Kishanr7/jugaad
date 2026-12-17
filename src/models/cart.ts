import type { Model } from './model'

type P = [number,number,number]
type Ring = [number, number, string | ((i:number)=>string)]
const { sin, cos, PI } = Math, tau = 2*PI
const red='#e93326:tin', ox='#902725:tin', brass='#f5b93f:brass', ochre='#b36327:brass'
const tyre='#302839', iron='#3f4555:tin', steel='#c5d4d2:tin', nickel='#83969e:tin'
const green='#11847c:tin', deep='#125052:tin', jade='#3dc0ac:tin'
const ivory='#ffefc8', rope='#f6c87b:cloth', ink='#2a1722'

// Each profile point carries the paint of the strip up to the next point.
function turn(m:Model, rings:Ring[], count:number, axis:'y'|'z'='y') {
  const point=(r:number,h:number,a:number):P=>axis==='y'?[r*sin(a),h,-r*cos(a)]:[r*cos(a),r*sin(a),h]
  for(let i=0;i<count;i++) {
    const a=tau*i/count, b=tau*(i+1)/count
    for(let j=1;j<rings.length;j++) {
      const [r,h,paint]=rings[j-1], [s,k]=rings[j]
      const c=typeof paint==='string'?paint:paint(i)
      const A=point(r,h,a), B=point(r,h,b), C=point(s,k,b), D=point(s,k,a)
      if(!r) m.tri(A,C,D,c)
      else if(!s) m.tri(A,B,C,c)
      else m.quad(A,B,C,D,c)
    }
  }
}

function loop(m:Model,r:number,z:number,t:number,c:string,n=36) {
  turn(m,[[r-t,z,c],[r,z-t,c],[r+t,z,c],[r,z+t,c],[r-t,z,c]],n,'z')
}

function string(m:Model,points:P[],r:number,c:string,sides=6) {
  for(let i=1;i<points.length;i++) m.rod(points[i-1],points[i],r,c,sides)
}

function lunch(m:Model) {
  // Cool shutters and the warm awning reflected down the curved steel.
  const reflection=[
    '8497a2','a5b9c2','d5e4df','ecf6e8','c7d8d2','b1c3c9','a7b8bd','96a9b1',
    '8296a5','8399a6','94a9b4','b4c5c8','cedbd7','c3d0cd','afbcba','a4b4bb',
    'a4b5bc','92a4af','93a5b0','afbcbe','d4d2bc','ddd6bd','c0bcb0','9daab2',
    '8797a3','899aa6','a1b2b7','bec9c4','a4b4b9','80929e','8799a5','9bafb7'
  ].map(c=>'#'+c+':tin')
  const wall=(i:number)=>reflection[(i+11)%64]??nickel
  m.group(-144,-96,-2,0,()=>{
    for(let i=0;i<3;i++) m.group(0,-i*42,0,0,()=>{
      turn(m,[
        [0,0,iron],[54,0,nickel],[60,-2,steel],[63,-5,nickel],[63,-7,steel],
        [62,-8,wall],[62,-29,nickel],[62,-32,iron],[62,-33,ox],
        [65,-34,red],[65,-40,'#ff6741:tin'],[64,-42,steel],[0,-42,steel]
      ],64)
    })
    turn(m,[[0,-126,steel],[64,-126,steel],[62,-129,nickel],[56,-130,steel],
      [54,-128,steel],[40,-128,nickel],[38,-130,steel],[0,-130,steel]],40)
    // Flat spring, bent carry handle with red bakelite grip, and over-centre catch.
    m.group(0,0,0,-.14,()=>{
      for(const s of [-1,1]) {
        m.box(0,-66,s*65,16,126,3,iron)
        m.box(0,-67,s*67,12,124,3,nickel)
        m.box(4,-67,s*69,2,118,1,steel)
        for(const y of [-12,-119]) m.rod([0,y,68*s],[0,y,71*s],3,brass,10)
        m.box(0,-131,s*35,16,4,66,steel)
        m.box(s*23,-133,0,15,6,18,iron)
        m.rod([s*23,-134,-10],[s*23,-134,10],5,brass,10)
      }
      string(m,[[-23,-134,0],[-22,-154,0],[-17,-159,0],[17,-159,0],[22,-154,0],[23,-134,0]],3.6,steel,10)
      m.rod([-16,-159,0],[16,-159,0],5.5,red,12)
      m.box(0,-91,-71,23,23,5,ochre)
      m.box(0,-92,-74,19,21,3,brass)
      m.box(0,-91,-76,10,6,1,ink)
      for(const y of [-102,-81]) m.rod([-12,y,-73],[12,y,-73],3,brass,10)
      m.box(0,-69,-73,12,19,5,red,0,0,-.13)
      m.rod([-7,-60,-75],[7,-60,-75],3,ox,8)
    })
  })
}

function wheel(m:Model,r:number,big:boolean) {
  const face=big?green:red, rim=big?jade:brass, shade=big?deep:ox
  const d=r*.78
  turn(m,[[d,6,tyre],[r-4,8,tyre],[r,4,tyre],[r,-4,'#403742'],[r-4,-9,tyre],
    [d,-9,rim],[d-2,-10,face],[d-6,-10,shade],[d-6,6,face],[d,6,tyre]],36,'z')
  loop(m,d-3,-10,1.3,brass)
  for(let i=0;i<32;i++) {
    const a=tau*i/32
    m.box((r-.7)*cos(a),(r-.7)*sin(a),0,2,3.7,13,tyre,0,a,.28)
  }
  const n=big?10:7
  for(let i=0;i<n;i++) m.group(0,0,0,0,()=>{
    m.rod([8,0,-4],[d-5,0,-2],big?3.7:2.6,face,6,2)
    m.rod([d-12,0,-2],[d-5,0,-2],2.3,brass,6,3.5)
    if(big) m.rod([10,0,3],[d-7,12,2],1.15,nickel,5)
  },tau*i/n+.16)
  turn(m,[[0,8,shade],[12,8,face],[13,-10,rim],[11,-13,ochre],[8,-14,brass],[0,-14,brass]],18,'z')
  m.rod([0,0,-14],[0,0,-19],7,brass,6)
  m.rod([0,0,-19],[0,0,-21],3,iron,8)
}

function chassis(m:Model) {
  const cane='#b4b74a:wood'
  for(const side of [-1,1]) {
    const z=side*39
    m.rod([-230,-83,z],[101,-83,z],8,cane,12,7)
    for(const x of [-210,-141,-63,28,89]) {
      m.rod([x-2,-83,z],[x+2,-83,z],9,'#727131:wood',12)
      m.rod([x-1,-83,z],[x+1,-83,z],9.3,'#ddd167:wood',12)
    }
    for(const x of [-230,101]) {
      const s=Math.sign(x)
      m.rod([x,-83,z],[x+s,-83,z],7,rope,12)
      m.rod([x+s,-83,z],[x+1.5*s,-83,z],4.8,'#75402c:wood',12)
    }
    for(const [x,y] of [[-168,-60],[37,-45]]) {
      for(const k of [-1,1]) m.rod([x+k*25,-85,z],[x,y,z],4.5,ochre,7)
      m.rod([x,y,0],[x,y,side*60],5,iron)
      m.group(x,y,side*59,side<0?0:PI,()=>m.spin(0,0,0,y,()=>wheel(m,-y,x<0)))
    }
  }
  for(const x of [-202,-63,68]) {
    m.rod([x,-75,-51],[x,-75,51],6,'#b39137:wood',10)
    m.rod([x,-75,-51],[x,-75,-52],4,ochre,8)
    for(const s of [-1,1]) {
      const z=s*39
      for(const k of [-1,0,1]) {
        m.rod([x-7+k*3,-90,z+6],[x-6+k*3,-74,z-9],1.6,rope)
        m.rod([x+6+k*3,-90,z-6],[x+7+k*3,-74,z+9],1.6,rope)
        m.rod([x-9+k*3,-89,z-5],[x+7+k*3,-70,z-5],1.45,rope)
      }
    }
  }
  for(const z of [-32,0,32]) m.box(-75,-93,z,266,6,31,'#b46530:wood')
  for(const x of [-63,68]) for(const s of [-1,1]) for(const k of [-1.45,1.45]) {
    const y=x<0?-96:-91, u=x-8*s+k, v=x+8*s+k
    string(m,[[u,y,-35],[u,y,-49],[v,-74,-51],[v,-70,-40]],1.6,rope)
  }
  // A scavenged handlebar wrapped in red cloth tape.
  for(const s of [-1,1]) m.rod([72,-82,s*30],[106,-96,s*30],4,brass)
  m.rod([106,-96,-41],[106,-96,41],4.5,red)
  for(const z of [-41,41]) m.ball(106,-96,z,5,5,4,brass)
}

// Pressed blades. One edge rolls forward out of the plane of the rotor.
function blade(m:Model) {
  const strips:P[]=[[7,-7,6],[17,-11,13],[30,-15,22],[48,-17,33],[55,-15,35],
    [60,-10,30],[64,-3,22],[66,3,14],[66.5,7,9]]
  const point=([r,l,h]:P,t:number):P=>[r,l+(h-l)*t,6*t*t+3*t-5 + r*.03]
  for(let i=1;i<strips.length;i++) for(let j=0;j<4;j++) {
    const a=strips[i-1], b=strips[i], u=j/4, v=(j+1)/4
    m.quad(point(a,u),point(b,u),point(b,v),point(a,v),j===0?'#fd6133:tin':red)
  }
}

function fan(m:Model) {
  const enamel='#85c8bd:tin'
  m.group(13,-96,6,0,()=>{
    turn(m,[[0,0,deep],[36,0,deep],[36,-4,green],[32,-8,jade],[25,-11,green],[0,-12,green]],24)
    for(let i=-1;i<=1;i++) m.rod([i*9,-8,-22],[i*9,-14,-22],3.8,i===1?red:ivory,8)
    m.rod([0,-9,9],[0,-82,34],13,green,12,9)
    m.rod([0,-68,29],[0,-77,32],11.5,brass,12)
    m.rod([-19,-89,38],[19,-89,38],8,green,12)
    m.rod([17,-89,38],[22,-89,38],5,brass,8)
    m.group(0,-98,0,0,()=>{
      turn(m,[[0,64,green],[14,64,green],[22,61,green],[28,55,green],[29,49,deep],
        [29,47,jade],[29,26,deep],[31,25,green],[31,17,deep],[0,16,deep]],24,'z')
      for(let i=0;i<6;i++) m.box(28.6,-9+3.6*i,37,2,1.6,13,deep)
      m.rod([0,-26,44],[0,-36,44],3,brass,8)
      m.rod([0,-36,44],[0,-40,44],5,red,10)
      // The rear stays meet the motor behind the spinning blades.
      for(let i=0;i<10;i++) m.group(0,0,0,0,()=>{
        m.rod([28,0,21],[73,0,10],1.55,green,6)
      },tau*i/10)
      loop(m,55,14,1.2,deep)
      m.spin(0,0,0,1.65,()=>{
        for(let j=0;j<3;j++) m.group(0,0,0,0,()=>blade(m),tau*j/3-.6)
      })
      turn(m,[[71,11,jade],[75,11,green],[76,8,green],[76,-7,jade],[74,-10,enamel],
        [71,-10,deep],[71,11,deep]],40,'z')
      loop(m,76,4,1.35,brass,40)
      loop(m,74,-10,2.7,jade,40)
      for(let i=0;i<12;i++) m.group(0,0,0,0,()=>{
        string(m,[[13,0,-26],[49,0,-22],[67,0,-16],[73,0,-9]],1.22,enamel,6)
        if(i%3===0) m.box(75,0,0,4,6,24,brass)
      },tau*i/12)
      loop(m,49,-22,1.4,green,36)
      turn(m,[[0,-18,green],[15,-18,green],[17,-26,deep],[16,-29,brass],[13,-31,green],
        [12,-30,green],[0,-30,green]],24,'z')
      m.ball(0,0,-30,8,8,4,brass,12)
    })
  })
}

function balloon(m:Model) {
  // The narrowing lower half stretches where the twine pulls on the knot.
  const latex='#f32e23:glass', lip='#cf202a:glass'
  m.group(-100,-351,-12,0,()=>{
    const rings:Ring[]=[]
    const cubic=(t:number,a:number,b:number,c:number,d:number)=>{
      const u=1-t
      return a*u*u*u+3*b*u*u*t+3*c*u*t*t+d*t*t*t
    }
    for(let i=0;i<22;i++) {
      const t=i/22
      rings.push([cubic(t,0,34,54,54),cubic(t,-59,-59,-38,-9),latex])
    }
    for(let i=0;i<14;i++) {
      const t=i/14
      rings.push([cubic(t,54,54,20,4),cubic(t,-9,23,62,68),latex])
    }
    rings.push([4,68,lip],[3,72,lip],[8,79,latex],[0,78,latex])
    turn(m,rings,72)
    m.rod([0,68,0],[0,72,0],4.1,rope,12)
    m.rod([0,78,0],[0,80,0],8.5,lip,12)
  },.29)
  string(m,[[-120,-284,-12],[-132,-274,-9],[-150,-259,-3],[-155,-255,-4]],1.35,rope)
  for(let i=0;i<3;i++) m.rod([-160+i*3,-255,-4],[-157+i*3,-255,-3.6],6.4,rope,10)
  string(m,[[-155,-255,-8],[-152,-249,-12],[-154,-241,-16]],1.25,rope)
  string(m,[[-155,-255,-8],[-163,-260,-12],[-169,-257,-11],[-165,-253,-9],[-155,-255,-8]],1.2,rope)
}

const fleece='#ffeac3:cloth', spot='#a84b25:cloth', blush='#f68a65:cloth', hoof='#543237:wood'

// Round, uneven pieces of felt following the curve of the stuffed body.
function patch(m:Model,[x,y,z]:P,u:number,v:number,w:number,h:number,c=spot) {
  const p=(a:number,r:number):P=>{
    const scallop=1+.085*sin(3*a)+.062*cos(5*a)
    const lon=u+w*cos(a)*scallop*r, lat=v+h*sin(a)*scallop*r
    return [x*sin(lon)*cos(lat),y*sin(lat),-z*cos(lon)*cos(lat)]
  }
  for(let i=0;i<20;i++) {
    const a=i*tau/20, b=(i+1)*tau/20
    m.tri(p(a,0),p(a,.5),p(b,.5),c)
    m.quad(p(a,.5),p(a,1),p(b,1),p(b,.5),c)
  }
}

function ear(m:Model,s:number) {
  m.group(s*24,-13,1,0,()=>{
    m.ball(17*s,0,1,21,10,6,fleece,14)
    m.ball(19*s,1,-2,16,6,4,blush,12)
  },s*.42)
}

function horn(m:Model,s:number) {
  const path:P[]=[[13*s,-24,4],[16*s,-35,8],[18*s,-43,14],[20*s,-49,22],[23*s,-51,30]]
  for(let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i], r=10-i*2
    m.rod(a,b,r,i===4?hoof:'#794333:wood',10,r-1.7)
    if(i<4) m.rod(a,[a[0],a[1]-2,a[2]+1],r+.4,'#cb874b:wood',10,r)
  }
}

function face(m:Model) {
  // A slight cock of the head lets the back ear peek out past the fan.
  m.group(143,-145,-9,.48,()=>{
    m.ball(0,0,0,34,34,30,fleece,22)
    patch(m,[35,35,31],.52,-.14,.45,.51)
    for(const s of [-1,1]) {
      horn(m,s)
      ear(m,s)
      m.group(15*s,-5,-26,-s*.37,()=>{
        m.ball(0,0,0,6.2,8,4,ink+':glass',14)
        m.ball(-1.7,-3,-3.5,2,2,1,'#fff6dd:lamp',8)
        m.ball(2,2,-3.7,.85,.9,.6,ivory,6)
        m.rod([-4,-12,3],[4,-13+s*2,3.5],1.6,hoof,8,1.85)
        m.ball(s*6,11,2,5,3.2,2.2,blush,10)
      })
    }
    // Little crest of wool, with a tuft left sticking up.
    for(const x of [-8,0,8]) m.ball(x,-30,-12,7,6,8,ivory,10)
    m.rod([-3,-30,-13],[4,-40,-11],6,ivory,8,.8)
    m.rod([0,23,-17],[4,43,-13],10,fleece,10,.6)
    m.rod([4,24,-13],[11,39,-8],7,fleece,8,.4)
    m.ball(0,14,-25,22,15,18,'#ffd7a2:cloth',18)
    m.ball(0,9,-39,14,8,6,'#ed8860:cloth',14)
    for(const s of [-1,1]) m.ball(s*6,9,-44,2.2,2.8,1.2,hoof,8)
    string(m,[[-8,19,-41],[-5,22,-40],[1,23,-39.4],[7,22,-39.5],[11,19,-39],[13,15,-39]],1.35,hoof)
    m.ball(13,15,-39,1.6,1.6,1.6,hoof)
  },.12,-.04)
}

function goat(m:Model) {
  // Two rollers set on separate stub axles. The back foot is mid-stride.
  for(const s of [-1,1]) {
    const x=200-18*s, z=s*17
    m.rod([197-8*s,-57,z],[x,-22,z],10.5,fleece,10,7)
    m.rod([x,-28,z],[x,-13,z],7,hoof,10,9)
    m.rod([x,-14,z],[x,-14,z+s*13],4,iron)
    m.group(x,-14,z+9*s,s<0?0:PI,()=>{
      turn(m,[[0,5,ox],[12,5,ox],[14,3,red],[14,-3,red],[12,-5,'#ee4829:wood'],
        [9,-5,brass],[7,-5.7,ochre],[0,-5.7,ochre]],16,'z')
      m.rod([0,0,-5],[0,0,-8],4,brass,6)
      m.rod([-2,-1,-8],[2,1,-8],.7,ink,4)
    })
  }
  m.group(229,-75,3,0,()=>{
    m.ball(0,0,0,17,7,7,fleece,12)
    m.ball(8,-1,0,10,6.4,7,spot,10)
  },-.95)
  m.group(178,-72,0,0,()=>{
    m.ball(0,0,0,51,33,32,fleece,22)
    const size:P=[52.3,34,33]
    patch(m,size,.77,-.52,.55,.57)
    patch(m,size,-.02,.17,.28,.39)
    patch(m,size,.54,.4,.12,.17)
  },.42)
  m.rod([156,-89,0],[137,-135,-6],23,fleece,14,19)
  m.rod([151,-100,-1],[146,-111,-3],25,red,18,24)
  for(const s of [-1,1]) {
    const z=21*s
    m.rod([153,-83,z],[133,-83,z+6*s],10.5,fleece,10,7.8)
    m.ball(133,-83,z+6*s,8,8,8,fleece,10)
    m.rod([133,-83,z+6*s],[116,-94,z+8*s],7.8,fleece,10,6)
    m.rod([122,-90,z+8*s],[109,-98,z+9*s],7,hoof,10,9)
  }
  m.rod([146,-104,-25],[142,-93,-33],2.6,brass)
  m.group(142,-92,-35,0,()=>{
    turn(m,[[0,-4,brass],[4,-4,brass],[7,-1,brass],[8,6,brass],[11,10,ochre],
      [11,12,hoof],[0,12,hoof]],14)
    m.ball(0,13,0,3,4,3,ochre)
  },.21)
  face(m)
}

export function buildCart(m:Model) {
  chassis(m)
  lunch(m)
  fan(m)
  balloon(m)
  goat(m)
}
