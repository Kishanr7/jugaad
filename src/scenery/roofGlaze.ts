import { bake, Paper } from '../art/paper'
import type { SetBuilder } from './set'

// Local plan of the roof, in the frame of the angled workshop.
export const deck=411,lintel=152,front=-120,back=530,width=620
const depth=back-front
const brass='#ef9638',spark='#ffedac',bronze='#542030'
const tesserae=['#087377','#e34c37','#126772','#ffac42','#ae2842','#298689']

export const courtPoint=(x:number,y:number,z:number)=>[110+x*.9+z*.436,y,602-x*.436+z*.9] as const

// Pack the roof in the camera's line of sight instead of the diagonal
// street grid. A grazing angle then selects an appropriate mip level
// without losing the thin white seams between neighbouring tiles.
const near=220,far=1090,left=90,right=1020,slope=.18
export function floorLayer(s:SetBuilder,art:HTMLCanvasElement) {
  const shift=slope*(far-near)
  s.quad(art,[left-shift,deck,far],[right-shift,deck,far],[right,deck,near],[left,deck,near])
}

function enamel(key:string,draw:(p:Paper)=>void) {
  return bake(key,720,146,p=>{
    const c=p.c
    c.save()
    c.scale(720/(right-left),146/(far-near))
    const [x,,z]=courtPoint(0,deck,back)
    c.transform(.9-slope*.436,.436,-.436-slope*.9,.9,x-left+slope*(z-near),far-z)
    c.beginPath()
    c.rect(0,0,width,depth)
    c.clip()
    draw(p)
    c.restore()
  })
}

export function jali() {
  return bake('chhat lattice',264,88,p=>{
    const metal=p.grad(0,4,0,83,bronze,'#ffe391','#af4424','#ffbe52',bronze)
    const tracery=new Path2D()
    for(let i=0;i<3;i++){
      const star=new Path2D()
      star.moveTo(0,-30)
      for(let j=1;j<=16;j++){
        const a=Math.PI*j/8,r=j%2?20:30
        star.lineTo(Math.sin(a)*r,-Math.cos(a)*r)
      }
      star.closePath()
      for(let j=0;j<4;j++){
        const loop=new Path2D('M0 -2 Q-15 -7 0 -18 Q15 -7 0 -2 M22 -20 Q33 -22 33 -33 Q18 -33 20 -22')
        star.addPath(loop,new DOMMatrix().rotate(j*90))
      }
      tracery.addPath(star,new DOMMatrix().translate(44+88*i,44).scale(1.333,1))
    }
    p.path(tracery,'','#30162f',8)
    p.at(-1,-1.5,()=>p.path(tracery,'','#ffbd59',3.2))
    for(let i=0;i<4;i++)p.at(88*i,0,()=>{
      p.box(-3,7,6,76,metal)
      for(const y of [14,44,74])p.oval(0,y,4.5,4.5,brass,bronze,1.2)
      if(i<3)p.oval(44,44,5,5,spark,bronze,1.5)
    })
    for(const y of [0,76])p.box(0,y,264,12,p.grad(0,y,0,y+12,spark,brass,'#92442f',bronze))
    for(const x of [1,263]){
      p.box(x-4,0,8,88,p.grad(x-4,0,x+4,0,bronze,brass,spark,bronze))
      p.line(`M${x-5} 13 h10 M${x-5} 74 h10`,spark,2)
    }
  })
}

// A mosaic of cut glazed lozenges. The pale bevels face the same light
// as the adjacent building. A few chipped corners expose the card below.
function inlay(p:Paper) {
  p.box(0,0,width,depth,'#ffe2a2')
  for(let i=-1;i<8;i++)for(let j=-1;j<9;j++)p.at(74+88*i,13+88*j,()=>{
    const wax=tesserae[(53+i*5+j*7)%6]
    p.path('M1 45 L44 1 L87 45 L44 87Z',p.grad(0,0,75,88,wax,'#ebb663',wax))
    p.path('M0 41L0 0L41 0Z M88 47V88H47Z',(i+j)%2?'#15727a':'#ca3540')
    p.path('M47 0H88V41Z M0 47V88H41Z',(i+j)%2?'#ffb237':'#ffe6a8')
    p.line('M3 44L44 3L82 42 M2 37V3H36 M84 49V85H53','#fff8c6',2.4)
    p.line('M5 47L44 85L83 47 M4 39L39 3 M49 87L87 49','#8d363c96',2)
  })
  p.at(315,429,()=>{
    const fill=p.grad(-121,15,141,13,'#972f3b','#d5522a','#fff0b0','#dc7762')
    p.oval(0,0,161,161,fill,'#ffebb2',5)
    for(let i=0;i<16;i++)p.at(0,0,()=>{
      p.path('M0 -28L-22 -92L0 -151L22 -92Z',i%2?'#07767b':'#f29c1d','#fff1c4',3)
      p.path('M0 -28L0 -151L22 -92Z','#44334b4a')
      p.path('M0 -78L-10 -97L0 -120L10 -97Z','#fff3c1')
    },Math.PI*i/8)
    p.oval(0,0,44,44,'#9a2840','#fff7b8',4)
    p.oval(0,0,30,30,'#ffb334','#531534',3)
  })
  p.box(0,0,width,depth,p.grad(100,96,491,446,'#33254a75','#fff88920','#fff4ac17','#e6673c21'))
  p.box(0,depth-15,width,15,'#ff9036')
  p.box(width-12,0,12,depth,'#ffd86b')
  p.line('M2 637H607V3 M0 646H616V0',spark,3)
}

export function paving() {
  return enamel('kite terrace',p=>{
    inlay(p)
    p.box(0,0,width,depth,p.grad(0,0,width,0,'#7d233429','#ffdb5610','#ffe18f24','#95353d42'))
    for(const [x,y,r] of [[88,491,48],[220,486,27],[280,486,24],[470,491,42],[264,205,151]]) {
      p.oval(x,y,r,16,p.light(x,y,r,'#391136d5','#47183d00'))
    }
  })
}

// Project the actual holes and cut edges onto the enamel. Build a single
// silhouette so intersecting shadows never darken each other twice.
export function shadeOnGlaze(posts:HTMLCanvasElement) {
  return enamel('kite court reflected light',p=>{
    const c=p.c
    const cast=(image:HTMLCanvasElement,x:number,z:number,X:number,Z:number,h:number)=>{
      c.save()
      c.transform(X-x,z-Z,-.84*h,-2.69*h,x+.84*h,back-z+2.69*h)
      c.drawImage(image,0,0,1,1)
      c.restore()
    }
    for(const [x,z,X,Z] of [[148,454,410,454],[148,212,410,212],[410,212,410,454],[148,212,148,454]]) {
      cast(posts,x,z,X,Z,deck-lintel)
      if(x===X)cast(jali(),x,z,X,Z,88)
    }
    c.globalCompositeOperation='source-in'
    p.box(0,0,width,depth,p.grad(0,0,0,depth,'#251332e6','#281440b8','#31123698'))
    c.globalCompositeOperation='source-over'
    // The sun catches the staggered, imperfectly aligned strips of glaze.
    p.at(478,214,()=>{
      p.glow(0,0,160,'#fffda685')
      for(let i=-7;i<8;i++){
        const y=i*25
        p.box(11*Math.sin(5*i)-76,y,147,i%3===0?10:4,
          p.grad(-65,y,60,y,'#fffad500','#ffffeeb5','#fffacc00'))
      }
    },.3,1,1.55)
    for(const [x,y] of [[147,318],[410,318],[148,76],[410,76],[280,318]])
      p.oval(x,y,29,13,p.light(x,y,29,'#2f1034ee','#32143800'))
  })
}

export function reflectedSun() {
  return bake('kite terrace reflected sun',236,94,p=>{
    p.at(118,47,()=>{
      p.glow(0,0,45,'#fffda4fd')
      p.oval(0,0,23,13,'#ffffeffd')
    },0,2.5,1)
    for(let j=0;j<11;j++){
      const x=Math.sin(j*2)*24+100
      p.box(x-83,j*7+11,166,j%2?3:5,p.grad(x-83,0,x+83,0,'#fffacd00','#fffce4bd','#fffce400'))
    }
  })
}
