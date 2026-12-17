import type { Model } from './model'
import { type Pt, cedar, chalk, cord, gold, ink, iron, kite, mouser, petrol, pinwheel, pot, red, saffron, spool, teak } from './chhatCraft'
import { chhatri } from './chhatri'

const sand='#eaab72',lime='#ffdeac',plum='#63363c',aqua='#488e90',terra='#ca694d'

// Wall return and deep shadow box behind the open shutters.
function windowBay(m:Model,x:number,y:number,z:number,w:number,h:number,dye:string,open=false) {
  m.box(x,y,z-2,w+14,h+14,8,lime)
  m.box(x,y,z-7,w,h,5,ink)
  m.box(x,y+.5*h+5,z-7,w+25,8,20,cedar)
  m.box(x,y-.5*h-7,z-10,w+27,7,27,teak)
  if(open){
    m.box(x,y-h*.09,z-10,w*.94,h*.76,2,'#ca5724:lamp')
    m.box(x-w*.115,y-h*.06,z-11.2,w*.46,h*.7,1,'#ef7d29:lamp')
    for(const dx of [-.36,-.13,.1,.33])m.box(x+w*dx,y,z-12,3,h,4,teak)
    m.box(x,y-h*.15,z-13,w,4,5,teak)
    m.box(x,y+h*.29,z-13,w,5,5,teak)
  }
  for(const f of [-1,1])m.group(x+.5*w*f,y,z-12,f*(open?(f===1?-2.36:-1.85):-.08),()=>{
    const offset=-f*w*.25
    m.box(offset,0,0,w*.48,h,5,dye)
    for(let i=0;i<6;i++)m.box(offset,(i-2.5)*h*.143,-3,w*.39,h*.105,4,dye,0,0,-.28)
    m.box(offset,0,-4,w*.46,h*.067,3,teak)
    m.ball(1.64*offset,0,-7,2.2,2.2,2.2,gold,5)
  })
}

// Projecting teak balcony. Build the sloping shade from individual folded
// cloth panels, with the sewn returns and the underside of the rafters visible.
function balcony(m:Model,x:number,y:number,z:number,w:number,dye:string,edge:string) {
  m.group(x,y,z,0,()=>{
    m.box(0,0,-31,w,10,67,teak)
    m.box(0,-6,-31,w+5,5,68,sand)
    for(const f of [-1,1]){
      const end=f*(w/2-8)
      m.box(end,-69,-57,6,125,6,cedar)
      m.box(end,-32,-32,5,4,57,teak)
      m.box(end,-31,-55,8,8,8,gold)
      m.box(end,22,-21,10,52,11,teak,0,0,.79)
      m.box(end,-130,-38,6,6,94,teak,0,0,.3)
      m.box(end,-109,-27,5,56,6,teak,0,0,.92)
    }
    m.box(0,-33,-58,w-10,5,6,teak)
    const bays=Math.round(w/13)
    for(let j=1;j<bays;j++)m.box((j/bays-.5)*(w-16),-20,-58,4,24,5,cedar)
    const n=Math.round(w/29),pitch=(w+20)/n
    for(let i=0;i<n;i++){
      const u=i*pitch-w*.5-10,v=u+pitch,dip=3+Math.sin(i*7)*2
      const a:Pt=[u,-145,-2],b:Pt=[v,-145,-2]
      const c:Pt=[v,-117,-85],d:Pt=[u,-117,-85],e:Pt=[(u+v)*.5,-117+dip,-86]
      m.tri(a,b,e,dye)
      m.tri(b,c,e,dye)
      m.tri(a,e,d,dye)
      m.quad(d,c,[v,-108,-85],[u,-108,-85],edge)
      m.tri([u,-108,-85],[v,-108,-85],[(u+v)/2,-103,-85],edge)
    }
    m.box(0,-116,-82,w+22,5,5,cedar)
  })
}

function parapet(m:Model,x:number,y:number,z:number,w:number,h:number,col:string) {
  m.box(x,y-h*.5,z,w,h,13,col)
  m.box(x,y-h,z,w+3,5,19,lime)
  for(const f of [-1,1]){
    m.box(x+f*(w*.5-7),y-h*.55,z,17,h*1.1,17,col)
    m.box(x+f*(w*.5-7),y-h*1.1,z,21,5,21,lime)
  }
}

function plaza(m:Model) {
  m.box(0,233,0,356,466,360,'#a34638')
  m.box(0,17,0,365,15,372,plum)
  m.box(0,5,0,380,11,380,lime)
  // The terrace is inlaid with a square of folded patangs. Joints between
  // the clay tiles remain visible around the dais.
  const tones=['#ebbf77','#fadf95','#ffe6ae','#eab679']
  for(let i=0;i<10;i++)for(let j=0;j<10;j++){
    if(i>2&&i<7&&j>2&&j<8)continue
    m.box((i-4.5)*38,-1,(j-4.5)*38,37,3,37,tones[(i*7+j*j)%4])
  }
  for(let i=0;i<4;i++)m.group(0,0,0,i*Math.PI/2,()=>{
    const a:Pt=[-185,-3,-185],b:Pt=[-80,-3,-185],c:Pt=[-86,-3,-86],d:Pt=[-185,-3,-80]
    m.tri(a,b,c,i%2?petrol:red)
    m.tri(a,d,c,i%2?saffron:aqua)
    m.tri([-80,-3.35,-185],[-130,-3.35,-130],[-80,-3.35,-85],chalk)
    m.tri([0,-3,-75],[-77,-3,-138],[0,-3,-185],petrol)
    m.tri([0,-3,-75],[77,-3,-138],[0,-3,-185],red)
    if(i===2||i===3)parapet(m,20,0,-180,286,20,terra)
    if(i===0)parapet(m,125,0,-180,104,18,terra)
  })
  windowBay(m,-116,86,-180,50,77,petrol)
  windowBay(m,34,99,-180,93,94,petrol,true)
  balcony(m,34,148,-180,183,'#f6a02b:cloth','#ffedba:cloth')
  pot(m,-32,140,-211,12,red)
  m.group(-178,0,0,Math.PI/2,()=>{
    windowBay(m,-72,94,0,64,99,teak)
    windowBay(m,52,94,0,51,99,teak)
  })
  // The descent is aligned with the west side, turning into a shady lane.
  for(let i=0;i<12;i++){
    const h=111-i*9,x=-196-14*i
    m.box(x,112-h*.5,-61,14.2,h,106,terra)
    m.box(x,112-h,-61,15.5,4,109,i%3===0?chalk:sand)
    m.box(x,96-h,-13,14.5,35,12,terra)
    if(i%3===0||i===11)m.box(x,94-h,-111,4,36,4,teak)
  }
  m.box(-273,23,-13,204,5,17,lime,0,-.573)
  m.box(-273,15,-111,198,4,5,cedar,0,-.573)
  m.box(-273,18,-112,194,1.8,2.5,gold,0,-.573)
  m.box(-290,302,-65,220,382,168,'#37757a')
  m.box(-290,113,-65,226,8,174,terra)
  m.box(-290,119,-65,222,6,172,teak)
  windowBay(m,-304,187,-149,76,78,petrol)
  pot(m,-372,109,-68,17,'#b94d39')
  pot(m,126,-3,-145,14,'#db6039')
  pot(m,151,-3,-128,10,petrol)
  m.group(0,-2,24,0,()=>chhatri(m))
}

function horizon(m:Model) {
  // The lane drops well below the playfield. Close the ground all the way
  // to the rear, including the slivers seen from a low tracking position.
  m.box(600,803,1150,3540,35,2060,'#302339')
  m.box(315,671,606,338,273,195,'#412a3e')
  m.box(315,534,606,360,13,205,teak)
  m.box(902,710,715,304,240,230,plum)
  const far=['#a26269','#7b4659','#cc7258','#824058','#b36461']
  for(let i=0;i<17;i++){
    const x=218*i-1190,y=[293,338,309,253,292,362,318,382,338,312,285,342,375,326,283,332,309][i]
    const z=1600+(i%3)*120,dye=far[(i*3)%5]
    m.box(x,y+320,z,232,640,205,dye)
    m.box(x,y,z,237,12,214,dye)
    m.box(x+i%2*110-65,y-33,z,102,67,113,dye)
    if(i%4===0){
      m.rod([x+24,y,z],[x+24,y-62,z],30,dye,8)
      m.rod([x+24,y-62,z],[x+24,y-74,z],31,dye,8,14)
    }
    if(i%5===1){
      m.box(x+56,y-70,z,5,142,5,plum)
      m.box(x+56,y-121,z,86,4,4,plum,-.25,.22)
      for(let t=-2;t<=2;t++)m.box(x+56+t*17,y-121+t*4,z+t*4,3,3,68-5*t,plum,-.25)
    }
  }
  for(const [x,y,z,w] of [[-222,362,975,342],[28,292,1090,225],[249,387,910,223],[491,459,1050,277],[970,363,1090,290],[1200,257,994,187],[1452,321,1162,331],[1709,314,899,160]]){
    const wall=x>1100?'#844653':(x===249?'#544864':'#a95b51')
    m.group(x,y,z,.37*Math.sin(x),()=>{
      m.box(0,237,0,w,474,216,wall)
      m.box(0,0,0,w+16,12,241,'#d49472')
      m.box(-w*.25,-29,14,w*.42,59,123,wall)
      if(x===249||x===970){
        m.rod([39,-6,0],[39,-73,0],36,plum,10)
        m.rod([39,-73,0],[39,-81,0],37,plum,10,19)
        m.box(18,-5,0,121,9,92,plum)
      }else{
        m.box(30,-35,7,122,70,144,wall)
        m.box(30,-75,7,148,9,161,plum,0,0,.16)
        m.box(30,-73,52,121,21,48,wall)
        for(const f of [-1,1])m.tri([30+f*61,-68,-59],[30+f*61,-87,76],[30+f*61,-68,76],wall)
      }
      for(const dx of [-.29,-.06,.17]){
        m.box(dx*w,61,-110,w*.132,59,9,'#321d35')
        m.box(dx*w,31,-120,w*.15,6,31,wall)
      }
    })
  }
  m.rod([109,298,942],[109,238,942],4,plum,6)
  cord(m,[109,247,942],[295,312,883],38,1.5,plum)
  cord(m,[108,252,946],[295,312,883],54,1.6,plum)
}

function workshop(m:Model) {
  m.box(-24,400,266,408,393,350,aqua)
  m.box(-24,206,265,433,15,376,teak)
  m.box(-24,194,265,441,11,384,chalk)
  // The open serving hatch displays the reels end-on. Cane and uncut
  // paper sit behind them, recessed under the counter's projecting sill.
  m.box(39,331,81,200,181,20,teak)
  m.box(39,331,70,177,158,5,'#472633')
  m.box(39,250,64,210,11,45,cedar)
  m.box(39,257,68,171,6,4,'#fc8c29:lamp')
  for(const y of [327,409]){
    m.box(39,y,49,187,8,50,cedar)
    m.box(39,y+5,29,191,5,10,teak)
  }
  for(const x of [-55,133]){
    m.box(x,329,59,10,171,19,cedar)
    m.box(x,424,61,15,35,18,teak,0,0,.8)
  }
  for(let i=0;i<5;i++){
    const shade=[red,saffron,aqua,chalk,red][i]
    m.box(i*8-28,360,60,6,74,12,shade,0,-.1-i*.02)
  }
  spool(m,-3,305,42,18,saffron,-.26)
  spool(m,76,305,48,18,'#059895',.59)
  spool(m,36,385,39,20,red,.23)
  spool(m,101,389,46,16,'#334f84',1.31)
  m.group(180,0,277,-Math.PI/2,()=>{
    windowBay(m,14,317,0,79,91,petrol,true)
    windowBay(m,-97,317,0,65,91,petrol)
  })
  // A lean-to with the wooden roof trusses and a torn sheet of striped
  // canvas projecting over the open front. The stock hangs from the beam.
  m.box(-54,100,366,343,179,40,petrol)
  m.box(-26,15,253,368,19,281,cedar,0,0,.11)
  m.box(-26,4,253,378,10,291,petrol,0,0,.11)
  for(const x of [-150,26,148]){
    m.box(x,106,133,11,180,11,teak)
    m.box(x,175,133,17,26,17,cedar)
    m.box(x,67,166,10,87,8,teak,0,0,-.77)
  }
  m.box(-33,34,130,375,14,17,teak)
  for(let i=0;i<9;i++){
    const x=-212+42*i,dye=i%2?'#fff1c8:cloth':'#c84534:cloth'
    m.quad([x,16,135],[x+42,16,135],[x+42,57,39],[x,57,39],dye)
    m.quad([x,57,39],[x+42,57,39],[x+42,78,39],[x,78,39],dye)
    m.tri([x,78,39],[x+42,78,39],[x+21,86,41],dye)
  }
  m.rod([-214,57,40],[166,57,40],3,teak)
  for(const [x,y,r,c] of [[-32,114,47,red],[41,110,41,saffron],[102,124,36,petrol]] as const){
    cord(m,[x,32,152],[x,y-r,152],0,.8,gold,1)
    kite(m,x,y,152,r,c,chalk,-.31,-.17)
  }
  m.box(55,217,66,174,51,9,teak)
  m.sign('पतंग घर',55,216,60,166,43,chalk,'#a63f28')
  pot(m,158,189,106,15,red)
  spool(m,70,169,103,19,red,.45)
  // An outside drain with a pair of brass saddles.
  m.rod([160,222,79],[160,526,79],5,iron,8)
  for(const y of [261,417])m.rod([160,y,79],[160,y+7,79],7,gold,8)
  m.rod([160,526,79],[183,544,67],5,iron,8)
  // Split bamboo for the next batch leans in a bundle against the return.
  for(let i=0;i<9;i++){
    const end:Pt=[181+i*3,548,115+i*2]
    const tip:Pt=[185+(i%4)*10,378+Math.sin(i*2)*27,191+i*2]
    m.rod(end,tip,2.9,i%2?cedar:'#d8994c:wood',5,2.2)
  }
  m.rod([199,465,163],[199,474,159],17,red,8)
  pot(m,189,550,61,30,'#b65635')
  pot(m,237,550,48,16,'#d28a48')
}

function laundry(m:Model) {
  const a:Pt=[875,144,316],b:Pt=[1232,42,95]
  m.rod([875,359,316],[875,73,316],5,teak,8)
  m.box(875,337,329,15,13,33,cedar)
  m.rod([875,339,316],[875,347,316],6.8,gold,8)
  pinwheel(m,875,78,300,27)
  m.rod([1232,203,95],b,5,teak,8)
  const at=(t:number):Pt=>[875+357*t,144-102*t+101*t*(1-t),316-221*t]
  cord(m,a,b,25.25,1.4,teak)
  // Cloth catches a breeze: pinched at the line, softly fluted and lifted
  // at the hem. The border follows the changing lengths of the pleats.
  for(const [start,w,h,dye,trim] of [[.07,.14,73,'#f8b633:cloth',red],[.245,.235,121,'#cd3435:cloth',saffron],
    [.48,.129,64,'#fff4c9:cloth',petrol],[.68,.18,88,'#216969:cloth',chalk],[.88,.095,57,'#f2aa46:cloth',red]] as const){
    const point=(u:number,v:number):Pt=>{
      const [x,y,z]=at(start+w*u),s=Math.sin(15*u+v)
      return [x-23*v*v+4*s*v,y+h*v+6*u*v+2.5*s*v,z-21*v*v+6*s*(v+.2)]
    }
    for(let i=0;i<9;i++){
      const u=i/9,t=(i+1)/9,ys=[0,.51,.87,.92,1]
      for(let j=1;j<ys.length;j++){
        const y=ys[j],p=ys[j-1]
        m.quad(point(u,p),point(t,p),point(t,y),point(u,y),j===3?trim:dye)
      }
    }
    for(const u of [.05,.93]){
      const [x,y,z]=point(u,0)
      m.box(x,y,z,4,13,5,cedar,0,.17)
    }
  }
}

function tank(m:Model,x:number,y:number,z:number) {
  for(const f of [-1,1]){
    m.box(x+f*44,y-18,z,19,36,85,plum)
    m.box(x+f*44,y-37,z,27,6,99,lime)
  }
  m.rod([x,y-39,z],[x,y-147,z],68,iron,22,69)
  m.rod([x,y-147,z],[x,y-166,z],70,iron,22,37)
  m.rod([x,y-165,z],[x,y-173,z],38,petrol,16)
  for(let i=0;i<4;i++){
    const h=y-51-i*30
    m.rod([x,h,z],[x,h-6,z],71,'#335b5e:tin',22)
  }
  m.rod([x-63,y-87,z],[x-92,y-87,z],5,cedar)
  m.rod([x-92,y-87,z],[x-92,y-7,z],5,cedar)
  m.rod([x-92,y-7,z],[x-180,y-7,z],5,cedar)
  m.rod([x-94,y-68,z],[x-94,y-68,z-14],3,gold)
  m.box(x-94,y-68,z-15,22,5,4,red,0,-.31)
}

function eastHouse(m:Model) {
  m.box(1084,539,487,460,401,295,'#db7753')
  m.box(1084,337,487,468,14,313,sand)
  windowBay(m,953,419,339,68,83,petrol)
  pot(m,1001,330,355,13,petrol)
  m.box(1225,397,288,378,389,355,lime)
  m.box(1225,202,288,397,16,373,terra)
  m.box(1225,191,288,404,9,382,sand)
  tank(m,1165,187,282)
  windowBay(m,1170,330,110,89,104,red,true)
  balcony(m,1170,392,110,165,'#1f5961:cloth','#edb65c:cloth')
  pot(m,1113,384,77,12,petrol)
  // The folded indigo block-print hangs just clear of the floorboards.
  const hem=(u:number,v:number):Pt=>[1136+66*u-5*v,355+76*v+u*8*v,41+4*Math.sin(13*u+v)-4*v]
  for(let i=0;i<14;i++){
    const u=i/14,t=(i+1)/14
    m.quad([1136+66*u,355,60],[1136+66*t,355,60],hem(t,0),hem(u,0),'#285178:cloth')
    for(const [v,k,c] of [[0,.81,'#2e6391:cloth'],[.81,.85,saffron],[.85,.91,petrol],[.91,.94,chalk],[.94,1,'#2e6391:cloth']] as const){
      m.quad(hem(u,v),hem(t,v),hem(t,k),hem(u,k),c)
    }
  }
  for(const u of [.23,.75])for(const v of [.22,.56]){
    const [x,y,z]=hem(u,v)
    m.box(x,y,z-2,11,11,.7,lime,.25,.78)
    m.box(x,y,z-3,4,4,.7,red,.25,.78)
  }
  m.group(1036,0,233,Math.PI/2,()=>windowBay(m,0,312,0,87,132,petrol))
  parapet(m,1130,187,112,185,36,terra)
  laundry(m)
  pot(m,1027,550,75,21,'#b64a35')
  pot(m,987,550,61,15,petrol,false)
}

function patio(m:Model) {
  m.box(601,590,105,1738,81,240,'#a56650')
  const tile=['#e19c66','#d58f61','#e7a575','#dd986c','#d89366']
  for(let j=0;j<4;j++)for(let i=0;i<20;i++){
    const x=i*80-142+(j%2)*40,z=15+j*60
    m.box(x,551,z,79.1,5,59.1,tile[(i*17+j*31+i*j)%5])
  }
  for(const [x,w] of [[137,280],[560,431],[1034,361]])parapet(m,x,550,205,w,40,terra)
  for(const x of [310,815])m.box(x,520,205,87,6,12,cedar)
  mouser(m)
}

export function buildChhat(m:Model) {
  horizon(m)
  m.group(645,347,564,-.42,()=>plaza(m))
  patio(m)
  workshop(m)
  eastHouse(m)
  cord(m,[693,292,540],[988,28,387],42,.85,teak,19)
  kite(m,988,28,387,53,red,saffron,-.3,.38,5,-.24)
  cord(m,[212,282,636],[397,-37,700],25,.88,teak,15)
  kite(m,397,-37,700,41,petrol,chalk,-.4,.22,3)
}
