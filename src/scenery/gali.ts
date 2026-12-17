import type { SetBuilder } from './set'
import { card, court } from './bazaarCourt'
import { balcony, wall } from './bazaarShops'
import { canopy, vine } from './bazaarTrades'
import { streetLife, streetShadows, sunlight } from './bazaarStreet'

function returnWall(s:SetBuilder,i:number,edge:number,top:number,z:number,back:number) {
  const a=i%2?back:z,b=i%2?z:back
  s.quad(wall(i,true),[edge,top,a],[edge,top,b],[edge,550,b],[edge,550,a])
  if(i<2)return
  const lip=i%2?edge-30:edge+30
  const step=card('steps',450,42,.84,p=>{
    p.box(0,0,450,42,p.grad(0,0,0,42,'#c17748','#fddc95','#8d4540','#552437'))
    for(let j=0;j<7;j++)p.box(19+j*65,0,3,42,'#401c2eab')
  })
  s.quad(step,[edge,536,a],[edge,536,b],[lip,536,b],[lip,536,a])
  s.quad(step,[lip,536,a],[lip,536,b],[lip,550,b],[lip,550,a])
  s.face(card('riser',30,14,1,p=>p.box(0,0,30,14,p.grad(0,0,0,14,'#f4c27b','#a65639','#54313c'))),
    Math.min(lip,edge),536,z,30,14)
}

function front(s:SetBuilder,i:number,edge:number,top:number,z:number) {
  const left=i%2===0
  const x=left?edge-360:edge,h=550-top
  s.face(wall(i,false),x,top,z,360,h)
  s.face(card('rail'+i,360,121,.73,p=>p.at(0,30,()=>balcony(p,360,i%2?'#ffc43d':'#ff5735'))),
    x,top+h*.30,z-32,360,121)
  if(i===0||i===3) {
    s.face(card('vine',316,192,.93,p=>p.at(40,22,()=>vine(p))),
      i===0?x+136:x-73,top+h*.37,z-37,i===0?278:239,145)
  }
  if(i>1)canopy(s,left,x,top+h*.476,z)
}

export function gali(s:SetBuilder) {
  court(s)
  const mango=[0,263,91,605] as const, rose=[1,941,-37,560] as const
  const chai=[2,162,-80,138] as const, kites=[3,1034,-32,164] as const
  returnWall(s,...mango,880)
  returnWall(s,...rose,880)
  front(s,...mango)
  front(s,...rose)
  streetShadows(s)
  // The wheels sit forward of the long shuttered walls, behind the near shops.
  returnWall(s,...chai,608)
  returnWall(s,...kites,563)
  streetLife(s)
  sunlight(s)
  front(s,...chai)
  front(s,...kites)
}
