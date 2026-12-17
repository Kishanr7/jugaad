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
  canvas.width=720*scale;canvas.height=162*scale
  const c=canvas.getContext('2d')!
  c.scale(scale,scale)
  const paths=new Path2D()
  letters.forEach((letter,i)=>{
    const x=18+i*116
    paths.addPath(new Path2D(letter),new DOMMatrix().translate(x,7))
  })
  c.lineJoin='round'
  // Build the type from cream enamel, a vermilion edge and a thin pinstripe.
  for(let i=13;i>=0;i--){
    c.save()
    c.translate(-i*.5,i)
    c.fillStyle=i>10?'#7d2b18':i>2?'#d54822':i?'#ffb332':'#ffebbb'
    c.fill(paths,'evenodd')
    c.restore()
  }
  c.save()
  c.clip(paths,'evenodd')
  c.strokeStyle='#fff9e2';c.lineWidth=6;c.stroke(paths)
  let seed=93
  const rnd=()=> (seed=seed*48271%2147483647)/2147483647
  c.fillStyle='#6423132b'
  for(let i=0;i<8150;i++)c.fillRect(rnd()*720,rnd()*140,i%42?1:7,1)
  c.restore()
  return canvas
}

export function paper(){
  const cv=document.createElement('canvas')
  cv.width=cv.height=220
  const c=cv.getContext('2d')!
  let seed=118
  const rnd=()=> (seed=seed*48271%2147483647)/2147483647
  for(let i=0;i<23500;i++){
    c.fillStyle=i%2?'#fffad310':'#4c21150e'
    c.fillRect(rnd()*220,rnd()*220,i%35 ? 1 : 6,1)
  }
  document.documentElement.style.setProperty('--grain',`url(${cv.toDataURL()})`)
}
