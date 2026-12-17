import {Sprite,Texture} from 'pixi.js'
import {cast,diorama} from './sets'
import type {Level,Point,Frame,Part} from '../types'

export class SetView {
  private sprite:Sprite
  private previous=''
  constructor(private level:Level,private width:number){
    const canvas=diorama(level.world,{width,focus:102},level)
    this.sprite=new Sprite(Texture.from(canvas))
    this.sprite.texture.source.resize(width,width/2)
    this.sprite.texture.source.update()
    this.sprite.width=1200;this.sprite.height=600
    this.previous='0,0,1,0,0,-'
  }
  get layer(){return this.sprite}
  camera({x,y}:Point,zoom:number,shift:number,rise:number,low:boolean,time:number,list:Part[],frame?:Frame){
    const supported=cast(this.level)
    const players=frame&&list.length<=12&&list.every(p=>supported.includes(p.kind)&&frame.poses[p.id])
      ?{list,poses:frame.poses}:undefined
    const key=[x,y,zoom,shift,rise,players?frame!.step:'-'].join(',')
    if(this.previous===key)return !!players
    this.previous=key
    const width=zoom===1?this.width:Math.min(this.width,low?800:1152)
    const sweep=players&&time<3.15?Math.sin(Math.PI*time/3.15)**2:0
    const street=this.level.world==='Gali'
    const canvas=diorama(this.level.world,{
      x,y,zoom,shift,rise,time,width,players,
      focalLength:800+sweep*(street?285:410),
      focus:players?25:zoom===1?102:Math.min(300,time*130),
      aperture:players?6.3+4.1*sweep:zoom===1?5.6:5.1
    },this.level)
    const source=this.sprite.texture.source
    if(source.width!==canvas.width)source.resize(canvas.width,canvas.height)
    source.update()
    this.sprite.position.set(-x/zoom,-y/zoom)
    this.sprite.width=1200/zoom
    this.sprite.height=600/zoom
    return !!players
  }
}
