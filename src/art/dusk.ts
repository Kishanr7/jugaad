import { Paper } from './paper'
import { neighbours } from './backstreet'

export function horizon(p:Paper) {
  p.glow(754,227,385,'#ffb65f5a')
  p.glow(752,213,156,'#fff9aec0')
  p.oval(758,216,82,82,p.grad(0,140,0,286,'#ffffff','#fffabf'),'#fffbce',3)
  p.path('M554 253 L679 238 Q732 235 739 244 L837 240 L920 253Z M698 265 L820 255 L930 266Z','#ffd28cce')
  p.path('M0 227 L85 196 L166 246 L254 234 L309 275 L428 219 L477 243 L562 206 L668 249 L740 234 L841 264 L1017 176 L1144 239 L1200 202 V500 H0Z','#f1967173')
  p.path('M0 260 L181 285 L330 239 L463 302 L561 276 L595 292 L794 269 L829 282 L1012 215 L1117 250 L1200 213 V500 H0Z','#c6597966')
  // Deep skyline, silhouettes of tiny stairwells, tank stands and aerials.
  for(let i=0;i<28;i++) {
    const x=i*45, y=265+Math.round(Math.sin(i*13.1)*18)+(i*19)%61, w=46+i%3*7
    p.at(x,y,()=>{
      const rose=['#d2657b','#dd717d','#dc7779','#cf6375'][i%4]
      p.box(0,0,w,490-y,rose)
      p.box(0,0,2,91,'#ffb17b')
      if(i%2) p.box(w*.42,-13,w*.44,14,rose)
      if(i%4===1) {
        p.box(4,-20,19,23,rose,3)
        p.box(7,-23,13,6,rose)
      } else if(i%3===0){
        p.line('M24 1 V-40 M16 -31 H30 M16 -34 V-28 M29 -34 V-28',rose,2)
      }
      for(let j=0;j<4;j++) p.box(6+j*10,7,4,9,(j+i)%5?'#9133533d':'#ffd883')
    })
  }
  p.glow(758,331,180,'#ffc15e43')
  p.path('M674 226 L423 420 H245Z M725 230 L443 437 H520Z M753 235 L637 417 H688Z','#fff5b020')
}

export function terraces(p:Paper) {
  const dusk=['#89405f','#a64464','#c05865','#853b60']
  let x=-1
  for(let i=0;x<1200;i++) {
    const w=[78,106,129,70,93][i%5]
    const y=288+Math.min(72,420-Math.abs(620-x))*.25+(i*19)%66
    const wall=dusk[(i*3)%4]
    const side=x<670?1:-1
    p.at(x+(side<0?w:0),y,()=>{
      const roof='M0 0 H'+w+' V'+(495-y)+' H0Z'
      p.shadow(()=>p.path(roof,p.grad(0,0,0,100,wall,'#9e4874')),8,'#7127524a')
      p.path(`M${w} 0 l17 9 v150 h-17 Z`,'#913656')
      p.box(w*.7,0,w*.3,120,'#51305458')
      p.box(w*.69,0,2,121,'#ffb778')
      if(i%3===0) {
        p.box(w*.4,-18,w*.5,19,wall)
        p.box(w*.36,-20,w*.57,3,'#ffae76')
        p.box(12,-21,20,22,'#732d59',3)
        p.box(16,-24,12,7,'#732d59',2)
        p.line('M12 -16 H32 M12 -11 H32','#ce5975',1)
      } else if(i%2) {
        p.line('M11 -2 V-31 M3 -25 H21 M6 -29 V-21 M18 -29 V-21',wall,2)
        p.path(`M${w*.58} -13 q1 20 16 11 Z`,wall)
      }
      p.box(-2,-2,w+5,8,wall)
      p.box(-2,-2,w+5,2,'#ffc177')
      p.path(`M0 6 H${w} V13 L0 21Z`,'#76295177')
      for(let j=0;j<6;j++) {
        const a=w*(.09+(j%3)*.32), b=21+39*Math.floor(j/3)
        const lit=(3*i+7*j)%5===0
        if(lit) p.glow(a+6,b+7,20,'#ff965974')
        p.box(a,b,w*.135,18,lit?'#ffca71':'#6f305c')
        p.box(a+4,b,1.5,18,wall)
        p.box(a-2,b+18,w*.135+4,2,'#e9766c')
      }
      if(i%3===1) {
        p.box(0,39,w,15,wall)
        p.line(`M0 45 H${w} M0 51 H${w}`,'#522b514d',2)
        p.box(11,39,15,11,'#de716d')
        p.box(29,39,13,13,'#b35b7a')
      }
    },0,side,1)
    x+=w-2
  }
  p.box(0,409,1200,191,'#98546f')
  p.glow(647,431,335,'#ffb97870')
  p.glow(758,321,184,'#ffcc6944')
  neighbours(p)
}
