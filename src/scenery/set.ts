import 'pixi.js/filters'
import { BlurFilter, Container, MeshPlane, Rectangle, Sprite, Texture } from 'pixi.js'
import type { Frame, Part, Point } from '../types'
import { Reflection } from './reflection'

type Corner=readonly [number,number,number]
type Surface=(cx:number,cy:number,zoom:number)=>void
function painted(canvas:HTMLCanvasElement){
  const texture=Texture.from(canvas)
  texture.source.autoGenerateMipmaps=true
  texture.source.style.mipmapFilter='linear'
  return texture
}

// The play surface is z=0. A camera dolly keeps that plane locked to the editor.
// Reproject only when the camera moves. Cutouts parallel to the play area batch
// as sprites, and receding walls are subdivided along their depth gradient.
export class SetBuilder {
  private surfaces:Surface[]=[]
  private lastX=NaN
  private lastY=NaN
  private lastZoom=NaN
  private lens?:BlurFilter
  private focusing=false
  constructor(private parent:Container){}
  private mirrors:Reflection[]=[]
  private eye={x:600,y:300}
  tiles(court:boolean){
    this.mirrors.push(this.parent.addChild(new Reflection(court)))
  }
  light(parts:Part[],frame:Frame|undefined,follow:boolean){
    for(const layer of this.mirrors)layer.sync(parts,frame,this.eye,this.lastZoom,follow)
  }
  // One half-resolution focus pull on the scenery. Platforms, moving parts and
  // guide marks stay sharp. Stop the two filter passes as soon as focus settles.
  focus(radius:number){
    if(radius<.2){
      if(this.focusing)this.parent.filters=null
      this.focusing=false
      return
    }
    if(!this.lens){
      this.lens=new BlurFilter({strength:4,quality:1,kernelSize:9,resolution:.65})
      this.lens.repeatEdgePixels=true
      this.parent.filterArea=new Rectangle(0,0,1200,600)
    }
    this.lens.strength=radius
    if(!this.focusing)this.parent.filters=this.lens
    this.focusing=true
  }
  destroy(){
    this.focus(0)
    this.lens?.destroy()
  }
  face(canvas:HTMLCanvasElement,x:number,y:number,z:number,w:number,h:number,alpha=1){
    const s=this.parent.addChild(new Sprite(painted(canvas)))
    s.alpha=alpha
    this.surfaces.push((cx,cy,zoom)=>{
      const k=800/(800+z*zoom)
      s.position.set(cx+(x-cx)*k,cy+(y-cy)*k)
      s.scale.set(w*k/s.texture.width,h*k/s.texture.height)
    })
  }
  quad(canvas:HTMLCanvasElement,a:Corner,b:Corner,c:Corner,d:Corner,alpha=1){
    const nx=4+Math.min(24,Math.ceil(Math.max(Math.abs(a[2]-b[2]),Math.abs(c[2]-d[2]))/36))
    const ny=4+Math.min(24,Math.ceil(Math.max(Math.abs(a[2]-d[2]),Math.abs(b[2]-c[2]))/36))
    const mesh=this.parent.addChild(new MeshPlane({texture:painted(canvas),verticesX:nx,verticesY:ny}))
    mesh.alpha=alpha
    const buffer=mesh.geometry.getBuffer('aPosition')
    const grid=new Float32Array(nx*ny*3)
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const u=i/(nx-1),v=j/(ny-1)
      for(let k=0;k<3;k++){
        grid[3*(i+j*nx)+k]=(a[k]*(1-u)+b[k]*u)*(1-v)+(d[k]*(1-u)+c[k]*u)*v
      }
    }
    this.surfaces.push((cx,cy,zoom)=>{
      const points=buffer.data as Float32Array
      for(let i=0,j=0;i<grid.length;i+=3,j+=2){
        const k=800/(800+grid[i+2]*zoom)
        points[j]=cx+(grid[i]-cx)*k
        points[j+1]=cy+(grid[i+1]-cy)*k
      }
      buffer.update()
    })
  }
  camera(offset:Point,zoom:number,shift=0,rise=0){
    const x=(600-offset.x)/zoom+shift,y=(300-offset.y)/zoom-rise
    if(Math.abs(this.lastX-x)+Math.abs(this.lastY-y)+1000*Math.abs(this.lastZoom-zoom)<.02)return
    this.lastX=x;this.lastY=y;this.lastZoom=zoom
    this.eye.x=x;this.eye.y=y
    for(const draw of this.surfaces)draw(x,y,zoom)
  }
}
