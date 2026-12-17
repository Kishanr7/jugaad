import {bake} from './paper'

// Look through the painted wooden screen on the opposite terrace.
export function arch(){
  return bake('window arch',286,236,p=>{
    const rim='#2d1a32',brass='#e59145',light='#ffe38c'
    const opening='M-2 215 H22 Q31 209 32 193 V172 Q57 158 59 127 Q96 102 94 84 Q141 83 164 51 Q187 57 204 35 Q239 36 254 10 L274 4 V-2 H-2Z'
    p.shadow(()=>p.path(opening,rim,rim,5),6,'#391338a4')
    p.line(opening,brass,3.5)
    p.at(-5,-6,()=>{
      p.path(opening,p.grad(18,0,116,117,'#261736','#671f3c','#b84437','#612243'),rim,3)
      p.line(opening,'#f99a37',3)
      p.at(-5,-6,()=>p.path(opening,p.grad(26,19,70,97,'#251937','#134450','#245b61'),rim,4))
      p.line('M21 173 Q48 149 49 118 Q84 94 84 73 Q129 73 155 41 Q181 43 196 23 Q218 27 239 4',light,2)
      for(let i=0;i<5;i++)p.at(27+i*28,22,()=>{
        p.path('M-11 0L0 -10L11 0L0 11Z',brass,rim,2)
        p.path('M-6 0L0 -6L6 0L0 7Z','#8b2238')
        p.line('M0 -6 L6 0',light,2)
      })
      for(let i=0;i<3;i++)p.at(25+i*28,53,()=>{
        for(let j=0;j<6;j++)p.at(0,0,()=>p.path('M0 0 Q-12 -8 0 -18 Q12 -8 0 0',j%2?'#d37343':'#bf3141',rim,1.8),Math.PI*j/3)
        p.oval(0,0,5,5,light,rim,2)
      })
      p.line('M19 153 V82 Q33 74 54 86 Q31 93 19 133',brass,3)
    })
    for(const [x,y,drop] of [[48,152,32],[114,82,42],[186,49,23],[225,31,24]]){
      p.at(x,y,()=>{
        p.line(`M0 0 V${drop}`,rim,3)
        for(let n=6;n<drop;n+=8)p.oval(0,n,3.2,3.2,brass,rim,1.3)
        p.at(0,drop+8,()=>{
          p.glow(4,7,29,'#ffac4994')
          p.path('M0 -9 Q17 6 0 14 Q-16 5 0 -9',p.light(5,5,14,'#fff8bf','#ff9836','#b8282a'),rim,2)
          p.oval(3,2,1.9,2.7,'#fffcbb')
          p.oval(0,15,3,3,light,rim,1)
        })
      })
    }
    p.box(0,187,38,12,rim,3)
    p.box(0,186,37,7,brass,2,rim,2)
    p.line('M0 187H35',light,1.5)
  })
}
