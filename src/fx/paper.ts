import { Sprite, Texture, type Container } from 'pixi.js'

export const dpr=Math.min(devicePixelRatio,2)
export const ink='#402319', cream='#fff3cf', teal='#087269'
export function bake(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
  const cv=document.createElement('canvas')
  cv.width=Math.ceil(w*dpr);cv.height=Math.ceil(h*dpr)
  const c=cv.getContext('2d')!
  c.scale(dpr,dpr)
  c.lineCap=c.lineJoin='round'
  paint(c)
  return Texture.from(cv)
}

export function sticker(parent:Container, texture:Texture, w:number,h:number,x=0,y=0){
  const s=new Sprite(texture)
  s.anchor.set(.5);s.width=w;s.height=h;s.position.set(x,y)
  parent.addChild(s)
  return s
}
