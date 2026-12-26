import { Container, Sprite, Texture } from 'pixi.js'
import { partArt } from '../art'
import { PARTS } from '../parts'
import { look } from '../look'
import type { Frame, Joint, Level, Part } from '../types'
import { bake, cream, ink, sticker, teal } from './paper'
import { Vehicle } from './vehicle'
import { earlier } from './contact'

function recentSplash(frame:Frame,id:string){
  let a=frame.poses[id],b=earlier(frame,1)?.poses[id]
  for(let i=0;i<22 && b;i++){
    const c=earlier(frame,i+2)?.poses[id]
    if(!c) break
    const jolt=2*b.y-c.y-a.y
    if(jolt>.45) return {hit:frame.step-i,power:Math.min(1,.4+jolt*.52)}
    a=b;b=c
  }
}

const sketches={
  breeze:'M6 26 C40 10 69 40 86 23 C96 13 80 3 77 15 M34 31 Q50 31 62 34',
  speed:'M4 20 Q58 15 90 18 L94 22 Q67 25 4 20Z',
  curl:'M4 22 C25 0 34 38 53 22 S76 9 92 16',
  jet:'M6 26 Q48 15 89 23 M80 15 L91 23 L79 30',
  tea:'M18 36 Q23 7 46 5 C87 1 94 36 66 39 Q42 41 18 36Z',
}
type Line=keyof typeof sketches
const textures=new Map<Line,Texture>()
function lineArt(line:Line){
  const saved=textures.get(line)
  if(saved) return saved
  const t=bake(100,44,c=>{
    const p=new Path2D(sketches[line])
    if(line==='tea'){
      c.strokeStyle='#ffe29a';c.lineWidth=7;c.stroke(p)
      c.fillStyle='#984617';c.fill(p)
      c.fillStyle='#ffae45';c.beginPath();c.ellipse(43,15,12,5,-.25,0,7);c.fill()
      return
    }
    c.strokeStyle=line==='breeze'||line==='jet'?teal:ink
    c.globalAlpha=line==='curl'?.16:.54
    c.lineWidth=8;c.stroke(p)
    c.strokeStyle=line==='breeze'||line==='jet'?'#dbffff':cream
    c.globalAlpha=1;c.lineWidth=5;c.stroke(p)
    if(line==='speed'){c.fillStyle='#ffb725';c.fill(p)}
  })
  textures.set(line,t)
  return t
}

// These strokes use the simulation clock. Pausing or scrubbing also stops the fan.
export class Motion {
  readonly layer=new Container()
  private vehicle=new Vehicle()
  private used=0
  private max=0
  private previous?:Frame
  private cups=new Map<string,{velocity:number;hit:number;power:number}>()
  private fanFrames:Texture[]=[]
  private goatFrames:Texture[]=[]
  private line(name:Line,x:number,y:number,angle:number,w:number,h:number,alpha:number){
    if(this.used>=this.max || alpha<=0) return
    const tex=lineArt(name)
    const s=this.layer.children[this.used++] as Sprite || sticker(this.layer,tex,w,h)
    s.texture=tex;s.visible=true;s.position.set(x,y)
    s.rotation=angle;s.width=w;s.height=h;s.alpha=alpha
  }
  sync(level:Level,parts:Part[],sprites:Map<string,Sprite>,frame:Frame|undefined,wind:boolean,low:boolean,reduced:boolean,joints:Joint[]=[]){
    this.used=0
    this.max=(low?22:64)-this.vehicle.sync(level,parts,joints,sprites,frame,low,reduced)
    const step=frame?.step||0
    const power=level.power || step>=(level.powerAfter??Infinity)
    const previous=frame && earlier(frame,1)
    const before=previous||this.previous
    this.previous=frame
    const dt=step-(before?.step||0)
    if(!frame || dt<0 || dt>5) this.cups.clear()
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
      if(p.kind==='goat'&&frame&&!reduced){
        const cycle=t%300
        const phase=cycle<33?(7+Math.floor(cycle/5))%12:Math.floor(cycle/6)%12
        const variant=phase+(look(level.world)==='Chhat'?12:look(level.world)==='Gali'?24:0)
        sprites.get(p.id)!.texture=this.goatFrames[variant]??=Texture.from(partArt('goat',phase,false,level.world))
        continue
      }
      if(p.kind!=='fan' && p.kind!=='cooker' && p.kind!=='chai' && p.kind!=='stove') continue
      const s=sprites.get(p.id)!
      const dir=p.flip?-1:1,angle=s.rotation
      const c=Math.cos(angle),sn=Math.sin(angle)
      if(p.kind==='fan'){
        const phase=power&&frame?Math.floor(t*.6)%12:0
        const variant=phase+(look(level.world)==='Chhat'?12:look(level.world)==='Gali'?24:0)
        s.texture=this.fanFrames[variant]??=Texture.from(partArt('fan',phase,false,level.world))
        if(!power) continue
        // Pick out the first light object in the jet using the simulation's cone.
        if(frame && !reduced && this.used<this.max){
          for(const other of parts){
            const ball=other.kind==='marble'||other.kind==='ladoo'
            if(!ball&&other.kind!=='balloon'&&other.kind!=='umbrella'&&other.kind!=='blade')continue
            if('fixed' in other&&other.fixed)continue
            const b=sprites.get(other.id)!
            const dx=b.x-s.x,dy=b.y-s.y
            const reach=dir*(dx*c+dy*sn)
            if(reach<=0 || reach>=520 || Math.abs(dy*c-dx*sn)>46+.35*reach) continue
            const a=Math.atan2(dy+12*c,dx-12*sn)
            const dist=Math.hypot(dx-12*sn,dy+12*c)
            const pad=ball?PARTS[other.kind].w/2+6:38
            const len=Math.min(114,Math.max(34,dist-34-pad))
            const x=b.x-Math.cos(a)*(len/2+pad),y=b.y-Math.sin(a)*(len/2+pad)
            this.line('jet',x,y,a,len,43,.88+.12*Math.sin(t*.27))
            break
          }
        }
        const n=low?3:7
        for(let i=0;i<n;i++){
          const f=(t/48+i/n+.04)%1
          const along=(58+390*f)*dir,side=-12+(i%3-1)*(19+f*80)
          const k=angle+Math.atan2(side+12,along)
          this.line('breeze',s.x+c*along-sn*side,s.y+sn*along+c*side,k,60+f*74,34+f*15,(frame?.95:.58)*(1-f*f))
        }
      }else if(p.kind==='cooker'){
        const cycle=(step-30)%180
        if(!frame || step<30 || cycle>=32) continue
        const x=s.x-8*dir*c+30*sn,y=s.y-8*dir*sn-30*c
        for(let i=-1;i<=1;i++){
          const f=reduced?.25:cycle/32,angle2=angle-Math.PI/2+i*.88,r=24+f*110
          this.line('curl',x+Math.cos(angle2)*r,y+Math.sin(angle2)*r,angle2,46+52*f,44+f*24,1-f*f)
        }
      }else if(p.kind==='stove' || p.kind==='chai'){
        const stove=p.kind==='stove'
        if(!stove && frame && !reduced && before?.poses[p.id] && dt>=0 && dt<=5){
          const cup=previous?{velocity:0,hit:-60,power:0}:this.cups.get(p.id)||{velocity:0,hit:-60,power:0}
          if(previous) Object.assign(cup,recentSplash(frame,p.id))
          else if(dt){
            const vy=(s.y-before.poses[p.id].y)/dt
            const jolt=cup.velocity-vy
            if(jolt>.45 && step-cup.hit>8){
              cup.hit=step;cup.power=Math.min(1,.4+jolt*.52)
            }
            cup.velocity=vy
            this.cups.set(p.id,cup)
          }
          const progress=(step-cup.hit)/22
          if(progress>=0 && progress<1){
            const x=s.x-4*dir*c+21*sn,y=s.y-4*dir*sn-21*c
            for(let i=-1;i<=1;i++){
              const f=Math.min(1,progress*(i===0?1:1.22))
              const jump=4*f*(1-f)*cup.power
              const r=jump*(i===0?34:23)
              this.line('tea',x+i*(6+11*jump)+sn*r,y-c*r+i*sn*8,-Math.PI*.5+i*.55,11+jump*8,8+3*jump,.94*(1-f*f))
            }
          }
        }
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
