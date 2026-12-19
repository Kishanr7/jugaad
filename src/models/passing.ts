import { Sprite,Texture } from 'pixi.js'
import { shoot } from './camera'
import { Model } from './model'
import { nearStall } from './near'

// Render the stall once and track it separately from the road.
export function passingStall(){
  const plate=shoot('stall',()=>{
    const m=new Model()
    nearStall(m)
    return m
  },false,{width:960,aperture:0})
  const paper=document.createElement('canvas')
  paper.width=320;paper.height=480
  const c=paper.getContext('2d')!
  c.filter='brightness(.83)'
  c.drawImage(plate,0,0)
  const sprite=new Sprite(Texture.from(paper))
  sprite.width=400;sprite.height=600
  sprite.visible=false
  return sprite
}
