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
    p.path('M120 27H430L441 292L231 480L-3 454V253Z','#762d4299')
    p.path('M165 42H409L402 299L167 336Z','#391b4480')
    for(const [x,y] of [[156,306],[267,306],[396,306],[399,55]])p.at(x,y,()=>{
      p.path('M-12 0H16L-158 151L-181 150Z','#47203b87')
      p.oval(0,0,34,15,'#43173571')
    })
    for(const [x,y,r] of [[87,464,51],[231,464,26],[290,464,22],[461,464,48]])p.at(x,y,()=>{
      p.oval(-5,0,r,15,p.light(-5,0,r,'#391136af','#47183d00'))
    })
    p.box(0,490,560,20,'#f48d3c')
    p.line('M1 495H558M2 506H559',ivory,5)
  })
}

function shop(lit:boolean) {
  return bake('kite terrace workshop'+lit,560,290,p=>{
    p.box(0,0,560,290,p.grad(62,30,96,263,'#843948','#e07647','#a23d51','#692d4a'))
    for(let i=0;i<5;i++)p.at(12+110*i,34,()=>{
      p.box(0,0,91,224,shade,2,'#fba655',5)
      p.box(10,12,71,185,blue,2,ochre,5)
      for(let j=0;j<8;j++)p.box(16,20+20*j,60,14,(i+j)%7?'#347370':amber)
      p.box(42,12,8,193,'#44294d')
      p.box(-11,204,110,17,ochre)
      p.line('M-11 204H99',ivory,3)
    })
    // The side wall takes direct sun. The window bars and overhanging
    // fascia leave a jagged shadow across the darker street elevation.
    p.box(0,0,560,290,lit?p.grad(0,0,560,0,'#ffcb6114','#ff9a4557'):
      p.grad(0,0,560,0,'#25103980','#4b224844'))
    p.path('M0 0H560V24L0 88Z','#40173296')
    p.box(0,0,560,22,p.grad(0,0,0,22,ivory,'#fb924a',ochre,shade))
    for(let i=0;i<28;i++)p.at(i*20,17,()=>{
      p.path('M0 0H20L10 19Z',i%2?blue:amber)
      p.at(0,70-i*2.25,()=>p.path('M0 0L20 -2L10 12Z','#40173296'))
    })
    p.line(lit?'M2 24V290':'M558 24V290',lit?'#ffe997':'#502038',4)
  })
}

function arcade(lit:boolean) {
  return bake('kite court filigree'+lit,260,200,p=>{
    const wood=lit?ivory:'#df8a4a'
    const beam=p.grad(0,0,0,110,'#3b203e',shade,wood)
    for(const x of [1,130,259])p.at(x,0,()=>{
      p.path('M-11 12H11L8 90L10 190H-10L-8 90Z',p.grad(-10,0,10,0,'#482342',shade,ochre,wood,ivory))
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
  })
}

function kiteRack() {
  return bake('chhat paper kites',230,196,p=>{
    p.line('M0 0Q114 72 230 0',shade,3)
    for(const [x,y,s,tilt] of [[53,81,.78,-.14],[121,115,1.05,.1],[182,73,.64,.24]])p.at(x,y,()=>{
      const red=x===121?'#cb3c3a':blue
      p.line('M0 -34V-60 M0 40Q22 52 6 74',ochre,2)
      p.shadow(()=>{
        p.path('M0 -36L34 0L0 39L-34 0Z',red,shade,1.5)
        p.path('M0 -36V0H34Z M-34 0H0V39Z',amber)
        p.line('M-34 0 Q0 -31 34 0 M0 -36V37',ivory,1.8)
        p.path('M0 32L-13 45H14Z M8 52L17 62V52L8 62Z',red,shade,1.3)
        p.oval(0,0,6,6,ivory)
      },5)
    },tilt,s)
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
  // The lane below bends here. Its houses face 26 degrees away from the
  // near parapet, so the camera can look down the side of the workshop.
  const point=(x:number,y:number,z:number)=>[110+x*.9+z*.436,y,602-x*.436+z*.9] as const
  const wall=(image:HTMLCanvasElement,x:number,z:number,X:number,Z:number,y:number,Y:number)=>
    s.quad(image,point(x,y,z),point(X,y,Z),point(X,Y,Z),point(x,Y,z))
  const plane=(image:HTMLCanvasElement,x:number,z:number,X:number,Z:number,y:number)=>
    s.quad(image,point(x,y,Z),point(X,y,Z),point(X,y,z),point(x,y,z))
  const deck=375,lintel=152
  wall(shop(true),560,0,560,510,deck,760)
  wall(shop(false),0,0,560,0,deck,760)
  plane(paving(),0,0,560,510,deck)
  wall(arcade(false),148,454,410,454,lintel,deck)
  wall(arcade(true),148,212,148,454,lintel,deck)
  plane(bake('chhat dome shade',80,70,p=>p.box(0,0,80,70,'#562349')),118,187,440,482,lintel)
  wall(kiteRack(),162,320,392,320,155,351)
  wall(arcade(true),410,212,410,454,lintel,deck)
  wall(arcade(false),148,212,410,212,lintel,deck)
  const roof=bake('chhat drum',270,64,p=>{
    p.box(0,0,270,51,p.grad(0,0,240,0,'#60203e','#b26246','#dd7c40',amber))
    p.flutes(0,31,270,11)
    for(let i=0;i<15;i++)p.at(9+18*i,48,()=>{
      p.path('M-9 0H9L0 14Z',blue,amber,1.8)
      p.oval(0,3,3,3,ivory)
    })
    p.line('M0 30H270',ivory,3)
  })
  const [x,,z]=point(279,0,325)
  s.face(cupola(),x-204,-93,z,408,264)
  wall(roof,440,187,440,482,116,181)
  wall(roof,118,187,440,187,116,181)
  wall(bake('kite terrace birds',548,122,roofLife),6,46,554,46,253,deck)
}
