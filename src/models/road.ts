import type { Model, P } from './model'

const {sin,cos,PI}=Math
const steel='#c2d4d1:tin',iron='#394850:tin',alloy='#899ca6:tin'
const brass='#f6b74a:brass',ochre='#b16a26:brass',ink='#281c25'
const jade='#27887d:tin',mint='#73c4a7:tin',deep='#14494e:tin'
const cream='#fff0c6:wood',chestnut='#b65c2d:wood',red='#cd3323:tin'

// A folded sheet with rolled corners and a bevel catching the light.
function panel(m:Model,x:number,y:number,z:number,w:number,h:number,r:number,depth:number,face:string,trim:string) {
  const p=(i:number,k:number):P=>{
    const a=(Math.floor(i/4)+i%4/3)*PI/2
    const sx=cos((Math.floor(i/4)+.5)*PI/2)>0?1:-1
    const sy=sin((Math.floor(i/4)+.5)*PI/2)>0?1:-1
    return [x+sx*(w/2-r)+(r-k)*cos(a),y+sy*(h/2-r)+(r-k)*sin(a),z-(k?depth:0)]
  }
  const b=Math.min(1.25,r*.62)
  for(let i=0;i<16;i++) {
    const j=(i+1)%16
    m.quad(p(i,0),p(j,0),p(j,b),p(i,b),trim)
    m.tri([x,y,z-depth],p(i,b),p(j,b),face)
  }
}

function disk(m:Model,x:number,y:number,z:number,r:number,d:number,color:string,n=12) {
  m.rod([x,y,z],[x,y,z-d],r,color,n)
}

function screw(m:Model,x:number,y:number,z:number,r:number) {
  disk(m,x,y,z,r,1.2,brass)
  m.box(x,y,z-1.35,r*1.36,r*.28,.5,ochre,0,-.64)
}

function postcard(m:Model) {
  m.group(23,-41,-17,0,()=>{
    m.box(0,0,0,22,25,1,'#fff4d5')
    m.box(0,-1,-.63,18,19,.5,'#9cd5c8')
    disk(m,4,-6,-1,3.25,.35,'#ec542e')
    m.tri([-9,8,-1.2],[-2,-7,-1.2],[7,8,-1.2],'#175b53')
    m.tri([-1,8,-1.4],[5,-2,-1.4],[9,8,-1.4],'#328778')
    m.tri([-4,-3,-1.46],[-2,-7,-1.46],[.5,-3,-1.46],'#fff6d4')
    m.box(0,-12,-1.3,10,4,.6,'#d9b276',0,-.13)
  },.155)
}

function almirah(m:Model) {
  // The dark reveal is a real gap behind the two pressed-steel doors.
  m.box(0,-4,2,94,134,30,deep)
  m.box(0,-4,0,97,131,25,'#22686b:tin')
  m.box(0,-71,0,98,6,33,mint)
  m.box(0,-68,0,97,2,32,steel)
  m.box(0,63.5,0,97,5,32,deep)
  for(const s of [-1,1]) {
    m.box(34*s,70,0,14,8,23,iron)
    m.box(34*s,67,0,15,2,25,alloy)
    panel(m,22.7*s,-3,-13,43.9,128,3,2.3,jade,mint)
    m.box(46*s,-4,-13,3,132,5,'#21665f:tin')
    m.box(47*s,-5,0,2,119,18,'#256464:tin')
    for(const y of [-51,40]) {
      m.box(44*s,y,-16,5,11,1.5,ochre)
      m.rod([46*s,y-6,-17],[46*s,y+6,-17],1.6,brass)
      m.rod([46*s,y-1,-17],[46*s,y+1,-17],1.75,steel)
    }
    for(const y of [-12,3])disk(m,6*s,y,-15.5,2.7,4,ochre,8)
    m.rod([6*s,-14,-20],[6*s,5,-20],2.3,brass,10)
  }
  // Slim mirror with a chrome rebate and two streaks of sky in the glass.
  panel(m,-24,-5,-15.4,27,99,7,2,iron,alloy)
  panel(m,-24,-5,-17.4,23,94,5,1,'#8bb1b7:glass',steel)
  for(const [y,d] of [[-25,11],[-10,2],[15,9]]) {
    m.quad([-34,y,-18.7],[-14,y-19,-18.7],[-14,y-19+d,-18.7],[-34,y+d,-18.7],'#d9eee6:glass')
  }
  for(const y of [24,31,38]) {
    m.box(26,y,-15.7,17,3.1,1,'#12393c')
    m.box(26,y-1.8,-16.3,17,1.1,2,mint,0,0,.32)
  }
  postcard(m)
  disk(m,5,13,-15.5,6,1.7,deep)
  disk(m,5,13,-17,4.7,2,brass)
  disk(m,5,13,-19,2,1,ink)
  m.group(5,13,-21,0,()=>{
    m.rod([0,0,0],[0,17,0],1.5,brass,6)
    m.box(2,16,0,5,3,3,brass)
    m.box(2,12,0,4,2,3,brass)
    disk(m,0,0,1,3.2,2,ochre)
  },-.12)
}

function tyre(m:Model) {
  const rings:[number,number,string][]=[
    [0,6,iron],[27,6,'#292331'],[33,4,'#2c2831'],[35,1,'#36343d'],
    [35,-12,'#3e3944'],[33,-16,'#4a4350'],[29,-18,'#3b3442'],
    [23,-17,'#211e29'],[21,-16,alloy],[21,-19,steel],[19,-20,alloy],
    [17,-17,'#a9b9b8:tin'],[10,-17,steel],[8,-21,iron],[0,-21,iron]]
  const p=(a:number,r:number,z:number):P=>[cos(a)*r,sin(a)*r,z]
  for(let i=0;i<36;i++) {
    const a=i*PI/18,b=(i+1)*PI/18
    for(let k=1;k<rings.length;k++) {
      const [r,z,color]=rings[k-1],[s,h]=rings[k]
      m.quad(p(a,r,z),p(b,r,z),p(b,s,h),p(a,s,h),color)
    }
    if(i%2)continue
    // Raised, angled lugs wrap the shoulder of the tyre.
    const tread=[[.19,28,-18.6],[.08,33.5,-16.8],[0,36,-12],[.08,36,2]]
    for(let j=1;j<tread.length;j++) {
      const [f,r,z]=tread[j-1],[g,s,h]=tread[j]
      m.quad(p(a+f,r,z),p(a+f+.225,r,z),p(a+g+.225,s,h),p(a+g,s,h),'#423d47')
      m.quad(p(a+f,r,z),p(a+g,s,h),p(a+g,s-1,h+1),p(a+f,r-1,z+1),'#211e28')
    }
  }
  for(let i=0;i<5;i++) {
    const a=i*PI*.4,x=13*sin(a),y=-13*cos(a)
    disk(m,x,y,-17,3.45,1,steel,9)
    disk(m,x,y,-18,2.8,.5,'#2a2934',9)
  }
  disk(m,0,0,-21,7,1.5,brass,16)
  disk(m,0,0,-22,5.5,1.3,jade,12)
  disk(m,0,0,-23,3.3,1.5,iron,6)
}

function plank(m:Model) {
  // The axle sits behind the hub. A bent leaf spring and saddle hang below.
  m.box(0,0,10,180,21.7,21,'#ae5c26:wood')
  panel(m,0,0,-.9,179,21,3,2,'#da8a3c:wood','#f6b959:wood')
  m.box(0,-9,-2,174,1.5,3,'#f9bf67:wood')
  m.box(0,9,-2,174,1.6,3,'#904724:wood')
  for(const [x,y,l] of [[-39,-5,38],[-13,5,45],[39,-3,32],[44,4,21]]) {
    m.tri([x-l/2,y,-3.1],[x+2,y-1.2,-3.1],[x+l/2,y,-3.1],'#ac602a:wood')
  }
  m.ball(-33,1,-3,6,2.9,.5,'#91441d:wood')
  m.ball(-33,1,-3.45,3,1.35,.45,'#dfa354:wood')
  screw(m,0,0,-3,6)
  for(const k of [-1,1]) {
    m.box(k*39,12,8,7,5,12,ochre)
    for(let i=0;i<4;i++) {
      const p=(j:number):P=>[k*j*9.75,20-j*j*.42,6]
      m.rod(p(i),p(i+1),2.25,alloy,5)
    }
  }
  m.box(0,20,6,10,7,13,red)
  m.box(0,20,-1,4,7,2,brass)
}

function goat(m:Model) {
  // Turned toy on a pull-along platform. The paired horns and long ears
  // follow the same right-facing silhouette as the little painted goat.
  panel(m,0,26,-11,94,10,4,3,jade,mint)
  m.box(0,25,1,91,8,24,deep)
  m.box(0,21,0,92,3,26,'#f3c377:wood')
  for(const side of [-1,1]) {
    const x=side*30
    disk(m,x,33,9,7,21,iron)
    disk(m,x,33,-12,5.4,3,'#d55928:wood')
    screw(m,x,33,-15,2.85)
    for(const z of [-6,6]) {
      const u=side*15-12
      m.rod([u,5,z],[u+side*3,19,z],4.8,cream,8,3.6)
      m.rod([u+side*3,16,z],[u+side*3,20,z],4,ink,7)
    }
  }
  m.rod([41,21,0],[41,1,0],2.25,brass)
  m.rod([41,1,0],[46,1,0],2.25,brass)
  m.box(46,6,0,4,12,13,'#643a2d:wood')
  m.group(-36,-6,0,0,()=>m.ball(0,0,0,5,11,5,'#e1a362:wood',9),-.67)
  m.ball(-12,5,0,28,14,14,cream,16)
  m.group(-26,0,-10,0,()=>m.ball(0,0,0,9,5,3,chestnut,10),-.54)
  m.ball(-4,6,-13,6,7,2.2,chestnut,10)
  m.rod([3,3,0],[14,-13,0],13,cream,12,11)
  m.rod([8,-3,0],[11,-7,0],13.4,red,12,13)
  m.rod([8,1,-12],[7,6,-14],1.3,ochre,6)
  m.ball(7,7,-14,5,6,3,brass,10)
  m.group(20,-12,0,-.12,()=>{
    for(const z of [-7,7]) {
      const x=z<0?-5:4
      m.rod([x,-9,z],[x-2,-18,z],4.4,'#794329:wood',9,3.2)
      m.rod([x-2,-18,z],[x-6,-26,z],3.3,'#aa6931:wood',9,.9)
      m.rod([x-1,-15,z],[x-2,-17,z],4,'#deac61:wood',9,3.7)
    }
    m.ball(0,0,0,15,14,13,cream,16)
    m.ball(9,6,0,14,10,11,cream,14)
    m.ball(15,5,-2,9,7.7,10,'#e9a167:wood',12)
    m.rod([9,12,0],[11,23,0],5.7,cream,9,.5)
    m.group(-13,-5,-7,0,()=>{
      m.ball(-1,0,0,11,5.4,4,chestnut,12)
      m.ball(-2,.4,-3,7.5,3,1.5,'#e28c54:wood',10)
    },-.36)
    m.ball(2,-3,-12.5,3.5,4.3,1.8,ink,12)
    m.ball(2.8,-4.5,-14.1,1.05,1.12,.6,'#fff9d8',7)
    m.ball(16,4,-11.2,3.6,2.6,1.7,'#5b3525:wood',10)
    m.ball(1,4,-12.6,2.9,1.65,.8,'#f09566',9)
    m.rod([7,8,-11],[10,10,-10.6],.8,ink,5)
    m.rod([10,10,-10.6],[14,10,-10],.8,ink,5)
  },.08)
}

const pieces={
  tyre:[72,72,tyre],almirah:[98,148,almirah],plank:[180,22,plank],goat:[96,80,goat]
} as const

export function road(m:Model,kind:keyof typeof pieces,w:number,h:number):void {
  const [width,height,draw]=pieces[kind]
  m.group(0,0,0,0,()=>draw(m),0,0,Math.min(w/width,h/height))
}
