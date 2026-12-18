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
    // Let the balloon pass beside the pavilion. A second swing opens
    // the view across its roof as the lunch reaches the fan.
    const cross=Math.max(0,Math.min(1,(time-1.05)/1.17))
    const pass=cross*cross*(3-2*cross)
    const orbit=players?{
      yaw:street?-.45*Math.sin(Math.min(1,time/2.96)*2*Math.PI):(.23-.59*pass)*sweep,
      pitch:street?.16*sweep:.035+sweep*(-.086+.51*pass),
      dx:street?-49*sweep:-38*sweep,dy:street?22*sweep:-9*sweep
    }:undefined
    const canvas=diorama(this.level.world,{
      x,y,zoom,shift,rise,time:frame?frame.step/60:time,width,players,orbit,
      focalLength:800+sweep*(street?48:30),
      focus:players?(street?28+235*Math.exp(-(((time-.95)*3.4)**2)):54):zoom===1?102:Math.min(300,time*130),
      aperture:players?(street?9.3+3.6*sweep:8.2-3.7*sweep):zoom===1?5.6:5.1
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
