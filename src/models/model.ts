import { BACKDROP } from '../solidLook'
/** World units are board pixels on z=0. Positive z runs into the set. */
export type P=readonly [number,number,number]
const materials=['paper','wood','tin','brass','glass','cloth','lamp','brick','latex','stucco','tile']
const origin:P=[0,0,0]
export const stride=12
const unit=(x:number,y:number,z:number):P=>{
  const k=1/(Math.hypot(x,y,z)||1)
  return [x*k,y*k,z*k]
}
export class Model {
  data=new Float32Array(stride*32768)
  size=0
  actorStart=0
  // Where the scenery ends and the board begins (set by recede).
  sceneryEnd=0
  // Apply once to scenery before the board, platforms and actors are built.
  // tint warms the scenery for the puzzle's time of day (round eight); 1,1,1 is the round-seven look.
  recede(tint:readonly number[]=[1,1,1]){
    this.sceneryEnd=this.size
    const haze=[BACKDROP.haze>>16&255,BACKDROP.haze>>8&255,BACKDROP.haze&255].map(c=>c/255)
    for(let i=3;i<this.size;i+=stride){
      const grey=.21*this.data[i]+.72*this.data[i+1]+.07*this.data[i+2]
      for(let channel=i;channel<i+3;channel++){
        const flat=BACKDROP.light*((1-BACKDROP.grey)*this.data[channel]+BACKDROP.grey*grey)*tint[channel-i]
        this.data[channel]=(1-BACKDROP.veil)*flat+BACKDROP.veil*haze[channel-i]
      }
    }
  }
  readonly parts=new Map<string,[number,number]>()
  part(name:string,fn:()=>void){
    const start=this.size/stride
    fn()
    this.parts.set(name,[start,this.size/stride-start])
  }
  sheet=document.createElement('canvas')
  private labels=0
  private matrix=new DOMMatrix()
  private pigments=new Map<string,number[]>()
  private pivot:P=origin
  private speed=0
  private at(x:number,y:number,z:number):P {
    const a=this.matrix
    return [a.m11*x+a.m21*y+a.m31*z+a.m41,a.m12*x+a.m22*y+a.m32*z+a.m42,a.m13*x+a.m23*y+a.m33*z+a.m43]
  }
  group(x:number,y:number,z:number,ry:number,fn:()=>void,rz=0,rx=0,scale=1){
    const old=this.matrix, deg=180/Math.PI
    this.matrix=old.translate(x,y,z)
    if(ry) this.matrix.rotateAxisAngleSelf(0,1,0,ry*deg)
    if(rz) this.matrix.rotateAxisAngleSelf(0,0,1,rz*deg)
    if(rx) this.matrix.rotateAxisAngleSelf(1,0,0,rx*deg)
    if(scale!==1) this.matrix.scaleSelf(scale,scale,scale)
    fn()
    this.matrix=old
  }
  spin(x:number,y:number,z:number,speed:number,fn:()=>void){
    this.pivot=this.at(x,y,z)
    this.speed=speed
    fn()
    // A still vertex ignores the pivot; clearing it keeps later geometry independent of earlier spinners.
    this.speed=0
    this.pivot=origin
  }
  private pigment(color:string){
    const known=this.pigments.get(color)
    if(known) return known
    const [hex,finish]=color.split(':'), bits=parseInt(hex.slice(1),16)
    const dye=[(bits>>16)/255,((bits>>8)&255)/255,(bits&255)/255, Math.max(0,materials.indexOf(finish))]
    this.pigments.set(color,dye)
    return dye
  }
  private point(p:P,c:number[],u=-1,v=-1){
    let i=this.size
    if(i+stride>this.data.length){
      const big=new Float32Array(this.data.length*2)
      big.set(this.data)
      this.data=big
    }
    const f=this.data
    f[i++]=p[0]; f[i++]=p[1]; f[i++]=p[2]
    f[i++]=c[0]; f[i++]=c[1]; f[i++]=c[2]; f[i++]=c[3]
    f[i++]=u; f[i++]=v
    f[i++]=this.pivot[0]; f[i++]=this.pivot[1]; f[i++]=this.speed
    this.size=i
  }
  private face(a:P,b:P,c:P,d:P,t:number[]){
    this.point(a,t); this.point(b,t); this.point(c,t)
    this.point(a,t); this.point(c,t); this.point(d,t)
  }
  tri(a:P,b:P,c:P,color:string){
    const t=this.pigment(color)
    this.point(this.at(...a),t);this.point(this.at(...b),t);this.point(this.at(...c),t)
  }
  quad(a:P,b:P,c:P,d:P,color:string){
    this.face(this.at(...a),this.at(...b),this.at(...c),this.at(...d),this.pigment(color))
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:string,ry=0,rz=0,rx=0){
    if(ry||rz||rx) {
      this.group(x,y,z,ry,()=>this.box(0,0,0,w,h,d,color),rz,rx)
      return
    }
    const l=x-w/2,r=x+w/2,b=y+h/2,t=y-h/2,f=z-d/2,k=z+d/2, ink=this.pigment(color)
    const a=this.at(l,t,f),e=this.at(r,t,f),i=this.at(r,b,f),o=this.at(l,b,f)
    const A=this.at(l,t,k),E=this.at(r,t,k),I=this.at(r,b,k),O=this.at(l,b,k)
    this.face(a,e,i,o,ink); this.face(A,E,I,O,ink)
    this.face(a,A,O,o,ink); this.face(e,E,I,i,ink)
    this.face(a,A,E,e,ink); this.face(o,O,I,i,ink)
  }
  rod(a:P,b:P,r:number,color:string,sides=8,endRadius=r){
    const [x,y,z]=unit(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const U=Math.abs(z)>.95?unit(0,z,-y):unit(y,-x,0)
    const V=[y*U[2]-z*U[1],z*U[0]-x*U[2],x*U[1]-y*U[0]]
    const t=this.pigment(color),start=this.at(...a),end=this.at(...b)
    let l=start,h=end
    for(let i=0;i<=sides;i++){
      const c=Math.cos(2*Math.PI*i/sides),s=Math.sin(2*Math.PI*i/sides)
      const dx=c*U[0]+s*V[0],dy=c*U[1]+s*V[1],dz=c*U[2]+s*V[2]
      const L=this.at(a[0]+r*dx,a[1]+r*dy,a[2]+r*dz)
      const H=this.at(b[0]+endRadius*dx,b[1]+endRadius*dy,b[2]+endRadius*dz)
      if(i){
        this.face(l,L,H,h,t)
        this.point(start,t); this.point(L,t); this.point(l,t)
        this.point(end,t); this.point(H,t); this.point(h,t)
      }
      l=L;h=H
    }
  }
  ball(x:number,y:number,z:number,rx:number,ry:number,rz:number,color:string,n=8){
    const steps=Math.ceil(n*.65),t=this.pigment(color)
    let prev:P[]=[]
    for(let j=0;j<=steps;j++){
      const theta=Math.PI*j/steps, s=Math.sin(theta),Y=y+ry*Math.cos(theta)
      const ring:P[]=[]
      for(let i=0;i<n;i++){
        const a=2*Math.PI*i/n
        ring.push(this.at(x+rx*s*Math.cos(a),Y,z+rz*s*Math.sin(a)))
      }
      if(j)for(let i=0;i<n;i++){
        const k=(i+1)%n
        this.face(prev[i],ring[i],ring[k],prev[k],t)
      }
      prev=ring
    }
  }
  sign(text:string,x:number,y:number,z:number,w:number,h:number,ink:string,paper:string,ry=0){
    if(!this.labels) this.sheet.width=this.sheet.height=2048
    const i=this.labels++%64,sx=i%4*512,sy=Math.floor(i/4)*128
    const ctx=this.sheet.getContext('2d')!
    ctx.fillStyle=paper.split(':')[0];ctx.fillRect(sx,sy,512,128)
    ctx.save()
    ctx.translate(sx+256,sy+64)
    ctx.textAlign='center'
    ctx.font='900 86px "Nirmala UI", "Arial Black", sans-serif'
    const metrics=ctx.measureText(text)
    ctx.scale(Math.min(476/metrics.width,128*w/h/512*3.9),1)
    ctx.fillStyle=ctx.strokeStyle=ink.split(':')[0]
    const baseline=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2
    ctx.lineWidth=1.4;ctx.strokeText(text,0,baseline);ctx.fillText(text,0,baseline)
    ctx.restore()
    this.group(x,y,z,ry,()=>{
      const a=this.at(-w/2,-h/2,0), b=this.at(w/2,-h/2,0),c=this.at(w/2,h/2,0),d=this.at(-w/2,h/2,0)
      const l=(sx+2)/2048,r=(sx+510)/2048,t=(sy+2)/2048,k=(sy+126)/2048,col=this.pigment(paper)
      this.point(a,col,l,t); this.point(b,col,r,t);this.point(c,col,r,k)
      this.point(a,col,l,t); this.point(c,col,r,k);this.point(d,col,l,k)
    })
  }
}

