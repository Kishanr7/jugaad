import { bake, Paper } from '../art/paper'
import { pigeon, plant } from '../art/outdoors'
import type { SetBuilder } from './set'

const amber='#ffb348', ochre='#bb5c38', ivory='#ffe3a6', shade='#71354c', blue='#235866'

// The kite maker's terrace stands across the alley, seen from below at
// launch. Its inlay and the pool of shade open up as the balloon rises.
function paving() {
  return bake('kite terrace',560,510,p=>{
    p.box(0,0,560,510,'#eca456')
    for(let y=0;y<10;y++)for(let x=0;x<11;x++)p.at(x*51,y*51,()=>{
      p.box(0,0,49,49,(x+y)%2?'#ffce76':'#dc7952')
      p.path('M25 2 L48 25 L25 48 L2 25Z',x*y%3?'#eba263':ivory)
      p.box(20,20,10,10,x%3?ochre:blue)
    })
    p.path('M146 32H398L431 294L231 480L-3 454V283Z','#83334699')
    p.path('M165 42H409L402 299L167 336Z','#391b4480')
    for(const [x,y] of [[156,306],[267,306],[396,306],[399,55]])p.at(x,y,()=>{
      p.path('M-12 0H16L-158 151L-181 150Z','#47203b87')
      p.oval(0,0,34,15,'#43173571')
    })
    p.box(0,490,560,20,'#f48d3c')
    p.line('M1 495H558M2 506H559',ivory,5)
  })
}

function shop() {
  return bake('kite terrace workshop',560,290,p=>{
    p.box(0,0,560,290,p.grad(62,30,96,263,'#843948','#e07647','#a23d51','#692d4a'))
    for(let i=0;i<5;i++)p.at(12+110*i,34,()=>{
      p.box(0,0,91,224,shade,2,'#fba655',5)
      p.box(10,12,71,185,blue,2,ochre,5)
      for(let j=0;j<8;j++)p.box(16,20+20*j,60,14,(i+j)%7?'#347370':amber)
      p.box(42,12,8,193,'#44294d')
      p.box(-11,204,110,17,ochre)
      p.line('M-11 204H99',ivory,3)
    })
    p.path('M0 0H560V24L0 88Z','#40173296')
    p.box(0,0,560,22,p.grad(0,0,0,22,ivory,'#fb924a',ochre,shade))
    for(let i=0;i<28;i++)p.at(i*20,17,()=>{
      p.path('M0 0H20L10 19Z',i%2?blue:amber)
    })
  })
}

function arcade(lit:boolean) {
  return bake('kite court filigree'+lit,260,200,p=>{
    const wood=lit?ivory:'#e59152'
    const beam=p.grad(0,0,0,110,shade,ochre,wood)
    for(const x of [1,130,259])p.at(x,0,()=>{
      p.path('M-10 12H10L6 90L9 190H-9L-6 90Z',p.grad(-10,0,10,0,shade,ochre,wood,ivory,ochre))
      for(const y of [63,76,168,181,192])p.box(-13,y,26,9,p.grad(0,y,0,y+9,ivory,amber,shade))
    })
    for(const x of [0,130])p.at(x,0,()=>{
      const cut='M0 72V0H130V72H118Q114 57 101 55Q102 43 86 40Q84 29 73 28L65 17L57 28Q46 29 44 40Q28 43 29 55Q16 57 12 72Z'
      p.path(cut,beam,shade,5)
      p.line(cut,wood,3)
      p.at(-8,-9,()=>p.line(cut,ivory,1.7),0,1.12,1.03)
      for(const dir of [-1,1])p.at(65,0,()=>{
        p.line('M12 13Q48 16 50 36Q50 48 42 43Q36 39 44 35 M48 26 Q60 19 54 15 Q49 12 48 19',ivory,2.5)
        p.oval(32,14,5,5,amber)
      },0,dir,1)
    })
  })
}

function cupola() {
  return bake('kite court cupola',340,208,p=>{
    // Hammered copper panels, cut apart along the ribs and dry-brushed
    // toward the sun. Their lower edge disappears behind the fascia.
    const tones=['#503650','#525368','#26767c','#32988a','#6cba94','#b7d38f','#ffdb71','#c56b3c']
    const rib=(i:number)=>`Q${170+15*i} 102 ${170+22*i} 110 Q${170+35*i} 129 ${170+34*i} 162`
    for(let i=-4;i<4;i++){
      const j=i+1
      const panel=`M170 70 ${rib(i)} H${170+34*j} Q${170+35*j} 129 ${170+22*j} 110 Q${170+15*j} 102 170 70Z`
      p.path(panel,p.grad(0,77,0,166,'#ffb550',tones[i+4],tones[i+4],blue),shade,2)
      p.line(`M170 70 ${rib(i)}`,i<1?'#f5bd7a':ivory,2.5)
    }
    p.path('M0 178L35 155H305L340 178Z',p.grad(0,0,340,0,shade,ochre,amber,ivory))
    p.line('M33 154H308 M4 175H336 M170 70V12',ivory,4)
    p.path('M170 14 Q143 6 126 20T81 34 Q116 43 136 31T170 34Z','#e74a36',amber,1.8)
    for(const [y,r] of [[13,6],[49,7],[63,13],[78,23],[87,29]]) {
      p.oval(170,y,r,Math.min(9,r*.6),p.grad(170-r,y,170+r,y,shade,amber,ivory,ochre),ochre,1.3)
    }
    p.box(1,176,338,13,p.grad(0,176,0,189,ivory,amber,ochre,shade))
    for(let j=0;j<17;j++)p.at(10+20*j,187,()=>{
      p.path('M-10 0H10L0 16Z',blue,amber,2)
      p.oval(0,3,3,3,ivory)
    })
  })
}

function roofLife(p:Paper) {
  plant(p,85,107,1)
  pigeon(p,222,108,1.21)
  pigeon(p,280,109,-.92)
  pigeon(p,380,100,.9)
  plant(p,459,102,.83,false)
  p.line('M4 89H177M365 89H538M4 99H177M365 99H538',shade,6)
  for(let i=0;i<2;i++)for(let j=0;j<11;j++)p.line(`M${i*361+j*17+4} 85V121`,ochre,4)
  p.line('M4 84H177M365 84H538',ivory,4)
}

export function roofCourt(s:SetBuilder) {
  const wall=shop(), front=418,back=928,y=356,left=184,right=744
  for(const x of [left,right])s.quad(wall,[x,y,back],[x,y,front],[x,y+328,front],[x,y+328,back])
  s.face(wall,left,y,front,560,328)
  s.quad(paving(),[left,y,back],[right,y,back],[right,y,front],[left,y,front])
  s.face(arcade(false),340,156,873,240,200)
  for(const x of [340,580])s.quad(arcade(true),[x,156,873],[x,156,622],[x,356,622],[x,356,873])
  s.quad(bake('chhat dome shade',80,70,p=>p.box(0,0,80,70,'#753446')),
    [302,156,901],[618,156,901],[618,156,610],[302,156,610])
  s.face(arcade(false),340,156,622,240,200)
  s.face(cupola(),302,-20,610,316,208)
  s.face(bake('kite terrace birds',548,122,roofLife),190,234,464,548,122)
}
