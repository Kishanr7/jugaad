import { bake, type Paper } from './paper'

function bloom(p:Paper,red:boolean){
  const rim=red?'#ff7f3e':'#ffc63c',edge=red?'#6c1b2b':'#9d3110'
  for(let j=0;j<2;j++)for(let i=0;i<9;i++){
    const a=(i+j*.47)*Math.PI/4.5
    p.at(0,0,()=>{
      p.path('M-3 0 Q-12 -13 -5 -17 Q-4 -22 2 -19 Q11 -19 7 -11 L3 0Z',
        p.grad(0,0,0,-21,'#63202b',edge,rim,i<3?'#fff4b0':rim),edge,1)
      p.line('M0 -13L-1 -17',rim,1.5)
    },a,1-.43*j)
  }
  p.oval(0,0,6,6,edge)
  p.oval(2,-2,4,3,rim)
}

// Two lengths of knotted thread at the entrance to the market. The serrated
// leaves fold at the midrib and the flowers are paper rosettes.
export function toran(){
  return bake('toran',820,154,p=>{
    const wire='#281529'
    const y=(x:number)=>13+53*(1-((x-410)/410)**2)
    const thread='M0 13Q410 119 820 13'
    p.line(thread,wire,7);p.line(thread,'#b46026',3)
    for(let i=0;i<28;i++){
      const x=9+i*30
      p.at(x,y(x),()=>{
        const l=i%2===1
        p.path('M0 0Q-23 16 1 61Q27 17 0 0Z',
          p.grad(-14,8,14,16,'#123135',l?'#12574b':'#22403a','#7a8f37'),wire,1.5)
        p.path('M0 0Q-23 16 1 61Z',p.grad(0,4,0,60,'#161f31','#073f36','#255347'))
        p.line('M0 4L1 55M0 17L9 11M0 27L11 18M0 36L8 29','#b69739',1.2)
        p.line('M10 16Q14 24 7 40','#ffe392',1)
      },(x-400)*.00066+Math.sin(i*7)*.17,.74+(i%5)*.073)
    }
    for(let i=0;i<26;i++){
      const x=10+i*32
      p.at(x,y(x)-2,()=>bloom(p,Math.floor((i+2)/3)%2===0),.56*i,.89+.12*Math.sin(i))
    }
    for(const x of [83,410,737]){
      p.at(x,y(x)+17,()=>{
        p.line('M0 0V46',wire,4)
        for(let i=0;i<4;i++)p.oval(0,i*7+1,4,4,i%2?'#fbdd89':'#bd661d',wire,1)
        p.path('M-10 34L0 25L10 34L13 46H-13Z',p.grad(-11,0,12,0,wire,'#ca6322','#ffeaa1','#b57127',wire),wire,2)
        p.line('M-14 45H13','#ffd859',3)
        p.oval(0,51,3,4,'#ffe3a2',wire,1)
        p.glow(4,39,19,'#ff951d64')
      })
    }
  })
}
