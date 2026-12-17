import type { SetBuilder } from './set'
import { roofCourt } from './roofCourt'
import { arcade, balcony, crest, eaves, facade, lodgers, parapet, planter, soffit, terrace, tiles } from './roofCraft'

// The sun lies between the houses. Returns face the sun, fronts face
// the camera. Build each balcony from the interior out to the eaves.
function haveli(s:SetBuilder,blue:boolean) {
  const dir=blue?-1:1
  const x=blue?1035:224, front=blue?154:108, far=364
  const y=blue?98:85, deck=blue?245:292
  const w=blue?302:314, left=dir===1?x-w:x, right=left+w
  const side=(image:HTMLCanvasElement,u:number,v:number,top:number,bottom:number,offset=0)=>{
    const a=dir===1?u:v,b=dir===1?v:u
    const px=x+dir*offset
    s.quad(image,[px,top,a],[px,top,b],[px,bottom,b],[px,bottom,a])
  }
  const ceiling=(image:HTMLCanvasElement,top:number,inset:number)=>
    s.quad(image,[left-inset,top,far+inset],[right+inset,top,far+inset],
      [right+inset,top,front-inset],[left-inset,top,front-inset])

  side(facade(true,blue),front,far,deck,550)
  s.face(facade(false,blue),left,deck,front,w,550-deck)
  s.face(lodgers(blue),left,y,far,w,deck-y)
  side(lodgers(blue),front,far,y,deck,-w)
  ceiling(soffit(),deck,0)
  side(arcade(true,blue),front,far,y,deck)
  const h=deck-y
  s.face(balcony(blue),left,y-7*h/180,front-1,w,220*h/180)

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
  for(let i=0;i<6;i++)s.face(parapet(),i*270-210,456,350,271,94)
  haveli(s,false)
  haveli(s,true)
  s.face(planter(),132,417,61,173,133)
  s.face(planter(),963,412,66,182,138)
}
