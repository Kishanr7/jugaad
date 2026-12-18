import { bake, Paper } from '../art/paper'
import { pigeon, plant } from '../art/outdoors'
import type { SetBuilder } from './set'
import { back, courtPoint as point, deck, floorLayer, front, jali, lintel, paving, reflectedSun, shadeOnGlaze, width } from './roofGlaze'

const amber='#ffb348', ochre='#bb5c38', ivory='#ffe3a6', shade='#71354c', blue='#235866'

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
  for(const [x,y] of [[80,107],[222,108],[280,109],[382,100],[458,102]]) {
    p.oval(x-2,y,26,6,p.light(x,y,27,'#291430d6','#53203100'))
  }
  plant(p,85,107,1)
  pigeon(p,222,108,1.21)
  pigeon(p,280,109,-.92)
  pigeon(p,380,100,.9)
  plant(p,459,102,.83,false)
}

export function roofCourt(s:SetBuilder) {
  // The lane below bends here. Its houses face 26 degrees away from the
  // near parapet, so the camera can look down the side of the workshop.
  const wall=(image:HTMLCanvasElement,x:number,z:number,X:number,Z:number,y:number,Y:number,alpha=1)=>
    s.quad(image,point(x,y,z),point(X,y,Z),point(X,Y,Z),point(x,Y,z),alpha)
  const plane=(image:HTMLCanvasElement,x:number,z:number,X:number,Z:number,y:number)=>
    s.quad(image,point(x,y,Z),point(X,y,Z),point(X,y,z),point(x,y,z))
  floorLayer(s,paving())
  // Mirror the metalwork through the roof plane. The reflected image
  // moves with the eye. The two street walls trim it at the edge.
  const life=bake('kite terrace birds',548,122,roofLife)
  wall(arcade(false),148,212,410,212,2*deck-lintel,deck,.41)
  wall(arcade(true),410,212,410,454,2*deck-lintel,deck,.38)
  wall(jali(),410,212,410,454,deck+88,deck,.38)
  wall(life,6,46,554,46,deck+108,deck-14,.33)
  s.face(reflectedSun(),546,414,735,244,79,.9)
  floorLayer(s,shadeOnGlaze(arcade(false)))
  s.tiles(true)
  wall(shop(true),width,front,width,back,deck,760)
  wall(shop(false),0,front,width,front,deck,760)
  wall(arcade(false),148,454,410,454,lintel,deck)
  wall(arcade(true),148,212,148,454,lintel,deck)
  wall(jali(),148,212,148,454,deck-88,deck)
  plane(bake('chhat dome shade',80,70,p=>p.box(0,0,80,70,'#562349')),118,187,440,482,lintel)
  wall(kiteRack(),162,320,392,320,155,351)
  wall(arcade(true),410,212,410,454,lintel,deck)
  wall(jali(),410,212,410,454,deck-88,deck)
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
  wall(life,6,46,554,46,deck-108,deck+14)
}
