import type { SetBuilder } from './set'
import { card, court } from './bazaarCourt'
import { balcony, wall } from './bazaarShops'
import { canopy, vine } from './bazaarTrades'
import { streetLife } from './bazaarStreet'

function block(s:SetBuilder,i:number,edge:number,top:number,z:number,back:number) {
  const left=i%2===0
  const x=left?edge-360:edge
  const a=left?z:back,b=left?back:z,h=550-top
  s.quad(wall(i,true),[edge,top,a],[edge,top,b],[edge,550,b],[edge,550,a])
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
  block(s,0,263,91,605,880)
  block(s,1,941,-37,560,880)
  streetLife(s)
  block(s,2,162,-80,138,608)
  block(s,3,1034,-32,164,563)
}
