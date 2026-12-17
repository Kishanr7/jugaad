// Paper and ink are baked into the source textures. No drawing on the Pixi ticker.
export const ink = '#39232a', cream = '#fff3ce', gold = '#ffbc2e', red = '#d6442c', teal = '#087e78'
const dpi = Math.min(2, window.devicePixelRatio || 1)
const cache = new Map<string, HTMLCanvasElement>()
type Paint = string | CanvasGradient

function sheet(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * dpi)
  canvas.height = Math.round(height * dpi)
  const c = canvas.getContext('2d')!
  c.scale(canvas.width / width, canvas.height / height)
  c.lineJoin = c.lineCap = 'round'
  return c
}

let grain: HTMLCanvasElement
function fibres() {
  if (grain) return grain
  const c = sheet(192, 192)
  let seed = 4111
  function next() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  // Paired light and dark flecks, then much longer pulpy fibres.
  for (let i = 0; i < 12000; i++) {
    c.fillStyle = i % 2 ? '#703920' : '#fff9de'
    c.globalAlpha = .04 + next() * .105
    c.fillRect(next()*192, next()*192, next()*2, .4 + next())
  }
  for (let i = 0; i < 500; i++) {
    const x = next()*192, y = next()*192
    c.strokeStyle = i % 3 ? '#603626' : '#fff9de'
    c.globalAlpha = .04 + next() * .11
    c.lineWidth = .3 + next() * .9
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + (next()-.5)*16, y + (next()-.5)*10)
    c.stroke()
  }
  grain = c.canvas
  return grain
}

export class Paper {
  constructor(public c: CanvasRenderingContext2D) {}
  path(data: string | Path2D, fill: Paint, stroke = '', width = 2.4) {
    const p = typeof data === 'string' ? new Path2D(data) : data
    if (fill) { this.c.fillStyle = fill; this.c.fill(p) }
    if (stroke) { this.c.strokeStyle = stroke; this.c.lineWidth = width; this.c.stroke(p) }
  }
  line(data: string, stroke = ink, width = 2.4) { this.path(data, '', stroke, width) }
  box(x:number,y:number,w:number,h:number,fill:Paint,r=0,stroke='',width=2.4) {
    const p = new Path2D()
    p.roundRect(x,y,w,h,r)
    this.path(p,fill,stroke,width)
  }
  oval(x:number,y:number,rx:number,ry:number,fill:Paint,stroke='',width=2.4) {
    const p = new Path2D()
    p.ellipse(x,y,rx,ry,0,0,2*Math.PI)
    this.path(p,fill,stroke,width)
  }
  grad(x:number,y:number,X:number,Y:number,...colours:string[]) {
    const g = this.c.createLinearGradient(x,y,X,Y)
    colours.forEach((s,i)=>g.addColorStop(i/(colours.length-1),s))
    return g
  }
  light(x:number,y:number,r:number,...colours:string[]) {
    const g = this.c.createRadialGradient(x,y,0,x,y,r)
    colours.forEach((s,i)=>g.addColorStop(i/(colours.length-1),s))
    return g
  }
  glow(x:number,y:number,r:number,colour:string) {
    this.oval(x,y,r,r,this.light(x,y,r,colour,colour.slice(0,7)+'00'))
  }
  at(x:number, y:number, draw:()=>void, angle=0, sx=1, sy=sx) {
    const c = this.c
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(sx,sy)
    draw()
    c.restore()
  }
  shadow(draw:()=>void, span=5, colour='#5520326b') {
    const c = this.c
    c.save()
    c.shadowOffsetX = -span * .82 * dpi
    c.shadowOffsetY = span * dpi
    c.shadowColor = colour
    c.shadowBlur = span * .77 * dpi
    draw()
    c.restore()
  }
  // A standing cut-out and its inked silhouette, compressed onto the floor
  // or cast down a wall. Both scratch sheets are discarded after baking.
  relief(x:number,y:number,w:number,h:number,draw:(p:Paper)=>void,plane:'wall'|'floor',reach=1,inset=0) {
    const piece=sheet(w,h)
    piece.translate(-x,-y)
    draw(new Paper(piece))
    const shade=sheet(w,h)
    shade.drawImage(piece.canvas,0,0,w,h)
    shade.globalCompositeOperation='source-in'
    shade.fillStyle=plane==='wall'?'#33213964':'#56203a61'
    shade.fillRect(0,0,w,h)
    if(plane==='wall') this.c.drawImage(shade.canvas,x-10*reach,y+13*reach,w,h)
    else this.at(x,y+h-inset,()=>{
      this.c.transform(1,0,.77*reach,-.31*reach,0,0)
      this.c.drawImage(shade.canvas,0,inset-h,w,h)
    })
    this.c.drawImage(shade.canvas,x-1.5,y+2,w,h)
    this.shadow(()=>this.c.drawImage(piece.canvas,x,y,w,h),3,'#3e183477')
  }
  tape(x:number, y:number, angle:number, scale=1) {
    this.at(x,y,()=>{
      this.shadow(()=>this.path('M-32 -9 H31 L29 -6 L32 -3 L29 0 L31 4 L29 7 L31 10 L-31 9 L-29 6 L-32 4 L-30 1 L-32 -3 L-30 -6 Z','#ffedafc4','#77463035',.8),1.5)
      this.line('M-26 -7 H24 M-12 6 H26','#fffce279',1.4)
      this.line('M-22 -3 L-13 -2 M4 3 H19','#ab7e3845',1)
    },angle,scale)
  }
  // Corrugated cardboard edge seen end-on.
  flutes(x:number, y:number, w:number, h:number) {
    this.at(x,y,()=>{
      this.box(0,0,w,h,'#88502e')
      const waves = new Path2D(), n = Math.max(1,Math.round(w/h)), size = w/n
      waves.moveTo(0, h-1)
      for (let i=0; i<n; i++) {
        const a = i*size
        waves.bezierCurveTo(a+.12*size,h-2,a+.04*size,1,a+.5*size,1)
        waves.bezierCurveTo(a+.96*size,1,a+.88*size,h-2,a+size,h-1)
      }
      this.path(waves,'','#e7ac64',Math.max(1,h*.18))
      this.box(0,0,w,1,'#582e24')
      this.box(0,h-1,w,1,'#f0c580')
    })
  }
}

export function bake(key:string, w:number, h:number, draw:(p:Paper)=>void, sticker=false) {
  const previous = cache.get(key)
  if (previous) return previous
  const c = sheet(w,h)
  const p = new Paper(c)
  draw(p)
  c.globalCompositeOperation = 'source-atop'
  c.globalAlpha = sticker ? .85 : .65
  c.fillStyle = c.createPattern(fibres(),'repeat')!
  c.fillRect(0,0,w,h)
  let canvas = c.canvas
  if (sticker) {
    // Derive an irregular cream paper edge from the silhouette, then lift the cut-out.
    const paper = sheet(w,h)
    for (const [x,y] of [[-2,-1],[2,0],[-1,2],[2,2],[0,-2],[-2,1]]) {
      paper.drawImage(canvas,x,y,w,h)
    }
    paper.globalCompositeOperation = 'source-in'
    paper.fillStyle = '#fff4d0'
    paper.fillRect(0,0,w,h)
    paper.globalCompositeOperation = 'source-over'
    paper.drawImage(canvas,0,0,w,h)
    const out = sheet(w,h)
    new Paper(out).shadow(()=>out.drawImage(paper.canvas,0,0,w,h),3,'#47231796')
    canvas = out.canvas
  }
  cache.set(key,canvas)
  return canvas
}
