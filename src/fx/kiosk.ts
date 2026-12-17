import { Container, Sprite, Texture } from 'pixi.js'
import type { Paper } from '../art/paper'
import type { Point } from '../types'
import { FLOOR } from '../parts'
import { card, noise } from '../scenery/bazaarCourt'
import { SetBuilder } from '../scenery/set'

const brass='#efa33a', paper='#fff0ac', ink='#30132a', green='#075856'

// The stall is only a handspan from the lens. Most of the screen movement
// comes from looking past the near corner to the garlands at the far edge.
function flower(p:Paper,x:number,y:number,r:number,pink=false) {
  p.at(x,y,()=>{
    const dark=pink?'#971c3d':'#b33a10', mid=pink?'#e22459':'#fe8912'
    const lit=pink?'#ff7990':'#ffcd2b'
    p.oval(-.13,.16,.99,.94,dark,ink,.1)
    for(let i=0;i<9;i++)p.at(0,0,()=>{
      p.path('M-.3 0 L-.4 -.63 Q-.46 -1.04 -.13 -.97 L.1 -1.13 Q.48 -.95 .33 -.38 L.22 0 Z',mid,dark,.09)
      p.line('M-.29 -.78 L-.08 -.85 L.04 -.89 L.16 -.85',i<4||i>7?paper:lit,.12)
    },i*.698,1+.07*Math.cos(i*x))
    for(let i=0;i<6;i++)p.at(.07,-.1,()=>p.oval(0,-.34,.28,.32,lit,mid,.11),i*Math.PI/3)
    p.oval(.14,-.13,.25,.23,paper)
  },.3*Math.sin(x),r)
}

function leaf(p:Paper,x:number,y:number,length:number,angle:number) {
  p.at(x,y,()=>{
    p.path('M0 0 Q-4 -1 -2 -6 Q-1 -7 0 -10 Q3 -6 2 -3 Q2 -1 0 0Z','#164311','#1d252a',.2)
    p.path('M0 0 Q-4 -1 -2 -6 Q-1 -7 0 -10Z',angle<0?'#4d9b53':'#95ae2b')
    p.line('M0 0 L0 -9 M0 -5 L-1.4 -6.7','#eae87eab',.22)
  },angle,length/10)
}

function bouquet(p:Paper) {
  const r=noise(235)
  p.oval(36,24,26,4,ink)
  for(let i=0;i<18;i++)leaf(p,13+r()*44,22,9+r()*10,r()*2.8-1.4)
  for(let j=0;j<3;j++)for(let i=0;i<6-j;i++){
    const x=16+i*7.5+j*4
    flower(p,x,19-j*4.5+r()*2,4.6+r()*.74,(j+i)%5===2)
  }
  // A thin spun brass thali, picked up by two reflected bands of window light.
  const brasswork=p.grad(9,21,63,18,'#662630','#f0892c','#853c19','#ffcc5d','#fff9c2','#963923')
  p.path('M8 18 Q36 24 64 18 L58 26 Q34 30 14 26Z',brasswork,ink,.74)
  p.line('M9 19 Q36 25 63 19 M14 25 Q36 28 58 25',paper,.82)
  p.line('M12 22 Q38 27 61 22','#6c3030',.75)
  leaf(p,29,21,11,-2.23)
  flower(p,22,22,4.3,true)
  flower(p,29,23,3.4)
}

function tray(p:Paper) {
  const r=noise(948)
  p.box(0,0,132,72,p.grad(0,4,107,81,'#7e3d2d','#ce7039','#f0af60','#7a2d24'))
  for(let i=0;i<4;i++){
    p.box(0,18*i,132,1.4,'#491820')
    p.box(0,18*i+1.4,132,.84,'#ffd589')
  }
  for(let i=0;i<118;i++)p.box(r()*134,r()*72,2+r()*14,.2+r()*.4,i%2?'#47133044':'#fff19b58')
  p.path('M0 1 H132 V10 H0Z',green,ink,.6)
  p.line('M0 2 H132 M0 9 H132',brass,1)
  p.line('M1 0 V72 M131 0 V72',ink,2)
  p.line('M2 0 V72 M130 0 V72',brass,1.5)
  p.path('M7 27 L49 4 H128 L131 46 L63 63 L4 50Z','#51223956')
  p.oval(90,35,36,13,'#31142394')
  p.oval(22,16,25,12,'#31142394')
  p.path('M3 70 L74 34 L101 72Z','#33183357')
  // A coiled jasmine garland on the board.
  for(let i=0;i<50;i++){
    const t=i*.213
    p.oval(29+Math.cos(t)*(26-i*.33),42+Math.sin(t)*(20-i*.26),2.8,3.2,
      i%9<2?'#e23740':paper,'#8a543a',.52)
  }
}

function panel(p:Paper) {
  p.box(0,0,132,44,p.grad(0,0,0,41,ink,green,'#0e4449',ink))
  p.box(0,0,132,6,p.grad(0,0,0,6,paper,brass,'#692029',ink))
  p.line('M0 8 H132 M0 10 H132 M0 36 H132',brass,.64)
  for(let i=0;i<11;i++){
    const x=6+i*12
    p.oval(x,2.6,1.22,1.16,paper,ink,.48)
    p.path(`M${x} 12 l4 7 -4 8 -4 -8Z`,brass,ink,.7)
  }
  p.box(0,0,5,44,p.grad(0,0,5,0,ink,brass,paper,brass,ink))
  p.box(127,0,5,44,p.grad(127,0,132,0,ink,brass,paper,brass,ink))
}

function festoon(p:Paper) {
  for(let i=0;i<24;i++){
    const x=6+5.7*i,y=11+Math.sin(i*.276)*9
    p.oval(x-1,y+2,4,4,'#31172ab3')
    if(i%6===2)leaf(p,x,y,13,2.76)
    if(i%4===1)flower(p,x,y,4,i%3===0)
    else for(let j=0;j<3;j++)p.oval(x-2+2*j,y+Math.cos(j)*2,1.9,2.1,
      p.light(x-1+2*j,y-1+Math.cos(j)*2,3,'#fffcea',paper,'#de8936'),'#8f4426',.18)
  }
}

function kiosk(s:SetBuilder) {
  const side=card('stall-side',132,44,2,p=>{
    panel(p)
    p.box(0,0,132,44,'#37112c88')
  },.37)
  for(const x of [444,576])s.quad(side,[x,506,-167],[x,506,-228],[x,550,-228],[x,550,-167])
  s.quad(card('counter',132,72,2,tray,.34),
    [444,506,-167],[576,506,-167],[576,506,-228],[444,506,-228])
  s.face(card('stall-front',132,44,2.2,panel,.48),444,506,-228,132,44)
  s.face(card('leaves',65,30,2.3,p=>{
    for(let i=0;i<9;i++)leaf(p,17+i*4,22,12+7*Math.cos(i),.31*i-1.3)
    for(let i=0;i<8;i++)flower(p,11+5.7*i,15+Math.sin(i*2)*3,4.4,i!==5)
    p.path('M5 15 Q28 23 58 16 L53 23 Q36 31 11 23Z',p.grad(9,15,56,24,ink,'#a55529','#dd9a4d','#602f22'),ink,.83)
    for(let i=0;i<13;i++)p.line(`M${8+i*3.8} ${16+3*Math.sin(i*.25)} l3 6`,brass,.8)
    p.line('M8 17 Q37 24 57 17 M10 20 Q31 27 55 20','#732c21',1.4)
    p.line('M8 16 Q37 23 57 16 M10 19 Q31 26 55 19',paper,.54)
    leaf(p,37,19,10,2.18)
    flower(p,43,19,3.4,true)
  },.42),444,481,-183,65,30)
  s.face(card('marigolds',72,34,2.5,bouquet,.48),502,478,-200,72,34)
  s.face(card('jasmine',144,35,2.3,festoon,.56),438,496,-232,144,35)
}

export class Kiosk extends Container {
  private set?:SetBuilder
  private gleam?:Sprite

  show(offset:Point,zoom:number,step:number,shift:number) {
    const x=(600-offset.x)/zoom+shift
    const y=(300-offset.y)/zoom
    const backScale=zoom*800/(800-167*zoom)
    this.visible=(x-582)*backScale<612&&(478-y)*backScale<312
    if(!this.visible)return
    if(!this.set){
      this.set=new SetBuilder(this)
      kiosk(this.set)
      this.gleam=this.addChild(new Sprite(Texture.from(card('spark',20,20,2,p=>{
        p.glow(10,10,10,'#ffb622c6')
        p.glow(10,10,5,'#fffbdabb')
        p.path('M10 2 L11 9 L17 10 L11 11 L10 18 L9 11 L3 10 L9 9Z','#fffcdc')
      },.33))))
      this.gleam.anchor.set(.5)
    }
    // Keep the highest petals below the contact line. The wheels and the
    // obstacles they ride over must stay visible even at full magnification.
    const k=800/(800-200*zoom),glint=this.gleam!
    const below=Math.max(0,FLOOR-y-(478-y)*k)
    this.position.set(offset.x,offset.y+below*zoom)
    this.scale.set(zoom)
    this.set.camera(offset,zoom,shift)
    // Light travels along the rolled rim as the camera glides by.
    glint.position.set(x+(543+.12*(x-510)-x)*k,y+(499-y)*k)
    glint.width=glint.height=k*14
    glint.alpha=Math.max(0,1-Math.abs(x-540)/65)*(.83+.16*Math.sin(step*.11))
  }
}
