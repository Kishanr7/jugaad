import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js'
import 'pixi.js/unsafe-eval'
import { background, partArt, supportArt } from './art'
import { platformFace } from './art/support'
import { anchor, FLOOR, localAnchor, PARTS } from './parts'
import { dots, Editor } from './editor'
import type { Build, Frame, JointKind, Level, Part, Point } from './types'
import { look } from './look'
import { makePlan } from './fx/plan'
import { makeBestGhost } from './bestGhost'
import { GoalSign } from './fx/goal'
import { Motion } from './fx/motion'
import { Depth } from './fx/depth'
import { Flock } from './fx/flock'
import { guided } from './coach'
import { StreetShade } from './fx/streetShade'
import { passingStall } from './models/passing'
import { SetView } from './models/setView'
import { framingFor } from './models/framing'
import { canLight } from './models/sets'
import { Scraps, type Burst } from './fx/scraps'
import { bake, cream, dpr, ink } from './fx/paper'
import { solidLayer } from './fx/solid'
import { BACKDROP } from './solidLook'
import { QUIET, quietLook, stepQuiet } from './quiet'
import { Teach } from './fx/teach'
import type { Demo } from './demo'
import type { Dot } from './preview'
import type { Track } from './review'
import { MissMark, type MissShow } from './fx/miss'
import { LastTry } from './fx/lastTry'
import { Reaction } from './fx/reaction'
import { Forces } from './fx/forces'
import { spotBoxes } from './slots'

const rad=Math.PI/12
export const reduced=matchMedia('(prefers-reduced-motion: reduce)')
// Round eleven: the chosen dot is a white ring with an ink centre, so the gold here means a nail
// only. White, not the ivory #fff2d3: the dot already sits in a cream (#fff3ce) halo and every
// other dot is cream, so ivory would be the same colour (contrast 1.00:1) on the quiet board.
const marigold='#ffbd24'
const dotColours={dot:cream,chosen:'#ffffff',nail:'#ffb22e',hinge:'#58dbca',rope:'#eec07e',band:'#ff7b72'}
function dotArt(kind:keyof typeof dotColours) {
  return bake(40,40,c=>{
    c.translate(20,20)
    c.beginPath();c.arc(0,0,15,0,7)
    c.strokeStyle=cream;c.lineWidth=9;c.stroke()
    c.fillStyle=dotColours[kind];c.fill();c.strokeStyle=ink;c.lineWidth=4;c.stroke()
    if(kind==='nail') c.stroke(new Path2D('M-6 6L6 -6'))
    else if(kind==='band') c.stroke(new Path2D('M-9 1 -4 -6 3 6 9 -2'))
    else if(kind==='rope') c.stroke(new Path2D('M-8 -6L7 6M6 -7L-8 6'))
    else if(kind==='chosen'){c.beginPath();c.arc(0,0,8,0,7);c.lineWidth=3;c.stroke();c.beginPath();c.arc(0,0,3,0,7);c.fillStyle=ink;c.fill()}
    else {c.beginPath();c.arc(0,0,kind==='hinge'?6:4,0,7); c.stroke()}
  })
}

export class Stage {
  private app=new Application()
  private board=new Container()
  private scenery=new Container()
  private set?:SetView
  private stall?:Sprite
  private flattened=false
  private props=new Container()
  // Round nine: a flat sheet over the painted set while building. Platforms show through it.
  private hush=new Container()
  private hushKeep?:Sprite
  private hushWanted=false
  private actors=false
  /** 0 is the full scene, 1 the quiet board. Eases over QUIET.ms. */
  quiet=0
  private solids=new Container()
  private links=new Graphics()
  private pins=new Container()
  private scraps=new Scraps()
  private trace=new Graphics()
  // Round ten: the look-ahead path, the first-use demo and the free hint's ring.
  private teach=new Teach()
  // Round eleven: the near-miss ghost and note, and the destination's reaction to a win.
  private missMark=new MissMark()
  // The last try's cargo, racing the new one.
  private lastTry=new LastTry()
  private reaction=new Reaction()
  // Round thirteen: the fan's push, the carry tilt gauge and the hold ring.
  private forces=new Forces()
  private motion=new Motion()
  private depth=new Depth()
  private flock=new Flock()
  private streetShade=new StreetShade()
  private sprites=new Map<string,Sprite>()
  private goal?:GoalSign
  private halo?:Sprite
  private lastIdle=0
  private icons=new Map<string,Texture>()
  private wobble=''
  private ticks=0
  private badFrames=0
  private lateShots=0
  private cachedLens=false
  low=false
  rain=false
  wind=false
  zoom=1
  offset={x:0,y:0}
  private host!:HTMLElement
  private dirty=true
  private target=''
  tracking=false
  private followStart=-1
  private followStep=0
  private renderedScale=0
  private guide?:Container
  private ghosts:{s:Sprite,kind:string,x:number,y:number}[]=[]
  private plan?:Container
  // Round thirteen: the best machine's ghost on a solved puzzle reopened clean.
  private best?:Container
  get tracing(){return !!this.plan}
  get ghosting(){return !!this.best}
  /** Ask for the quiet board (building) or the full scene (running, replays, results). */
  hushed(on:boolean){
    if(this.hushWanted===on)return
    this.hushWanted=on
    this.dirty=true
  }
  private applyQuiet(){
    const look=quietLook(this.quiet)
    this.hush.alpha=look.layer
    this.hush.visible=look.layer>0
    this.flock.alpha=look.flock
  }
  private buildHush(l:Level){
    if(this.hushKeep)this.hushKeep.mask=null
    this.hush.removeChildren().forEach(c=>c.destroy())
    this.hushKeep=undefined
    const veil=new Sprite(Texture.WHITE)
    // The ground is solid too, so the sheet stops at the floor line and the floor stays as painted.
    veil.position.set(-60,-60);veil.width=1320;veil.height=FLOOR+60
    veil.tint=QUIET.tone;veil.alpha=QUIET.veil
    this.hush.addChild(veil)
    if(this.set){
      // The 3D set paints its platforms into the same picture, so lay that picture
      // back over the sheet, cut to the platforms alone.
      const shape=new Graphics()
      for(const p of l.platforms){
        const a=(p.rot||0)*rad,c=Math.cos(a),s=Math.sin(a),w=p.w/2,h=p.h/2
        shape.poly([[-w,-h],[w,-h],[w,h],[-w,h]].flatMap(([x,y])=>[p.x+x*c-y*s,p.y+x*s+y*c])).fill(0xffffff)
      }
      const keep=new Sprite(this.set.layer.texture)
      keep.position.copyFrom(this.set.layer.position);keep.scale.copyFrom(this.set.layer.scale)
      keep.mask=shape
      this.hush.addChild(shape,keep)
      this.hushKeep=keep
    }else{
      for(const p of l.platforms)
        this.sprite(Texture.from(platformFace(l.world,p.w,p.h)),p.w+20,p.h+20,p.x,p.y,this.hush).rotation=(p.rot||0)*rad
    }
    this.board.addChild(this.hush)
    this.quiet=0;this.applyQuiet()
  }
  setPlan(l:Level,b?:Build){
    this.plan?.destroy({children:true,texture:true,textureSource:true})
    this.plan=b?makePlan(l,b):undefined
    if(this.plan)this.board.addChildAt(this.plan,this.board.getChildIndex(this.props))
    this.dirty=true
  }
  setBest(l:Level,b?:Build){
    this.best?.destroy({children:true,texture:true,textureSource:true})
    this.best=b?.parts.length?makeBestGhost(l,b):undefined
    if(this.best)this.board.addChildAt(this.best,this.board.getChildIndex(this.props))
    this.dirty=true
  }
  get canvas(){return this.app.canvas as HTMLCanvasElement}
  get bounds(){ return this.host.getBoundingClientRect() }
  get scale(){return this.bounds.width/1200}
  get factor(){ return this.scale*this.zoom }
  async init() {
    if(!canLight() && !document.createElement('canvas').getContext('webgl'))
      throw new Error('WebGL required')
    await this.app.init({preference:'webgl',width:1200,height:600,resolution:dpr,autoStart:false,
      background:'#fbe0a8',eventMode:'none',antialias:false,manageImports:false})
    this.app.stage.addChild(this.board)
    this.canvas.setAttribute('aria-label','Contraption workbench')
    this.canvas.tabIndex=0
    // The game focuses the board on every press, and browsers count that as :focus-visible. So the ring
    // goes by which came last, Tab or a press.
    let tabbed=true
    const ring=()=>this.canvas.classList.toggle('keyed',tabbed)
    window.addEventListener('keydown',ev=>{if(ev.key==='Tab')tabbed=true},true)
    window.addEventListener('pointerdown',()=>{tabbed=false;ring()},true)
    this.canvas.addEventListener('focus',ring)
    return this
  }
  resize(){
    const resolution=Math.max(.4,Math.min(this.low?1:2,this.scale*dpr*(this.low?.83:1)))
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
  private flatten(){
    // On a slow renderer, composite the static set once, keeping moving pieces separate.
    if(this.set)return
    this.depth.reset()
    this.scenery.cacheAsTexture({resolution:Math.max(.6,Math.min(1.1,this.scale*dpr)),antialias:false})
    this.flattened=true
    this.dirty=true
  }
  mount(host:HTMLElement,l:Level) {
    this.host=host
    this.target=l.goal?.target||''
    host.prepend(this.canvas)
    this.resize()
    this.fit()
    this.scraps.clear()
    this.trace.clear()
    this.teach.stop();this.teach.path([])
    this.missMark.show(undefined,true)
    this.setPlan(l);this.setBest(l)
    this.wobble=''; this.ticks=0
    this.halo?.destroy({texture:true,textureSource:true})
    this.halo=undefined
    this.scenery.destroy({children:true})
    this.scenery=new Container()
    this.flattened=false;this.set=undefined
    this.board.removeChildren().forEach(s=>{
      if(![this.props,this.solids,this.hush,this.pins,this.scraps.layer,this.links,this.motion.layer,this.trace,this.lastTry.layer,this.lastTry.label,this.teach.layer,this.missMark.layer,this.reaction.layer,this.depth.layer,this.flock,this.streetShade,this.forces.under,this.forces.over].includes(s as Container)) s.destroy()
    })
    this.props.removeChildren().forEach(s=>s.destroy())
    this.sprites.clear();this.guide=undefined;this.ghosts=[]
    this.board.addChild(this.scenery)
    const sheet=(tex:Texture,w:number,h:number,x=600,y=300)=>this.sprite(tex,w,h,x,y,this.scenery)
    if(this.stall)this.stall.visible=false
    if(canLight()){
      if(!this.stall&&look(l.world)==='Gali'&&l.goal?.kind==='deliver')
        this.stall=this.app.stage.addChild(passingStall())
      const width=Math.round(Math.min(900,Math.max(540,720*this.scale*dpr)))*2
      this.set=new SetView(l,width)
      this.scenery.addChild(this.set.layer)
      // The painted set is framed per puzzle; 2D touches that sit on it follow.
      const framing=framingFor(l.world,l.id)
      this.depth.mount(l,undefined,undefined,framing)
      this.flock.frame(framing)
    }else{
      const sky=sheet(Texture.from(background(l.world,'back')),1248,620)
      const middle=sheet(Texture.from(background(l.world,'middle')),1226,614)
      this.depth.mount(l,sky,middle)
      this.flock.frame()
      sheet(Texture.from(background(l.world,'near')),1200,600)
      // Recede only the painted layers. The platforms and pieces go above this.
      const veil=sheet(Texture.WHITE,1200,600)
      veil.tint=BACKDROP.haze
      veil.alpha=BACKDROP.veil
      for(const p of l.platforms){
        sheet(Texture.from(supportArt(l.world,p.w,p.h)),p.w+48,p.h+128,p.x,p.y).rotation=(p.rot||0)*rad
        sheet(Texture.from(platformFace(l.world,p.w,p.h)),p.w+20,p.h+20,p.x,p.y).rotation=(p.rot||0)*rad
      }
      if(this.low)this.flatten()
    }
    this.buildHush(l)
    // Platforms and fixed pieces get the solid look above the painted set.
    solidLayer(this.solids,l)
    this.board.addChild(this.solids)
    this.flock.visible=l.world==='Chhat'
    this.board.addChild(this.flock,this.depth.layer)
    const cargo=l.fixtures.find(p=>p.id===l.goal?.target)
    // Under the goal sign and every live piece, so it never hides either. Only its name goes over them.
    this.lastTry.mount(cargo,l.world)
    this.board.addChild(this.lastTry.layer)
    this.goal=l.goal && cargo?new GoalSign(this.board,l.goal,cargo,l.id,spotBoxes(l,cargo)):undefined
    if(guided(l)){
      // Faint outlines show where each part of the tutorial build goes.
      this.guide=new Container()
      this.board.addChild(this.guide)
      for(const p of l.solutions.cheap.parts){
        const a=PARTS[p.kind], s=this.sprite(Texture.from(partArt(p.kind)),a.w+20,a.h+20,p.x,p.y,this.guide)
        s.rotation=p.rot*rad; s.alpha=.42
        this.ghosts.push({s,kind:p.kind,x:p.x,y:p.y})
      }
    }
    this.streetShade.visible=look(l.world)==='Gali'
    this.board.addChild(this.trace,this.streetShade,this.forces.under,this.motion.layer,this.props,this.reaction.layer,this.forces.over,this.lastTry.label,this.teach.layer,this.missMark.layer,this.links,this.pins,this.scraps.layer)
    this.reaction.mount(l.goal,cargo?PARTS[cargo.kind].h:0)
    this.forces.mount()
    if(cargo){
      // Bake the marigold rim once per level. The cutout also works over the 3D camera.
      const art=partArt(cargo.kind,0,false,l.world)
      const {w,h}=PARTS[cargo.kind]
      const texture=bake(w+52,h+52,c=>{
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6
          c.drawImage(art,16+4*Math.cos(a),16+4*Math.sin(a),w+20,h+20)
        }
        c.globalCompositeOperation='source-in'
        c.fillStyle=marigold
        c.fillRect(0,0,w+52,h+52)
        c.globalCompositeOperation='destination-out'
        c.drawImage(art,16,16,w+20,h+20)
      })
      this.halo=this.sprite(texture,w+52,h+52,cargo.x,cargo.y)
      this.halo.visible=false
    }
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
  fit(){ this.tracking=false;this.zoom=1; this.offset={x:0,y:0};this.dirty=true }
  follow(instant:boolean){
    this.tracking=true
    this.followStart=instant||this.zoom!==1 ? -Infinity : -1
    this.followStep=-1
  }
  pan(start:Point,screen:Point,zoom:number) {
    this.tracking=false
    this.zoom=Math.max(1,Math.min(3.5,zoom))
    const b=this.bounds
    this.offset.x=Math.min(0,Math.max(1200*(1-this.zoom),(screen.x-b.left)*1200/b.width-start.x*this.zoom))
    this.offset.y=Math.min(0,Math.max(600*(1-this.zoom),(screen.y-b.top)*600/b.height-start.y*this.zoom))
    this.dirty=true
  }
  sync(e:Editor,frame?:Frame) {
    // With reduced motion the last try's dotted path stays up through the run, in place of the moving cargo.
    this.trace.visible=!frame||reduced.matches&&this.lastTry.racing
    this.teach.showPath(!frame&&!e.draft)
    if(frame&&this.teach.active)this.teach.stop()
    if(this.tracking && frame && frame.poses[this.target]){
      // Time the dolly by simulation step so the same movement also works in slow motion.
      const p=frame.poses[this.target]
      if(this.followStart===-1)this.followStart=frame.step
      const elapsed=this.followStep===-1 ? 1 : frame.step-this.followStep
      if(elapsed<0||elapsed>6)this.followStart=-Infinity
      const longShot=look(e.level.world)==='Gali'&&e.level.goal?.kind==='deliver'
      const t=reduced.matches ? 1 : Math.min(1,(frame.step-this.followStart+3)/(longShot?139:75))
      const ease=t*t*(3-2*t)
      this.zoom=1+(longShot?.85:.73)*ease
      const ahead=Math.min(65,Math.max(-65,(e.level.goal!.x-p.x)*.17))
      const x=Math.min(0,Math.max(1200*(1-this.zoom),600-this.zoom*(p.x+ahead)))
      const y=Math.min(0,Math.max(600*(1-this.zoom),300-this.zoom*p.y))
      const drift=elapsed<0||elapsed>6||reduced.matches||this.followStep===-1 ? 1 : 1-.8**elapsed
      this.offset.x=Math.min(0,Math.max(1200*(1-this.zoom),this.offset.x+(x-this.offset.x)*drift))
      this.offset.y=Math.min(0,Math.max(600*(1-this.zoom),this.offset.y+(y-this.offset.y)*drift))
      this.followStep=frame.step
    }
    this.goal?.sync(frame,this.zoom,e.items)
    if(this.halo){
      const pose=frame?.poses[this.target]
      this.halo.visible=!!pose
      if(frame&&pose){
        this.halo.position.copyFrom(pose)
        this.halo.rotation=pose.angle
      }
    }
    const follow=this.tracking&&!reduced.matches
    const time=(this.followStep-this.followStart)/60
    // Look past the street stall and back into the lane. Moving the eye
    // sideways keeps the play surface (z=0) locked under the cargo.
    const arc=follow&&time<3.15 ? Math.sin(Math.PI*time/3.15)**2 : 0
    const shift=(e.level.world==='Chhat'?28:-166)*arc
    const rise=(e.level.world==='Chhat'?Math.max(-82,Math.min(190,(time-1.62)*360)):62)*arc
    if(this.stall){
      this.stall.visible=follow&&look(e.level.world)==='Gali'&&e.level.goal?.kind==='deliver'&&time>=0&&time<2.41
      if(this.stall.visible){
        const approach=Math.min(1,time/1.36)
        const pass=Math.max(0,(time-1.36)/1.05)
        this.stall.position.set(-404+366*Math.sin(approach*Math.PI/2)**2-375*pass*pass,7+45*(1-approach))
      }
    }
    if(this.flock.visible)this.flock.show(this.offset,this.zoom,reduced.matches?0:frame?.step??0,shift,rise)
    this.board.position.copyFrom(this.offset);this.board.scale.set(this.zoom)
    if(this.missMark.note)this.missMark.fit(this.factor)
    const list=e.draft?e.items.filter(p=>p.id!==e.draft!.id):e.items
    if(e.draft) list.push(e.draft)
    // Slow graphics still track the target at the display frame rate. The
    // board pans over the original lit panorama and Pixi moves the parts.
    const solid=this.cachedLens
      ?this.set?.camera({x:0,y:0},1,0,0,true,0,list)
      :this.set?.camera(this.offset,this.zoom,shift,rise,this.low,
        follow&&Number.isFinite(time)?time:0,list,follow?frame:undefined)
    if(this.stall&&solid)this.stall.visible=false
    if(this.hushKeep&&this.set){
      this.hushKeep.position.copyFrom(this.set.layer.position)
      this.hushKeep.scale.copyFrom(this.set.layer.scale)
    }
    // Solid actors are painted into the set itself, so the sheet must never cover them.
    this.actors=!!solid
    if(this.actors&&this.quiet>0){this.quiet=0;this.applyQuiet()}
    this.motion.layer.visible=this.props.visible=this.solids.visible=!solid
    this.lastTry.sync(frame?.step??0,solid||reduced.matches?undefined:frame?.poses[this.target],this.factor)
    this.goal?.emphasis(solid?Math.max(0,1-arc*2.6):1)
    const byId=new Map(list.map(p=>[p.id,p]))
    for(const [key,s] of this.sprites){
      if(!byId.has(key)){s.destroy();this.sprites.delete(key)}
    }
    if(this.plan)this.plan.visible=!frame
    if(this.best)this.best.visible=!frame&&!this.plan
    if(this.guide){
      this.guide.visible=!frame && !this.plan
      for(const g of this.ghosts) g.s.visible=!e.build.parts.some(p=>p.kind===g.kind&&Math.hypot(p.x-g.x,p.y-g.y)<40)
    }
    for(const p of list){
      let s=this.sprites.get(p.id)
      const a=PARTS[p.kind]
      if(!s){
        s=this.sprite(Texture.from(partArt(p.kind,0,false,e.level.world)),a.w+20,a.h+20,p.x,p.y,this.props)
        this.sprites.set(p.id,s)
      }
      if(!frame){
        s.texture=Texture.from(partArt(p.kind,0,false,e.level.world));s.width=a.w+20;s.height=a.h+20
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
    this.depth.layer.visible=!solid
    this.streetShade.visible=look(e.level.world)==='Gali'&&!solid
    if(!solid)this.depth.sync(list,this.sprites,this.offset,this.zoom,reduced.matches,this.low)
    this.motion.sync(e.level,list,this.sprites,frame,this.wind,this.low,reduced.matches,e.build.joints)
    this.forces.sync(e.level,list,frame,reduced.matches,this.low)
    if(this.streetShade.visible)this.streetShade.sync(list,this.sprites,frame,e.build.joints)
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
    // Round twelve: slot levels join by themselves, so their parts show no dots to match.
    if(!frame&&!e.slotted){
      for(const p of list){
        const show=p.id===e.selected || !!e.start || !!e.draft
        for(const d of dots(p)){
          const chosen=(e.start?.id===d.id && e.start.i===d.i)||(e.cursor?.id===d.id && e.cursor.i===d.i)
          if(chosen||show||d.i===0)pin(d,chosen?'chosen':'dot',(chosen?29:show?21:15)*factor)
        }
      }
    }
    for(const j of e.previewJoints) {
      const a=endpoint(byId.get(j.a)!,j.ai),b=endpoint(byId.get(j.b)!,j.bi)
      if(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)>3){
        for(const [width,color] of [[7,0x452514],[3,j.kind==='band'?0xf26242:0xf0b25b]]){
          this.links.moveTo(a.x,a.y).lineTo(b.x,b.y).stroke({width,color})
        }
      }
      if(!solid||j.kind==='band'||j.kind==='rope')pin({x:(a.x+b.x)/2,y:(a.y+b.y)/2},j.kind,frame?19:25*factor)
    }
    for(let i=used;i<this.pins.children.length;i++) this.pins.children[i].visible=false
    this.dirty=true
  }
  /** The dotted look ahead of the cargo, in stage coordinates. */
  lookahead(dots:Dot[]){this.teach.path(dots);this.dirty=true}
  /** A one-second faint copy of a part's action. Purely drawn: the build and the run never see it. */
  demo(d:Demo,part:Pick<Part,'kind'|'rot'|'flip'>&Point,world?:Level['world'],angle=0,still=false){
    this.teach.play(d,part,still||reduced.matches,angle,world,reduced.matches);this.dirty=true
  }
  /** The free hint's ring on the board. */
  ring(at:Point,radius:number){this.teach.point(at,radius,reduced.matches);this.dirty=true}
  /** Is the free hint's ring on the board now? */
  get ringing(){return this.teach.ringing}
  /** Round eleven: the near-miss ghost and its chalk note. Undefined clears them. */
  showMiss(m?:MissShow){this.missMark.show(m,reduced.matches);if(m)this.missMark.fit(this.factor);this.dirty=true}
  get missing(){return this.missMark.note}
  /** Race the last try's cargo through the next run. Undefined ends the race. */
  race(track?:Track){
    this.lastTry.show(track)
    this.trace.visible=reduced.matches&&!!track
    this.dirty=true
  }
  /** The last try's cargo as drawn now, or 'path' when its dotted path stands in for it. */
  get raced(){return this.lastTry.drawn??(this.lastTry.racing&&this.trace.visible&&this.trace.width?'path':undefined)}
  /** Round eleven: the destination's win reaction at t (0 to 1). Undefined clears it. */
  react(t?:number,still=false){this.reaction.draw(t,still);this.dirty=true}
  /** Where the winning cargo came to rest, so a door only shuts behind one that is through it. */
  landed(x:number){this.reaction.cargoX=x}
  get reacting(){return this.reaction.at}
  /** Round thirteen: what the force overlay draws now (streaks, tilt level, hold share). */
  get forcesDrawn(){return this.forces.state}
  /** Any input ends the demo and the ring. */
  quietTeach(){if(this.teach.active){this.teach.stop();this.dirty=true}}
  drop(id:string){
    this.wobble=id;this.ticks=reduced.matches?0:12
  }
  burst(p:Point,type:Burst){
    if(!reduced.matches) this.scraps.burst(p,type,this.low)
  }
  setTrace(points:Point[]){
    const g=this.trace.clear()
    this.dirty=true
    if(points.length<2) return
    let last=points[0]
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],p=points[i-2]||a,n=points[i+1]||b
      const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4))
      for(let j=1;j<=steps;j++){
        const t=j/steps,u=1-t
        const curve=(k:keyof Point)=>a[k]*u*u*(1+2*t)+b[k]*t*t*(1+2*u)+
          .5*u*t*((b[k]-p[k])*u-(n[k]-a[k])*t)
        const x=curve('x'),y=curve('y')
        if(Math.hypot(x-last.x,y-last.y)<13) continue
        const f=(i-1+t)/(points.length-1)
        g.circle(x,y,2+f*2).fill({color:0x773421,alpha:.25+f*.6}).stroke({color:cream,width:1.6,alpha:.3+f*.6})
        last={x,y}
      }
    }
    const {x,y}=points[points.length-1]
    for(const [width,color] of [[9,0xffefc5],[5,0xc33720]]){
      g.moveTo(x-9,y-8).lineTo(x+8,y+9).moveTo(x+9,y-9).lineTo(x-8,y+8).stroke({width,color,cap:'round'})
    }
  }
  paint(ms:number,edit?:Editor){
    if(!this.cachedLens&&this.set&&this.tracking&&this.zoom>1&&!document.hidden){
      this.lateShots=Math.max(0,this.lateShots+(ms>95?6:ms>42?3:ms>24?1:-2))
      if(this.lateShots>=12)this.cachedLens=true
    }else this.lateShots=0
    if(ms>24 && ms<220) this.badFrames+=2
    else this.badFrames=Math.max(0,this.badFrames-1)
    if(this.badFrames>=18 && !this.low){this.low=true;this.resize();this.flatten()}
    if(this.goal){
      const now=performance.now(),still=this.low||reduced.matches
      if(this.dirty || (!still && now-this.lastIdle>=1000/24)){
        this.goal.animate(now,still)
        this.lastIdle=now
        this.dirty=true
      }
    }
    if(this.scraps.paint(ms,this.rain,this.low,reduced.matches)) this.dirty=true
    if(this.teach.paint(ms)) this.dirty=true
    if(this.missMark.paint(ms,reduced.matches)) this.dirty=true
    const hush=this.hushWanted&&!this.actors?1:0
    if(this.quiet!==hush){
      this.quiet=stepQuiet(this.quiet,hush,ms,reduced.matches)
      this.applyQuiet()
      this.dirty=true
    }
    if(this.ticks && edit) {
      const s=this.sprites.get(this.wobble), p=edit.items.find(p=>p.id===this.wobble)
      if(s && p) s.rotation=p.rot*rad+(this.ticks%6<3?-1:1)*.006*(this.ticks-1)
      this.ticks--;this.dirty=true
    }
    if(this.dirty){this.app.render();this.dirty=false}
  }
  sketchBoard(editor:Editor){
    // Render a clean edit frame at board scale without changing the saved build.
    const {offset,zoom,tracking}=this
    try{
      this.fit()
      this.sync(new Editor(editor.level,{parts:[],joints:[]},()=>{}))
      for(const layer of [this.plan,this.best,this.guide,this.pins,this.trace,this.scraps.layer,this.teach.layer,this.missMark.layer,this.reaction.layer,this.forces.under,this.forces.over]){
        if(layer)layer.visible=false
      }
      return this.snapshot()
    }finally{
      this.offset=offset
      this.zoom=zoom
      this.tracking=tracking
      this.pins.visible=this.scraps.layer.visible=this.teach.layer.visible=this.missMark.layer.visible=this.reaction.layer.visible=this.forces.under.visible=this.forces.over.visible=true
      this.sync(editor)
    }
  }
  snapshot(){
    const out=document.createElement('canvas')
    out.width=960;out.height=480
    // The bill shows this run alone.
    const others=[this.lastTry.layer,this.lastTry.label,this.trace].filter(l=>l.visible)
    for(const l of others)l.visible=false
    this.app.render()
    out.getContext('2d')!.drawImage(this.canvas,0,0,960,480)
    for(const l of others)l.visible=true
    this.dirty=others.length>0
    return out
  }
}
