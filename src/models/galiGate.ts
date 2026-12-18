import type { Model } from './model'
import { blue, brass, chips, dark, iron, ivory, pi, potted, rail, shutters, teak, turn, type Point } from './galiCraft'

const limestone='#e3b67c',oxide='#b94b2c',copper='#35807a:tin',seam='#194b49:tin'

function dial(m:Model) {
  m.group(0,75,-43,0,()=>{
    const drum=(z:number,r:number,d:number,col:string) =>
      m.rod([0,0,z],[0,0,z-d],r,col,40)
    drum(0,112,11,dark)
    drum(-9,108,10,seam)
    drum(-18,98,5,brass)
    drum(-22,93,3,'#f6e4b3')
    for(let i=0;i<60;i++) {
      const a=2*pi*i/60,x=Math.sin(a),y=-Math.cos(a),major=i%5===0
      if(major) {
        m.box(75*x,75*y,-27,i%15===0?8:5,22,3,'#3e3529',0,a)
      } else m.quad([x*83-y,y*83+x,-26],[x*89-y,y*89+x,-26],
        [x*89+y,y*89-x,-26],[x*83+y,y*83-x,-26],'#856445')
    }
    for(const [a,h,z] of [[-.91,49,-31],[1.14,71,-35]]) {
      m.group(0,0,z,0,()=>{
        m.box(0,-h*.31,0,7,h,4,iron)
        m.tri([-7,-h*.72,-2],[0,-h,-2],[7,-h*.72,-2],iron)
      },a)
    }
    m.rod([0,0,-42],[0,0,-24],8,brass)
  },.022)
}

function chhatri(m:Model) {
  m.box(0,-54,-21,292,14,270,seam)
  m.box(0,-65,-21,303,9,276,copper)
  for(const x of [-72,72])for(const z of [-78,41]) {
    m.box(x,-104,z,10,88,10,teak)
    m.box(x,-134,z,19,16,19,limestone)
    m.box(x,-77,z,18,19,18,limestone)
    m.rod([x*.54,-144,z],[x,-114,z],5,teak,4)
  }
  m.box(0,-145,-18,192,12,178,teak)
  turn(m,0,-22,[[-151,124],[-155,124],[-163,82],[-174,78],[-178,82],[-185,70],
    [-207,60],[-226,32],[-238,11],[-245,0]],[seam,copper,seam,brass,copper,copper,copper,copper,copper],16)
  m.rod([0,-235,-22],[0,-259,-22],4,brass,7,1.2)
  m.ball(0,-243,-22,9,13,9,brass)
  // A cast bell, visible through the open pavilion.
  m.rod([0,-146,-19],[0,-130,-19],4,iron)
  turn(m,0,-19,[[-133,0],[-127,18],[-103,22],[-94,33],[-90,33],[-90,0]],
    [brass,'#a1703a:brass',brass,brass,dark])
  m.ball(0,-88,-19,6,7,6,iron,6)
}

// The extrados, inner reveal and stepped trim follow the same hand-cut outline.
function arch(m:Model) {
  const curve=[[0,239],[14,255],[42,267],[50,280],[80,290],[99,307],[101,322],
    [121,335],[134,355],[132,368],[145,381],[151,401],[151,550]]
  for(const side of [-1,1]) {
    const edge=(i:number,z:number,offset=0):Point=>{
      const [x,y]=curve[i]
      return [side*x*(1+offset/151),y-offset*Math.min(1,(550-y)/170),z]
    }
    for(let i=1;i<curve.length;i++) {
      const a=edge(i-1,0),b=edge(i,0)
      m.quad(a,b,edge(i,146),edge(i-1,146),'#8e432d')
      if(a[0]!==b[0]) {
        for(const z of [0,146])m.quad(edge(i-1,z),edge(i,z),[b[0],202,z],[a[0],202,z],oxide)
      }
      m.quad(edge(i-1,-9),edge(i,-9),edge(i,-9,16),edge(i-1,-9,16),limestone)
      m.quad(edge(i-1,-9),edge(i,-9),b,a,ivory)
      m.quad(edge(i-1,-9,16),edge(i,-9,16),edge(i,0,16),edge(i-1,0,16),'#b68052')
      m.quad(edge(i-1,-11,20),edge(i,-11,20),edge(i,-11,24),edge(i-1,-11,24),ivory)
    }
    m.box(side*222,376,73,142,348,146,oxide)
    m.box(side*182,471,-8,22,158,21,limestone)
    m.box(side*169,398,-9,52,13,30,ivory)
    m.box(side*179,534,-8,51,32,21,limestone)
    m.box(side*238,518,-3,97,58,8,'#7e3e32')
    chips(m,side*227,458,-11,55,82,'#d98758',14)
  }
  m.box(0,203,56,604,16,188,limestone)
  m.box(0,190,56,614,10,196,teak)
  m.box(0,222,5,440,6,26,ivory)
}

export function marketGate(m:Model) {
  m.group(615,0,1096,-.042,()=>{
    arch(m)
    m.box(0,74,58,247,240,198,oxide)
    for(const side of [-1,1]) {
      m.box(side*119,73,-43,12,242,14,limestone)
      m.box(side*121,63,-45,3,225,18,ivory)
    }
    dial(m)
    m.group(0,-5,0,0,()=>chhatri(m),0,0,.92)
    // Over the left pier the caretaker has added a turquoise timber gallery.
    m.box(-211,130,69,174,112,161,'#dd9952')
    shutters(m,-213,138,-16,87,87,blue,.44,5)
    rail(m,-207,185,-10,177,53,blue,43)
    m.box(-213,69,49,204,10,193,dark)
    m.box(-213,58,49,209,16,193,'#a35335:tin')
    // Old sandstone outer wall on the right with the plaster still clinging.
    m.box(218,141,74,201,97,168,limestone)
    m.box(216,91,74,209,10,177,ivory)
    m.box(277,74,72,19,38,174,limestone)
    for(let i=0;i<4;i++)m.box(145+32*i,141,-12,11,39,7,dark)
    potted(m,182,86,24,17,37)
    m.rod([-265,54,85],[-255,-109,85],2.6,iron,5)
    m.rod([-298,-96,85],[-212,-96,85],2.7,iron,5)
  })
}
