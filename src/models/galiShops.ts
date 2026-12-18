import type { Model } from './model'
import { blue, brass, canopy, chips, dark, dice, iron, ivory, pi, potted, rail, shadow, shutters,
  teak, tide, turn, wire, type Point } from './galiCraft'
import { teaBar } from './galiTrades'

const lime='#e0c494',turmeric='#d9953b',indigo='#324f54:wood'

function bougainvillea(m:Model) {
  const rand=dice(7382)
  for(const [spread,drop] of [[-98,44],[-78,119],[-31,75],[22,94],[62,41],[87,26]]) {
    let stem:Point=[0,0,0]
    for(let i=1;i<=7;i++) {
      const t=i/7
      const x=t*spread+rand()*17,y=drop*t*t-22*Math.sin(t*pi),z=-20*t+9*rand()
      const next:Point=[x,y,z]
      m.rod(stem,next,1.75-t,dark,4)
      stem=next
      for(let j=0;j<4;j++) {
        const a=rand()*pi*2,q=Math.cos(a),s=Math.sin(a)
        const u=x+q*11,v=y+s*11,w=z-8*rand()
        const green=['#406235','#628542','#78973d','#3f653a'][j]
        const tip:Point=[u+q*12,v+s*12,w+3],mid:Point=[u,v,w-1]
        for(const k of [-1,1]) {
          const base:Point=[u-q*4+s*6*k,v-s*4-q*6*k,w]
          const edge:Point=[u+q*3+s*5*k,v+s*3-q*5*k,w+.5]
          m.tri(stem,base,mid,green)
          m.tri(base,edge,mid,green)
          m.tri(edge,tip,mid,green)
        }
      }
      if(i%3!==1&&rand()>.25)for(let j=0;j<8;j++) {
        const a=rand()*pi*2,q=Math.cos(a),s=Math.sin(a)
        const u=x+q*10,v=y+s*10,w=z-16
        const bract=['#c1294e','#e33865','#ff7364'][j%3]
        m.quad([x,y,w+4],[u+s*5,v-q*5,w],[u+q*5,v+s*5,w-2],[u-s*5,v+q*5,w+1],bract)
      }
    }
  }
}

function stoop(m:Model,x:number,z:number,w:number,d:number) {
  m.box(x,539,z+d/2-26,w+66,22,d+53,'#9f7660:brick')
  m.box(x,522,z+d/2-15,w+41,19,d+31,'#ba9272:brick')
  m.box(x,512,z+d/2-16,w+45,6,d+33,'#d2af86:brick')
}

function cloth(m:Model,x:number,y:number,z:number,w:number,h:number,paint:string) {
  m.group(x,y,z,0,()=>{
    for(let i=0;i<6;i++) {
      const a=w*i/6,b=w*(i+1)/6,l=i%2?-2:3,r=1-l
      const at=(u:number,d:number,t:number):Point=>[u,t*h+Math.sin(u)*t*2,d-5*t]
      m.quad(at(a,l,0),at(b,r,0),at(b,r,1),at(a,l,1),paint)
      for(const k of [.74,.82])m.quad(at(a,l-.6,k),at(b,r-.6,k),at(b,r-.6,k+.035),at(a,l-.6,k+.035),ivory)
    }
  },.042)
}

function board(m:Model,s:string,w:number,h:number,bg:string,ink:string) {
  m.box(0,0,0,w+15,h+16,11,dark)
  m.box(0,0,-6,w+9,h+10,4,'#d49d57:wood')
  m.box(0,0,-9,w+5,h+6,4,bg)
  m.sign(s,0,0,-12,w,h,ink,bg)
  for(const x of [-1,1])for(const y of [-1,1])
    m.rod([x*(w/2-1),y*(h/2-1),-15],[x*(w/2-1),y*(h/2-1),-10],2.4,brass,6)
}

function bulb(m:Model,x:number,y:number,z:number,drop:number) {
  m.rod([x,y,z],[x,y+drop,z],1.4,iron,4)
  turn(m,x,z,[[y+drop-6,5],[y+drop+1,7],[y+drop+9,20],[y+drop+11,20]],
    [iron,'#476a61:tin',brass],10)
  m.ball(x,y+drop+14,z,8,10,8,'#ffe2a2:lamp')
}

export function teaHouse(m:Model) {
  m.group(-18,0,131,-.022,()=>{
    stoop(m,0,0,289,348)
    m.box(0,36,170,284,292,340,'#b3603b')
    m.box(0,345,224,284,331,108,dark)
    m.box(135,345,155,20,331,313,'#b3603b')
    m.box(-142,344,69,19,337,283,teak)
    // A recessed, nearly dark pantry makes the hammered brass kettle read.
    m.box(0,329,162,236,213,18,shadow)
    for(const shelf of [283,358,425])m.box(0,shelf,143,230,7,47,teak)
    const rand=dice(14)
    for(let i=0;i<9;i++) {
      const x=-99+i*24,h=25+rand()*23,y=i<5?280:355
      m.rod([x,y,134],[x,y-h,134],10,i%2?brass:'#95482b:tin',7)
      m.rod([x,y-h,134],[x,y-h-4,134],10,iron,7)
    }
    m.box(-53,321,149,94,57,8,teak)
    m.sign('चाय   १०',-53,321,144,87,48,ivory,'#313d33')
    for(const x of [-130,130]) {
      m.box(x,339,-13,15,343,22,dark)
      for(const y of [205,222,477])m.box(x,y,-13,20,8,28,'#b37944:wood')
    }
    m.group(0,446,-5,0,()=>teaBar(m))
    bulb(m,-89,182,32,63)
    bulb(m,78,182,54,76)
    m.box(0,172,-11,302,28,37,blue)
    m.box(0,155,-17,309,7,42,'#cc9c58:wood')
    canopy(m,-11,167,-22,286,82,48,['#a84426:cloth','#b14c2b:cloth','#b14c2b:cloth'],9)
    shutters(m,28,18,0,116,167,blue,1.04,11)
    rail(m,-1,117,0,307,67,teak,70)
    potted(m,93,115,-32,25,59)
    m.group(92,38,-81,0,()=>bougainvillea(m))
    cloth(m,-74,42,-76,78,111,'#cd8d32:cloth')
    // Side return, angled hinge and the painted sign suspended on two hooks.
    m.group(146,0,166,-pi/2,()=>{
      shutters(m,-6,356,0,217,277,'#715b41:wood',.022,15)
      shutters(m,-8,31,0,107,150,blue,.49,9)
      m.box(0,158,0,329,17,24,teak)
      m.box(0,486,-8,310,33,8,'#603536')
    })
    m.rod([107,130,-32],[268,130,-32],4.3,iron)
    m.rod([149,82,-32],[235,130,-32],3.2,iron)
    for(const x of [164,243])m.rod([x,129,-32],[x,171,-32],2.1,iron,5)
    m.group(204,207,-32,-.18,()=>board(m,'चाय',129,78,'#933520','#fbe6b5'),-.044)
  })
}

function kite(m:Model,x:number,y:number,z:number,w:number,angle:number,colors:string[]) {
  m.group(x,y,z,0,()=>{
    const points:Point[]=[[0,-w,0],[w,0,0],[0,w,0],[-w,0,0]]
    for(let i=0;i<4;i++)m.tri(points[i],points[(i+1)%4],[0,0,-5],colors[i%colors.length])
    m.tri([0,w*.81,-.8],[-w*.28,w*1.13,0],[w*.28,w*1.13,0],colors[0])
    m.rod([0,-w,-5],[0,w,-5],1,teak,4)
    wire(m,[-w,0,-5],[w,0,-5],-w*.4,.9,teak,6)
  },angle)
}

export function kiteShop(m:Model) {
  m.group(1206,0,112,.078,()=>{
    stoop(m,0,0,285,448)
    m.box(0,195,215,287,629,430,'#c0784c')
    m.box(0,370,-3,259,282,18,dark)
    m.box(0,370,-14,238,270,12,indigo)
    for(let i=0;i<16;i++)m.box(0,245+16*i,-22,232,14,9,blue,0,0,-.32)
    m.box(0,211,-19,313,13,56,teak)
    m.group(-117,157,-39,.08,()=>board(m,'पतंग',174,65,'#235453','#f4cf83'),.024)
    shutters(m,-18,-3,0,122,147,'#702f23:wood',1.76,9)
    rail(m,-1,88,0,302,69,teak)
    m.box(-132,312,-13,26,402,24,teak)
    m.box(-132,311,-29,9,393,7,'#ab693d:wood')
    potted(m,-80,86,-37,27,48)
    m.group(-146,0,215,pi/2,()=>{
      m.box(0,350,0,410,310,14,'#934934')
      m.box(0,487,-11,418,41,18,'#633e32')
      shutters(m,5,361,-10,238,212,blue,.26,14)
      shutters(m,-84,16,-5,104,141,teak,1.93,9)
      shutters(m,89,16,-5,104,141,teak,.31,9)
      rail(m,0,109,0,422,65,teak)
      potted(m,154,106,-30,29,62)
      canopy(m,0,184,-14,419,112,48,['#e8cd94:cloth','#b8603b:cloth'],13)
      m.box(0,168,-7,445,17,25,indigo)
    })
    m.rod([-243,219,-35],[-2,219,-35],3.8,teak)
    m.rod([-133,140,-31],[-231,219,-35],2.5,teak)
    for(const [x,y,w,a] of [[-209,294,44,.18],[-102,336,55,-.08],[7,281,38,.3]]) {
      m.rod([x,220,-36],[x,y,-36],.9,iron,4)
      kite(m,x,y,-37,w,a,x===-102?['#eeaf37','#a03820','#c35126','#e5932e']:[ivory,'#43887e'])
    }
  })
}

function tank(m:Model,x:number,y:number,z:number) {
  for(const k of [-1,1])m.box(x+37*k,y-29,z,8,59,52,teak)
  m.box(x,y-53,z,137,11,105,teak)
  turn(m,x,z,[[y-58,54],[y-147,54],[y-161,32],[y-161,0]],['#546160:tin',iron,iron],12)
  for(let i=0;i<3;i++)m.rod([x,y-74-i*32,z],[x,y-80-i*32,z],56,iron,12)
  m.rod([x+53,y-75,z],[x+89,y-75,z],4,'#815436:tin')
  m.rod([x+89,y-75,z],[x+89,y+56,z],4,'#815436:tin')
}

export function innerLane(m:Model) {
  m.group(178,0,510,-.12,()=>{
    stoop(m,0,0,361,348)
    m.box(0,222,168,357,574,336,turmeric)
    m.box(0,419,-1,354,183,8,'#ac6042')
    m.box(0,-65,168,370,16,354,lime)
    m.box(0,-82,168,348,22,329,'#d99247')
    m.box(-31,-131,196,189,94,132,lime)
    m.box(-31,-181,196,204,8,141,teak)
    m.box(-25,-127,126,45,58,4,indigo)
    for(const x of [-84,81])shutters(m,x,50,-3,92,139,x<0?blue:indigo,x<0?.13:1.46)
    rail(m,0,132,-7,350,77,indigo)
    cloth(m,23,63,-92,91,103,'#ad4332:cloth')
    m.box(0,210,-4,374,20,33,teak)
    canopy(m,0,209,-9,360,95,51,['#28786c:cloth','#358273:cloth'],8)
    shutters(m,0,361,-8,258,280,teak,.31,11)
    m.group(180,0,167,-pi/2,()=>{
      m.box(0,485,-2,325,51,6,'#ac6042')
      shutters(m,-4,381,0,123,246,teak,.11)
      m.box(0,212,0,350,22,24,teak)
      shutters(m,64,70,0,102,143,blue,.4)
      chips(m,-83,331,-2,102,180,'#dbac6e',21)
    })
  })
  m.group(1029,0,589,.091,()=>{
    stoop(m,0,0,330,360)
    m.box(0,177,178,329,668,356,lime)
    m.box(0,362,-3,330,295,13,'#528b82')
    m.box(0,483,-11,329,56,20,indigo)
    m.box(0,-151,178,345,18,366,ivory)
    tank(m,53,-159,181)
    m.box(-37,-68,-5,237,103,11,'#bb895e')
    for(let i=0;i<6;i++)m.box(-139+i*41,-68,-12,22,91,9,indigo)
    shutters(m,-31,82,-4,141,146,blue,1.18)
    rail(m,-18,163,-6,306,71,blue)
    potted(m,-109,161,-39,24,69)
    m.box(0,214,-3,356,15,35,teak)
    canopy(m,-12,212,-23,337,109,62,['#bb512d:cloth','#c75d37:cloth','#edd198:cloth'],10)
    m.box(-31,400,-17,159,220,20,dark)
    m.box(-32,396,-30,132,218,9,shadow)
    for(const x of [-134,81])m.box(x,397,-27,41,216,19,blue)
    // Folded cotton bolts and handwoven lengths under the cloth merchant's awning.
    m.box(-44,477,-63,169,63,70,teak)
    m.box(-44,445,-63,179,9,77,dark)
    const fabrics=['#d47433:cloth','#d6ab60:cloth','#a74932:cloth','#618f89:cloth','#e2cc9d:cloth']
    for(let i=0;i<3;i++) {
      for(let j=0;j<[4,6,3][i];j++)
        m.box(-100+56*i+Math.sin(j*7)*3,435-10*j,-64,52,10,63,fabrics[(j+i*2)%5],.12*Math.sin(j))
    }
    cloth(m,-114,439,-106,57,49,'#2f7474:cloth')
    cloth(m,-10,281,-48,33,135,'#be663b:cloth')
    cloth(m,22,281,-47,31,178,'#db9d42:cloth')
    potted(m,70,508,-63,32,85)
    m.group(-166,0,180,pi/2,()=>{
      m.box(0,485,-3,355,52,9,'#528b82')
      shutters(m,45,45,0,106,174,blue,1.32)
      shutters(m,-56,367,0,110,223,blue,.31)
      chips(m,94,381,-2,102,243,'#b58a5e',25)
      m.box(0,188,0,379,23,33,ivory)
    })
  })
}
