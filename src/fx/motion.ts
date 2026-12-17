import { Container, Sprite, Texture } from 'pixi.js'
import { partArt } from '../art'
import { PARTS } from '../parts'
import type { Frame, Level, Part } from '../types'
import { bake, cream, ink, sticker, teal } from './paper'

const sketches={
  breeze:'M6 26 C40 10 69 40 86 23 C96 13 80 3 77 15 M34 31 Q50 31 62 34',
  speed:'M4 20 Q58 15 90 18 L94 22 Q67 25 4 20Z',
  curl:'M4 22 C25 0 34 38 53 22 S76 9 92 16',
}
type Line=keyof typeof sketches
const textures=new Map<Line,Texture>()
function lineArt(line:Line){
  const saved=textures.get(line)
  if(saved) return saved
  const t=bake(100,44,c=>{
    const p=new Path2D(sketches[line])
    c.strokeStyle=line==='breeze'?teal:ink
    c.globalAlpha=line==='curl'?.16:.54
    c.lineWidth=8;c.stroke(p)
    c.strokeStyle=line==='breeze'?'#dbffff':cream
    c.globalAlpha=1;c.lineWidth=5;c.stroke(p)
    if(line==='speed'){c.fillStyle='#ffb725';c.fill(p)}
  })
  textures.set(line,t)
  return t
}

// These strokes use the simulation clock. Pausing or scrubbing also stops the fan.
export class Motion {
  readonly layer=new Container()
  private used=0
  private max=0
  private previous?:Frame
  private fanFrames:Texture[]=[]
  private line(name:Line,x:number,y:number,angle:number,w:number,h:number,alpha:number){
    if(this.used>=this.max || alpha<=0) return
    const tex=lineArt(name)
    const s=this.layer.children[this.used++] as Sprite || sticker(this.layer,tex,w,h)
    s.texture=tex;s.visible=true;s.position.set(x,y)
    s.rotation=angle;s.width=w;s.height=h;s.alpha=alpha
  }
  sync(level:Level,parts:Part[],sprites:Map<string,Sprite>,frame:Frame|undefined,wind:boolean,low:boolean,reduced:boolean){
    this.used=0
    this.max=low?22:64
    const step=frame?.step||0
    const power=level.power || step>=(level.powerAfter??Infinity)
    const before=this.previous
    this.previous=frame
    const dt=step-(before?.step||0)
    const goal=level.goal
    if(!reduced && goal && frame && before && dt>0 && dt<=5){
      const a=before.poses[goal.target],b=frame.poses[goal.target]
      if(a && b){
        const dx=b.x-a.x,dy=b.y-a.y
        const speed=Math.hypot(dx,dy)/dt
        if(speed>3){
          const angle=Math.atan2(dy,dx),c=Math.cos(angle),s=Math.sin(angle)
          const strength=Math.min(1,(speed-3)/6)
          const w=32+strength*75
          const {w:width,h:height}=PARTS[parts.find(p=>p.id===goal.target)!.kind]
          const size=Math.min(35,(width+height)/5)
          for(let i=-1;i<=1;i++){
            const along=size+w*(i===0?.47:.28),side=i*size*.72
            this.line('speed',b.x-c*along-s*side,b.y-s*along+c*side,angle,w*(i===0?1:.65),i===0?21:14,strength)
          }
        }
      }
    }
    const t=reduced?0:step
    if(wind){
      const n=low?3:7
      for(let i=0;i<n;i++){
        const f=(t/165+i*.381966)%1
        this.line('breeze',f*1350-75,48+i*507/n,0,126,43,.68*Math.sin(f*Math.PI))
      }
    }
    for(const p of parts){
      if(p.kind!=='fan' && p.kind!=='cooker' && p.kind!=='chai' && p.kind!=='stove') continue
      const s=sprites.get(p.id)!
      const dir=p.flip?-1:1,angle=s.rotation
      const c=Math.cos(angle),sn=Math.sin(angle)
      if(p.kind==='fan'){
        const phase=power&&frame?Math.floor(t*.6)%12:0
        s.texture=this.fanFrames[phase]??=Texture.from(partArt('fan',phase))
        if(!power) continue
        const n=low?3:7
        for(let i=0;i<n;i++){
          const f=(t/48+i/n+.04)%1
          const along=(58+390*f)*dir,side=-12+(i%3-1)*(19+f*80)
          const k=angle+Math.atan2(side+12,along)
          this.line('breeze',s.x+c*along-sn*side,s.y+sn*along+c*side,k,60+f*74,34+f*15,(frame?.92:.58)*(1-f))
        }
      }else if(p.kind==='cooker'){
        const cycle=(step-30)%180
        if(!frame || step<30 || cycle>=32) continue
        const x=s.x-8*dir*c+30*sn,y=s.y-8*dir*sn-30*c
        for(let i=-1;i<=1;i++){
          const f=reduced?.25:cycle/32,angle2=angle-Math.PI/2+i*.39,r=18+f*92
          this.line('curl',x+Math.cos(angle2)*r,y+Math.sin(angle2)*r,angle2,30+52*f,32+f*24,1-f)
        }
      }else if(p.kind==='stove' || p.kind==='chai'){
        const stove=p.kind==='stove'
        for(let i=0;i<2;i++){
          const f=(t/90+i*.5+.19)%1
          const x=s.x+sn*(stove?20:27)+(i-.5)*(stove?29:16)
          const y=s.y-c*(stove?20:27)-15-f*(stove?105:31)
          this.line('curl',x,y,-Math.PI/2,stove?70:36,stove?37:19,(1-f)*.85)
        }
      }
    }
    for(let i=this.used;i<this.layer.children.length;i++) this.layer.children[i].visible=false
  }
}
