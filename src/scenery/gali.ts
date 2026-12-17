import type { SetBuilder } from './set'
import { card, court } from './bazaarCourt'
import { balcony, wall } from './bazaarShops'

function block(s:SetBuilder,i:number,edge:number,top:number,z:number,back:number) {
  const left=i%2===0
  const x=left?edge-360:edge
  const a=left?z:back,b=left?back:z,h=550-top
  s.quad(wall(i,true),[edge,top,a],[edge,top,b],[edge,550,b],[edge,550,a])
  s.face(wall(i,false),x,top,z,360,h)
  s.face(card('rail'+i,360,121,.85,p=>p.at(0,30,()=>balcony(p,360,i%2?'#ffc43d':'#ff5735'))),
    x,top+h*.30,z-32,360,121)
}

export function gali(s:SetBuilder) {
  court(s)
  block(s,0,293,70,530,880)
  block(s,1,923,3,597,880)
  block(s,2,162,-80,138,534)
  block(s,3,1034,-32,164,600)
}
