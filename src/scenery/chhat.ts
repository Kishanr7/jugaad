import type { SetBuilder } from './set'
import { roofCourt } from './roofCourt'
import { arcade, balcony, brackets, crest, eaves, facade, lodgers, parapet, planter, soffit, terrace, tiles } from './roofCraft'

// The sun lies between the houses. Returns face the sun, fronts face
// the camera. Build each balcony from the interior out to the eaves.
function haveli(s:SetBuilder,blue:boolean) {
  const dir=blue?-1:1
  const x=blue?1017:243, front=blue?106:74, far=364
  const y=blue?98:85, deck=blue?238:292
  const w=blue?318:347, left=dir===1?x-w:x, right=left+w
  const side=(image:HTMLCanvasElement,u:number,v:number,top:number,bottom:number,offset=0)=>{
    const a=dir===1?u:v,b=dir===1?v:u
    const px=x+dir*offset
    s.quad(image,[px,top,a],[px,top,b],[px,bottom,b],[px,bottom,a])
  }
  const ceiling=(image:HTMLCanvasElement,top:number,inset:number)=>
    s.quad(image,[left-inset,top,far+inset],[right+inset,top,far+inset],
      [right+inset,top,front-inset],[left-inset,top,front-inset])

  // Cut the lower storey back on both axes. The projecting upper rooms
  // stand on carved brackets, revealing their undersides from the ground.
  const inset=blue?75:86,base=front+105
  side(facade(true,blue),base,far,deck,550,-inset)
  s.face(facade(false,blue),left+(blue?inset:-70),deck,base,w-inset+70,550-deck)
  s.face(lodgers(blue),left,y,far,w,deck-y)
  side(lodgers(blue),front,far,y,deck,-w)
  ceiling(soffit(),deck,0)
  side(brackets(blue),front,far,deck,deck+81)
  s.face(brackets(blue),left,deck,front,w,81)
  side(arcade(true,blue),front,far,y,deck)
  const h=deck-y
  s.face(balcony(blue),left,y-7*h/180,front-1,w,286*h/180)

  const cornice=y-13,peak=blue?27:20,crown=(front+far)/2
  const middle=left+w/2
  ceiling(soffit(),cornice,28)
  s.face(crest(),middle-73,peak-80,crown,146,84)
  const b=[middle+dir*56,peak,crown] as const
  const c=[x+dir*28,cornice,far+28] as const
  const d=[x+dir*28,cornice,front-28] as const
  s.quad(tiles(true,blue),b,[b[0],peak,crown+2],c,d)
  s.quad(tiles(false,blue),[middle-56,peak,crown],[middle+56,peak,crown],
    [right+28,cornice,front-28],[left-28,cornice,front-28])
  side(eaves(blue),front-28,far+28,cornice-1,cornice+47,28)
  s.face(eaves(blue),left-28,cornice-1,front-28,w+56,48)
}

export function chhat(s:SetBuilder) {
  roofCourt(s)
  s.quad(terrace(),[-210,550,350],[1410,550,350],[1410,550,0],[-210,550,0])
  s.face(parapet(),-210,644,350,1620,-94,.23)
  s.tiles(false)
  s.face(parapet(),-210,456,350,1620,94)
  haveli(s,false)
  haveli(s,true)
  s.face(planter(),84,417,122,173,133)
  s.face(planter(),1001,412,105,182,138)
}
