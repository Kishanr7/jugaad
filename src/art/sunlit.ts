import { Paper } from './paper'

const deep='#371733', warm='#ffe077'

// A partial edge light, not an outline. Tint only the pixels of the part,
// then project its silhouette towards the cool side. The single scratch
// canvas is transient. Only the finished texture enters the part cache.
export function sunset(p:Paper,w:number,h:number) {
  const c=p.c, mask=document.createElement('canvas')
  mask.width=c.canvas.width
  mask.height=c.canvas.height
  const m=new Paper(mask.getContext('2d')!)
  m.c.scale(mask.width/w,mask.height/h)
  m.c.drawImage(c.canvas,0,0,w,h)
  const tint=(colour:string|CanvasGradient)=>{
    m.c.globalCompositeOperation='source-in'
    m.box(0,0,w,h,colour)
  }
  c.save()
  c.globalCompositeOperation='source-atop'
  p.box(0,0,w,h,p.grad(w*.15,h*.91,w*.81,h*.14,'#37124d65','#65225029','#ff972309','#ffd4554d'))
  // Light on the exposed cut and violet bounce on the reverse.
  c.globalCompositeOperation='destination-over'
  tint(m.grad(0,h,w,0,'#1f102e','#6a2c38','#d6632b'))
  p.shadow(()=>c.drawImage(mask,-1.7,2,w,h),2.8,'#230f2d95')
  tint(m.grad(w*.14,h*.92,w*.86,h*.08,'#84284100','#e7773359','#ffae46e0','#fff398'))
  c.drawImage(mask,1.6,-1.4,w,h)
  c.restore()
}

export function rubyBalloon(p:Paper) {
  p.path('M29 68 L23 79 Q29 76 36 79 L31 68Z','#e3363a',deep,2)
  const body='M30 71 C17 70 -1 46 0 29 C1 10 12 0 30 0 C49 0 61 13 60 31 C59 48 43 70 30 71Z'
  p.path(body,p.light(47,19,51,'#ffbd42','#ff542e','#f62845','#b4164d','#771b50'),deep,2.3)
  p.path('M3 22 C7 51 29 64 50 52 Q30 88 11 51 Q0 36 3 22Z','#82104260')
  p.path('M6 30 Q14 54 33 53 Q20 58 11 47Z','#ff5c6a8c')
  // Three angular reflections from the roofline and a narrow sun-facing rim.
  p.path('M29 6 Q51 4 56 23 L48 19 Q46 10 29 6Z M42 23 L49 23 L52 29 L43 26Z','#ffdb8175')
  p.path('M52 13 C63 35 46 62 33 66 Q55 41 52 13Z','#ffaf3d')
  p.line('M54 14 Q66 38 41 62','#ffe362',2)
  p.line('M30 7 Q44 6 48 17','#ffedb1',3.8)
  p.oval(50,21,2,2.7,'#fffbd8')
  p.line('M7 18 Q2 27 6 37','#ff7f7a',1.9)
  p.line('M26 71 H34',deep,3.4)
  p.line('M30 70 H33',warm,1.5)
}

// Reflections of sunset over cool shadow, interrupted by each projecting lid.
export function steelLunch(p:Paper) {
  const steel=p.grad(0,0,52,0,'#24203e','#647694','#a8bac3','#606681','#eeb977','#fff2a8','#b15133')
  const enamel=p.grad(0,0,52,0,'#11273f','#1c6266','#15898a','#58baa2','#f8c660')
  p.box(15,1,22,19,steel,7,deep,2.5)
  p.box(20,5,12,11,'#411c33',3)
  p.line('M24 2 H33 Q36 2 36 7',warm,1.8)
  for (const y of [12,29,46]) p.at(0,y,()=>{
    p.box(2,0,48,21,steel,6,deep,2.1)
    p.path('M4 15 Q17 10 27 14 L48 8 V16 Q30 22 5 17Z','#31163557')
    p.line('M5 17 Q24 21 47 17','#f2c97a',1.5)
    p.box(2,5,48,5,'#241b3c6b',2)
    p.box(1,0,50,6,enamel,3,deep,1.9)
    p.line('M8 1 H16 M36 1 H48 M41 8 V14','#fff4b0',1.9)
    p.line('M10 11 H15','#e2e9cd',1.4)
  })
  p.box(16,11,13,52,'#3413278c',3)
  p.box(20,8,11,53,p.grad(20,0,31,0,'#89232d','#e64828','#ff782e'),3,deep,2.1)
  p.line('M29 11 V55','#ffb94e',1.5)
  p.box(17,21,17,14,p.grad(0,21,0,35,'#ffe982','#f49229'),3,deep,2.3)
  p.box(22,26,7,4,deep,1)
  p.line('M21 23 H31 M31 27 V31','#fffdb4',1.5)
  p.oval(25,54,2,2,amberPin,deep,1)
}
const amberPin='#ffc369'
