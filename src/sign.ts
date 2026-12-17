// Individual hand-cut glyphs, in a 100 × 126 sign painter's grid.
const A='M-2 126 26 2 77 0 104 125 70 126 66 100 35 100 30 126Z M40 74 62 74 51 27Z'
const letters=[
  'M9 2 96 0 96 84 Q96 128 48 128 Q1 129 0 79 L32 76 Q32 101 49 98 Q62 98 62 81 L62 31 10 32Z',
  'M1 2 35 0 35 79 Q36 100 53 97 Q67 97 67 79 L66 1 101 2 101 82 Q100 127 53 128 Q1 128 1 83Z',
  'M103 40 71 48 Q68 26 52 28 Q32 28 33 66 Q34 102 53 101 Q72 101 73 80 L53 80 53 57 104 56 104 112 Q84 129 54 129 Q0 129 0 67 Q0 -2 52 -2 Q94 -2 103 40Z',
  A,A,'M3 2 47 1 Q101 1 102 62 Q103 126 47 125 L3 126Z M37 30 37 97 47 97 Q69 97 69 62 Q68 27 45 30Z'
]
let cached:HTMLCanvasElement
export function logo(){
  if(cached) return cached
  const canvas=cached=document.createElement('canvas'), scale=Math.min(2,devicePixelRatio)
  canvas.width=880*scale; canvas.height=238*scale
  const c=canvas.getContext('2d')!
  c.scale(scale,scale)
  c.lineJoin='round'; c.lineCap='round'
  const paths=new Path2D()
  letters.forEach((d,i)=>{
    const m=new DOMMatrix().translate(92+i*116,[68,45,32,28,38,52][i]).rotate([-10,-6,-4,1,5,9][i])
    paths.addPath(new Path2D(d),m)
  })
  const shape=(colour:string,w:number,y:number)=>{
    c.save(); c.translate(0,y); c.strokeStyle=c.fillStyle=colour; c.lineWidth=w
    c.stroke(paths); c.fill(paths,'evenodd'); c.restore()
  }
  shape('#45251c88',36,22)
  shape('#42211a',34,15)
  for(let i=13;i>=2;i--) shape(i%3?'#b76732':'#d58c4f',29,i)
  shape('#3e241c',34,0)
  shape('#ffe8ad',27,0)
  shape('#3e241c',14,6)
  shape('#3e241c',13,0)
  shape('#9e291a',4,4)
  shape('#ffbd39',3,0)
  shape('#e44524',1,1)
  c.save(); c.clip(paths,'evenodd')
  c.strokeStyle='#ffcf76'; c.lineWidth=5; c.stroke(paths)
  let seed=254
  const rnd=()=> (seed=seed*48271%2147483647)/2147483647
  for(let i=0;i<29000;i++) {
    c.fillStyle=i%3?'#ffd78e38':'#59201232'
    c.fillRect(rnd()*880,rnd()*220,1+rnd()*2,rnd()*2)
  }
  c.restore()
  for(const side of [1,-1]){
    c.save()
    if(side===-1){c.translate(880,0); c.scale(-1,1)}
    const rays=new Path2D('M55 120 14 107 9 122 53 129Z M53 92 23 57 12 71 51 101Z M64 75 50 31 67 28 73 76Z')
    c.lineWidth=11; c.strokeStyle='#fff0b8';c.stroke(rays)
    c.strokeStyle='#48271b'; c.lineWidth=5;c.stroke(rays)
    c.fillStyle='#ffb723'; c.fill(rays);c.restore()
  }
  return canvas
}

export function paper(){
  const cv=document.createElement('canvas')
  cv.width=cv.height=220
  const c=cv.getContext('2d')!
  let seed=118
  const rnd=()=> (seed=seed*48271%2147483647)/2147483647
  for(let i=0;i<23500;i++){
    c.fillStyle=i%2?'#fffad343':'#4c21151f'
    c.fillRect(rnd()*220,rnd()*220,i%35 ? 1 : 6,1)
  }
  document.documentElement.style.setProperty('--grain',`url(${cv.toDataURL()})`)
}
