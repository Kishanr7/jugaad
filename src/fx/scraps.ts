import { Container, Sprite, Texture } from 'pixi.js'
import type { Point } from '../types'
import { bake, cream, sticker } from './paper'

export type Burst='rain'|'dust'|'confetti'|'snap'
type Fleck={ s:Sprite; type:Burst; vx:number; vy:number; spin:number; age:number; life:number; height:number }
const colours=[0xe84225,0x009c83,0xffb61b,0xffecad,0x9a2851]
const cap=236 // The mechanical cues own up to 64 more marks.
function paperBits(){
  const bloom=bake(30,30,c=>{
    c.translate(15,15);c.fillStyle='#ffb91d';c.strokeStyle='#a53d0b';c.lineWidth=1.2
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4);c.beginPath();c.ellipse(0,8,4,6,0,0,7);c.fill();c.stroke()
    }
    c.beginPath();c.arc(0,0,5,0,7);c.fillStyle='#eb6320';c.fill();c.stroke()
    c.fillStyle=cream;c.fillRect(-2,-3,3,3)
  })
  const flare=bake(32,32,c=>{
    const p=new Path2D('M16 2Q18 14 30 16Q18 18 16 30Q14 18 2 16Q14 14 16 2Z')
    c.lineWidth=3;c.strokeStyle=cream;c.stroke(p);c.fillStyle='#ffa915';c.fill(p)
  })
  const cloud=bake(40,28,c=>{
    const p=new Path2D('M9 25C-4 25 0 9 8 12C7 0 25 -2 27 10C37 4 43 23 31 24Z')
    c.lineWidth=2;c.strokeStyle='#b97132';c.stroke(p);c.fillStyle=cream;c.fill(p)
  })
  const paper=bake(24,15,c=>{
    c.fillStyle='#ffffff';c.fill(new Path2D('M1 1L23 0L21 13L0 14Z'))
    c.fillStyle='#9f8463';c.fill(new Path2D('M1 10L22 8L21 13L0 14Z'))
  })
  return {bloom,flare,cloud,paper}
}

export class Scraps {
  readonly layer=new Container()
  private active:Fleck[]=[]
  private pool:Sprite[]=[]
  private bits?:ReturnType<typeof paperBits>
  private seed=139
  private drizzle=0
  private random(){
    this.seed=this.seed*16807%2147483647
    return this.seed/2147483647
  }
  private retire(i:number){
    const item=this.active[i]
    item.s.visible=false
    this.pool.push(item.s)
    this.active[i]=this.active[this.active.length-1]
    this.active.pop()
  }
  clear(){
    while(this.active.length) this.retire(this.active.length-1)
    this.drizzle=0
  }
  burst(p:Point,type:Burst,low:boolean){
    const bits=this.bits??=paperBits()
    const count=type==='confetti'?(low?42:102):type==='rain'?1:low?4:8
    for(let i=0;i<count && this.active.length<cap;i++){
      const s=this.pool.pop()||sticker(this.layer,Texture.WHITE,1,1)
      const r=this.random(),q=this.random(),side=i%2?1:-1
      let vx=0,vy=0,life=1,spin=0
      s.visible=true;s.alpha=1;s.tint=0xffffff;s.position.copyFrom(p);s.rotation=0
      if(type==='rain'){
        s.texture=Texture.WHITE;s.width=1.7;s.height=12+10*q;s.tint=0xd5edff
        s.x=r*1310;s.y=-12;s.rotation=.13;s.alpha=.47
        vx=-112;vy=810+130*q;life=640/vy
      }else if(type==='dust'){
        s.texture=i<2?bits.flare:bits.cloud
        s.width=12+q*16;s.height=s.width*(i<2?1:.7)
        s.x+=side*(10+12*r);s.y+=12+q*9
        vx=side*(64+140*r);vy=-80-q*130;life=.18+r*.17;spin=side*(1+q*4)
      }else if(type==='snap'){
        s.texture=bits.flare;s.width=s.height=12+q*10
        const a=2*Math.PI*i/count
        vx=Math.cos(a)*(113+90*r);vy=Math.sin(a)*(113+90*r);life=.22+q*.07;spin=side*5
      }else{
        const special=i%7===0
        s.texture=special?(i%3===0?bits.bloom:bits.flare):bits.paper
        if(!special) s.tint=colours[Math.floor(this.random()*colours.length)]
        s.width=special?19+q*12:9+q*9;s.height=s.width*(special?1:.56)
        s.x+=side*(19+this.random()*36);s.y+=this.random()*17
        s.rotation=r*Math.PI;spin=side*(2+this.random()*12)
        vx=side*(84+r*650);vy=-(122+q*Math.min(812,p.y*2.2))
        life=.78+this.random()*.85
      }
      this.active.push({s,vx,vy,spin,age:0,life,height:s.height,type})
    }
  }
  paint(ms:number,rain:boolean,low:boolean,reduced:boolean){
    if(reduced){
      const had=!!this.active.length
      if(had) this.clear()
      return had
    }
    const dt=Math.max(0,Math.min(ms/1000,.07))
    if(rain){
      this.drizzle+=dt*(low?55:150)
      while(this.drizzle>=1){this.burst({x:0,y:0},'rain',low);this.drizzle--}
    }
    if(!this.active.length) return false
    for(let i=this.active.length-1;i>=0;i--){
      const f=this.active[i],s=f.s
      f.age+=dt
      if(f.age>=f.life){this.retire(i);continue}
      s.x+=f.vx*dt;s.y+=f.vy*dt
      if(f.type==='rain') continue
      const t=f.age/f.life
      s.rotation+=f.spin*dt
      if(f.type==='confetti'){
        f.vy+=1060*dt;f.vx*=1-1.35*dt
        if(s.texture===this.bits?.paper) s.height=f.height*(.22+.78*Math.abs(Math.cos(f.age*13+f.spin)))
        s.alpha=Math.min(1,(1-t)*4)
      }else{
        f.vy+=340*dt
        s.alpha=1-t*t
        s.height=f.height*(1-t*.54)
      }
    }
    return true
  }
}
