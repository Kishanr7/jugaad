// Just enough of DOMMatrix and a 2D canvas for the diorama builders to run under Node.
// Matrices are column-vector 4x4: a point p maps to M·p, and DOMMatrix's mCR is M[R][C].
type M4=number[][]
const mul=(a:M4,b:M4)=>a.map((row)=>[0,1,2,3].map(c=>row.reduce((s,v,k)=>s+v*b[k][c],0)))
const eye=():M4=>[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]
class FakeMatrix {
  constructor(public m:M4=eye()){}
  private get(r:number,c:number){return this.m[r][c]}
  get m11(){return this.get(0,0)} get m12(){return this.get(1,0)} get m13(){return this.get(2,0)}
  get m21(){return this.get(0,1)} get m22(){return this.get(1,1)} get m23(){return this.get(2,1)}
  get m31(){return this.get(0,2)} get m32(){return this.get(1,2)} get m33(){return this.get(2,2)}
  get m41(){return this.get(0,3)} get m42(){return this.get(1,3)} get m43(){return this.get(2,3)}
  translate(x=0,y=0,z=0){return new FakeMatrix(mul(this.m,[[1,0,0,x],[0,1,0,y],[0,0,1,z],[0,0,0,1]]))}
  rotateAxisAngleSelf(x:number,y:number,z:number,deg:number){
    const n=Math.hypot(x,y,z),[u,v,w]=[x/n,y/n,z/n],a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),t=1-c
    this.m=mul(this.m,[
      [c+u*u*t,u*v*t-w*s,u*w*t+v*s,0],
      [v*u*t+w*s,c+v*v*t,v*w*t-u*s,0],
      [w*u*t-v*s,w*v*t+u*s,c+w*w*t,0],
      [0,0,0,1]])
    return this
  }
  scaleSelf(k:number){this.m=mul(this.m,[[k,0,0,0],[0,k,0,0],[0,0,k,0],[0,0,0,1]]);return this}
}
const context=new Proxy({},{get:(_,key)=>key==='measureText'
  ?()=>({width:200,actualBoundingBoxAscent:60,actualBoundingBoxDescent:10})
  :()=>{}, set:()=>true})
export function installFakeDom(){
  const g=globalThis as Record<string,unknown>
  g.DOMMatrix??=FakeMatrix
  g.document??={createElement:()=>({width:0,height:0,getContext:()=>context})}
}
