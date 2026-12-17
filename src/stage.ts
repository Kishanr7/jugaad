import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js'
import { background, partArt, platformArt } from './art'
import { anchor, localAnchor, PARTS } from './parts'
import { dots, type Editor } from './editor'
import type { Frame, Goal, JointKind, Level, Part, Point } from './types'

const dpr=Math.min(devicePixelRatio,2)
const rad=Math.PI/12
export const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const ink='#402319', cream='#fff3cf', teal='#087269'
function bake(w:number,h:number,paint:(ctx:CanvasRenderingContext2D)=>void){
  const cv=document.createElement('canvas')
  cv.width=w*dpr; cv.height=h*dpr
  const c=cv.getContext('2d')!
  c.scale(dpr,dpr)
  c.lineCap=c.lineJoin='round'
  paint(c)
  return Texture.from(cv)
}
function marker(g:Goal) {
  return bake(g.w+20,g.h+68,c=>{
    c.translate(10,58)
    c.beginPath();c.roundRect(0,0,g.w,g.h,10)
    c.fillStyle='#2ad6aa49'; c.fill()
    c.strokeStyle=cream;c.lineWidth=9;c.stroke()
    c.strokeStyle=teal;c.lineWidth=5;c.setLineDash([10,10]);c.stroke();c.setLineDash([])
    c.translate(g.w/2,Math.max(-22,30-g.y+g.h/2))
    c.lineWidth=4;c.strokeStyle=ink
    c.fillStyle='#ffc02e'
    const badge=new Path2D('M-22 -23 23 -25 24 8 10 10 0 21 -9 10 -24 11Z')
    c.fill(badge);c.stroke(badge)
    const symbol=g.kind==='bell'?'M-14 2C-6 -3 -14 -16 0 -16C14 -16 6 -3 14 2Z M-2 6H2 M0 -19V-17':
      g.kind==='switch'?'M-14 4H14 M-7 1V-9H7V1Z M0 -17V-12':
      'M-14 -13V-17H-4V-13 M-9 -13V4 M-9 -13H13L7 -7L13 -2H-9'
    c.stroke(new Path2D(symbol))
  })
}
const dotColours={dot:cream,chosen:'#ffbd24',nail:'#ffb22e',hinge:'#58dbca',rope:'#eec07e',band:'#ff7b72'}
function dotArt(kind:keyof typeof dotColours) {
  return bake(40,40,c=>{
    c.translate(20,20)
    c.beginPath();c.arc(0,0,15,0,7)
    c.strokeStyle=cream;c.lineWidth=9;c.stroke()
    c.fillStyle=dotColours[kind];c.fill();c.strokeStyle=ink;c.lineWidth=4;c.stroke()
    if(kind==='nail') c.stroke(new Path2D('M-6 6L6 -6'))
    else if(kind==='band') c.stroke(new Path2D('M-9 1 -4 -6 3 6 9 -2'))
    else if(kind==='rope') c.stroke(new Path2D('M-8 -6L7 6M6 -7L-8 6'))
    else {c.beginPath();c.arc(0,0,kind==='hinge'?6:4,0,7); c.stroke()}
  })
}
type Speck={s:Sprite;vx:number;vy:number;ttl:number;type:'rain'|'dust'|'confetti'}

export class Stage {
  private app=new Application()
  private board=new Container()
  private props=new Container()
  private links=new Graphics()
  private pins=new Container()
  private fx=new Container()
  private far!:Sprite
  private sprites=new Map<string,Sprite>()
  private markers=new Map<string,Texture>()
  private icons=new Map<string,Texture>()
  private specks:Speck[]=[]
  private wobble=''
  private ticks=0
  private n=0
  private badFrames=0
  low=false
  rain=false
  zoom=1
  offset={x:0,y:0}
  private host!:HTMLElement
  private dirty=true
  private renderedScale=0
  private guide?:Sprite
  get canvas(){return this.app.canvas as HTMLCanvasElement}
  get bounds(){ return this.host.getBoundingClientRect() }
  get scale(){return this.bounds.width/1200}
  get factor(){ return this.scale*this.zoom }
  async init() {
    if(!document.createElement('canvas').getContext('webgl2') && !document.createElement('canvas').getContext('webgl'))
      throw new Error('WebGL required')
    await this.app.init({preference:'webgl',width:1200,height:600,resolution:dpr,autoStart:false,
      background:'#fbe0a8',eventMode:'none',antialias:false,manageImports:false})
    this.app.stage.addChild(this.board)
    this.canvas.setAttribute('aria-label','Contraption workbench')
    this.canvas.tabIndex=0
    return this
  }
  resize(){
    const resolution=Math.max(.4,Math.min(this.low?1.15:2,this.scale*dpr))
    if(Math.abs(resolution-this.renderedScale)<.005) return
    this.renderedScale=resolution
    this.app.renderer.resize(1200,600,resolution)
    this.dirty=true
  }
  private sprite(tex:Texture,w:number,h:number,x:number,y:number,layer=this.board){
    const s=new Sprite(tex)
    s.anchor.set(.5);s.width=w;s.height=h;s.position.set(x,y)
    layer.addChild(s)
    return s
  }
  mount(host:HTMLElement,l:Level) {
    this.host=host
    host.prepend(this.canvas)
    this.resize()
    this.fit()
    this.clearFx()
    this.wobble=''; this.ticks=0
    this.board.removeChildren().forEach(s=>{
      if(![this.props,this.pins,this.fx,this.links].includes(s as Container)) s.destroy()
    })
    this.props.removeChildren().forEach(s=>s.destroy())
    this.sprites.clear();this.guide=undefined
    this.far=this.sprite(Texture.from(background(l.world,'far')),1216,608,600,300)
    this.sprite(Texture.from(background(l.world,'near')),1200,600,600,300)
    const veil=this.sprite(Texture.WHITE,1200,550,600,275)
    veil.tint=0xffedbf; veil.alpha=.18
    for(const p of l.platforms)
      this.sprite(Texture.from(platformArt(p.w,p.h)),p.w+20,p.h+20,p.x,p.y).rotation=(p.rot||0)*rad
    if(l.goal) {
      const g=l.goal
      if(!this.markers.has(l.id)) this.markers.set(l.id,marker(g))
      this.sprite(this.markers.get(l.id)!,g.w+20,g.h+68,g.x,g.y-24)
    }
    if(l.id==='gali1'){
      const p=l.solutions.cheap.parts[0], a=PARTS[p.kind]
      this.guide=this.sprite(Texture.from(partArt(p.kind)),a.w+20,a.h+20,p.x,p.y)
      this.guide.alpha=.42
    }
    this.board.addChild(this.props,this.links,this.pins,this.fx)
    this.dirty=true
  }
  point(p:Point):Point {
    const b=this.bounds
    return {x:((p.x-b.left)*1200/b.width-this.offset.x)/this.zoom,y:((p.y-b.top)*600/b.height-this.offset.y)/this.zoom}
  }
  screen(p:Point) {
    const b=this.bounds
    return {x:b.left+(p.x*this.zoom+this.offset.x)*b.width/1200,y:b.top+(p.y*this.zoom+this.offset.y)*b.height/600}
  }
  fit(){ this.zoom=1; this.offset={x:0,y:0};this.dirty=true }
  pan(start:Point,screen:Point,zoom:number) {
    this.zoom=Math.max(1,Math.min(3.5,zoom))
    const b=this.bounds
    this.offset.x=Math.min(0,Math.max(1200*(1-this.zoom),(screen.x-b.left)*1200/b.width-start.x*this.zoom))
    this.offset.y=Math.min(0,Math.max(600*(1-this.zoom),(screen.y-b.top)*600/b.height-start.y*this.zoom))
    this.dirty=true
  }
  sync(e:Editor,frame?:Frame) {
    this.board.position.copyFrom(this.offset);this.board.scale.set(this.zoom)
    this.far.x=600-this.offset.x*.006/this.zoom
    const list=e.draft?e.items.filter(p=>p.id!==e.draft!.id):e.items
    if(e.draft) list.push(e.draft)
    const byId=new Map(list.map(p=>[p.id,p]))
    for(const [key,s] of this.sprites){
      if(!byId.has(key)){s.destroy();this.sprites.delete(key)}
    }
    if(this.guide) this.guide.visible=!frame && !e.build.parts.length
    for(const p of list){
      let s=this.sprites.get(p.id)
      const a=PARTS[p.kind]
      if(!s){
        s=this.sprite(Texture.from(partArt(p.kind)),a.w+20,a.h+20,p.x,p.y,this.props)
        this.sprites.set(p.id,s)
      }
      if(!frame){
        s.texture=Texture.from(partArt(p.kind));s.width=a.w+20;s.height=a.h+20
        s.scale.x=Math.abs(s.scale.x)*(p.flip?-1:1)
        s.position.copyFrom(p);s.rotation=p.rot*rad
        s.alpha=p===e.draft?.88:1
        if(p.id===e.selected) this.props.setChildIndex(s,this.props.children.length-1)
      }else {
        const pose=frame.poses[p.id]
        if(pose){s.position.copyFrom(pose);s.rotation=pose.angle}
        s.alpha=1
      }
    }
    this.links.clear()
    let used=0
    const factor=frame?1:Math.max(.75,Math.min(2.6,1/this.factor))
    const pin=(p:Point,k:JointKind|'chosen'|'dot',size:number)=>{
      if(!this.icons.has(k)) this.icons.set(k,dotArt(k))
      const tex=this.icons.get(k)!
      let s=this.pins.children[used++] as Sprite
      if(!s) s=this.sprite(tex,1,1,0,0,this.pins)
      s.texture=tex;s.position.copyFrom(p);s.width=s.height=size;s.visible=true
    }
    const endpoint=(p:Part,i:0|1|2|3|4)=>{
      if(!frame) return anchor(p,i)
      const s=this.sprites.get(p.id)!, v=localAnchor({...p,flip:false},i)
      const m=s.localTransform
      s.updateLocalTransform()
      return m.apply({x:v.x/Math.abs(s.scale.x),y:v.y/s.scale.y})
    }
    if(!frame){
      for(const p of list){
        const show=p.id===e.selected || !!e.start || !!e.draft
        for(const d of dots(p)){
          const chosen=(e.start?.id===d.id && e.start.i===d.i)||(e.cursor?.id===d.id && e.cursor.i===d.i)
          if(chosen||show||d.i===0) pin(d,chosen?'chosen':'dot',(chosen?24:show?14:12)*factor)
        }
      }
    }
    for(const j of [...e.build.joints,...(e.snap?[e.snap]:[])]) {
      if(j!==e.snap && e.draft && (j.a===e.draft.id || j.b===e.draft.id)) continue
      const a=endpoint(byId.get(j.a)!,j.ai),b=endpoint(byId.get(j.b)!,j.bi)
      if(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)>3){
        for(const [width,color] of [[7,0x452514],[3,j.kind==='band'?0xf26242:0xf0b25b]]){
          this.links.moveTo(a.x,a.y).lineTo(b.x,b.y).stroke({width,color})
        }
      }
      pin({x:(a.x+b.x)/2,y:(a.y+b.y)/2},j.kind,frame?19:25*factor)
    }
    for(let i=used;i<this.pins.children.length;i++) this.pins.children[i].visible=false
    this.dirty=true
  }
  drop(id:string){
    this.wobble=id;this.ticks=reduced.matches?0:12
  }
  burst(p:Point,type:Speck['type']){
    if(reduced.matches) return
    const count=type==='confetti'?(this.low?40:135):type==='rain'?3:this.low?2:6
    for(let i=0;i<count && this.specks.length<300;i++){
      const n=(++this.n*139)%311,f=n/311
      const rain=type==='rain',dust=type==='dust'
      const s=this.sprite(Texture.WHITE,rain?2:dust?6:12,rain?16:dust?5:7,rain?(n*17)%1200:p.x,rain?-12:p.y,this.fx)
      s.tint=rain?0xd5edff:dust?0xffe6ad:[0xf83b2d,0x00ab90,0xffbc12,0xfff4cf,0x42342a][n%5]
      this.specks.push({s,vx:rain?-2:(f-.5)*(dust?6:30),vy:rain?15:dust?-(n%4):-(n%15+6),ttl:rain?44:dust?14:96,type})
    }
  }
  private clearFx(){this.fx.removeChildren().forEach(s=>s.destroy()); this.specks=[]}
  paint(ms:number,edit?:Editor){
    if(ms>24 && ms<220) this.badFrames+=2
    else this.badFrames=Math.max(0,this.badFrames-1)
    if(this.badFrames>=18 && !this.low){this.low=true;this.resize()}
    if(this.rain) this.burst({x:0,y:0},'rain')
    if(this.ticks && edit) {
      const s=this.sprites.get(this.wobble), p=edit.items.find(p=>p.id===this.wobble)
      if(s && p) s.rotation=p.rot*rad+(this.ticks%6<3?-1:1)*.006*(this.ticks-1)
      this.ticks--;this.dirty=true
    }
    if(this.specks.length){
      for(let i=this.specks.length-1;i>=0;i--){
        const f=this.specks[i], s=f.s
        s.x+=f.vx;s.y+=f.vy
        if(f.type==='rain'){ s.alpha=.45;s.rotation=.13 }
        else {s.rotation+=.17;f.vy+=.41;s.alpha=Math.min(1,f.ttl/16)}
        if(--f.ttl<=0){s.destroy();this.specks.splice(i,1)}
      }
      this.dirty=true
    }
    if(this.dirty){this.app.render();this.dirty=false}
  }
  snapshot(){
    const out=document.createElement('canvas')
    out.width=960;out.height=480
    this.app.render()
    this.dirty=false
    out.getContext('2d')!.drawImage(this.canvas,0,0,960,480)
    return out
  }
}
