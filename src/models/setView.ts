import {Sprite,Texture} from 'pixi.js'
import {diorama} from './sets'
import type {Level,Point} from '../types'

export class SetView {
  private sprite:Sprite
  private previous=''
  constructor(private level:Level,private roof:boolean,private width:number){
    const canvas=diorama(roof?'Chhat':'Gali',{width,focus:102},level)
    this.sprite=new Sprite(Texture.from(canvas))
    this.sprite.texture.source.resize(width,width/2)
    this.sprite.texture.source.update()
    this.sprite.width=1200;this.sprite.height=600
    this.previous='0,0,1,0,0'
  }
  get layer(){return this.sprite}
  camera({x,y}:Point,zoom:number,shift:number,rise:number,low:boolean,time:number){
    const key=[x,y,zoom,shift,rise].join(',')
    if(this.previous===key)return
    this.previous=key
    const width=zoom===1?this.width:Math.min(this.width,low?800:1152)
    const canvas=diorama(this.roof?'Chhat':'Gali',{
      x,y,zoom,shift,rise,time,width,focus:zoom===1?102:Math.min(300,time*130),
      aperture:zoom===1?5.6:5.1
    },this.level)
    const source=this.sprite.texture.source
    if(source.width!==canvas.width)source.resize(canvas.width,canvas.height)
    source.update()
    this.sprite.position.set(-x/zoom,-y/zoom)
    this.sprite.width=1200/zoom
    this.sprite.height=600/zoom
  }
}
