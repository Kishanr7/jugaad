import { bake, type Paper } from './paper'

// Hand-cut brass and coloured glass on the near side of the workbench.
function pendant(p:Paper){
  const night='#27162b',gilt='#c6722b',sun='#ffe9a3'
  p.line('M0 -118V-40',night,4)
  for(let i=-108;i<-45;i+=13)p.oval(0,i,4,6,'#874736',night,2)
  p.glow(3,5,99,'#f7772c99')
  p.path('M-30 -16L-12 -35L-3 -39L0 -52L4 -39L14 -35L31 -16Z',p.grad(-30,0,27,-9,night,'#603136',gilt,night),night,3)
  p.path('M-24 -16H24L14 29L0 43L-16 30Z',p.light(6,4,32,'#fffcd2','#ffca49','#d83a23'),night,3)
  p.line('M-15 30L-23 -17H24L16 30M-6 31L-9 -16M7 30L13 -16',night,3)
  p.line('M13 -18L8 29M24 -15L16 27',sun,1.5)
  for(const [w,y] of [[32,-20],[22,26],[9,36],[4,44]]){
    p.box(-w,y,w*2,6,p.grad(-w,0,w,0,night,gilt,sun,gilt,night),2,night)
    p.line(`M${-w+3} ${y}h${w*2-5}`,sun,1)
  }
  p.glow(4,3,43,'#ffcb4d87')
  p.oval(6,4,3,8,'#fffde2')
  p.glow(10,1,17,'#fff39384')
  p.oval(0,58,5,11,gilt,night)
}

export function veranda(){
  return bake('pierced-jali',326,730,p=>{
    const ink='#221729',amber='#dc903b',sun='#fff3a9'
    const gold=p.grad(78,190,151,190,'#462032','#9a4328','#f9c977','#7d3930',ink,amber)
    const pillar=p.grad(0,0,134,0,'#140f24','#301b39','#682538','#351728','#101d32')
    const foil='M121 342Q131 270 178 237Q170 176 228 160Q224 114 320 99L320 0H112Z'
    p.path(foil,p.grad(115,95,263,192,'#131d32','#204958','#112139'),ink,7)
    p.line('M117 348Q134 271 181 239Q173 179 232 163Q229 118 320 104',amber,3)
    p.line('M116 306Q126 260 165 230Q158 175 216 152Q211 106 313 87','#be5d2d',8)
    for(let i=0;i<5;i++)p.at(152+[0,1,16,55,114][i],222-i*39,()=>{
      for(let j=0;j<6;j++)p.at(0,0,()=>p.path('M0 0Q-12 -9 0 -18Q12 -9 0 0','#bf5331',ink,1.8),j*Math.PI/3)
      p.oval(0,0,5,5,sun,amber,2)
    })
    p.box(0,0,128,730,pillar,1,ink,5)
    for(const x of [6,106,118])p.box(x,0,6,730,gold,2,ink)
    for(let i=0;i<9;i++)p.at(58,i*89+14,()=>{
      for(let j=0;j<4;j++)p.at(0,0,()=>{
        p.path('M0 -6Q-28 -23 0 -42Q28 -23 0 -6','#111f34',ink,7)
        p.line('M0 -6Q-28 -23 0 -42Q28 -23 0 -6',amber,2)
        p.path('M0 -10L-7 -24L0 -32L7 -24Z','#246673')
        p.line('M-6 -24L0 -32','#68aba0',2)
      },j*Math.PI/2)
      p.oval(0,0,7,7,'#ab372b',amber,2)
      p.oval(1,-2,2,2,sun)
    })
    for(const y of [64,290,579]){
      p.box(0,y,148,34,gold,4,ink,4)
      p.box(0,y+6,151,12,'#652638',1,ink)
      for(let i=0;i<10;i++)p.oval(10+i*15,y+12,4,4,amber,ink,1)
      p.line(`M0 ${y}H145`,sun,2)
    }
    p.at(221,286,()=>pendant(p),-.06)
    p.line('M221 170L221 145',ink,3)
    p.glow(148,297,33,'#ffb45279')
    p.glow(144,578,39,'#ffc25b70')
  })
}
