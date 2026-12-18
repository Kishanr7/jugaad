import { Model,stride } from './model'
import { cameraVertex, litFragment, screenVertex, photograph } from './light'

import type {Pose,Part} from '../types'
export interface Players {list:Part[]; poses:Record<string,Pose>}
export interface Shot {
  players?:Players; focalLength?:number
  orbit?:{yaw:number; pitch:number; dx:number; dy:number}
  x?:number; y?:number; zoom?:number; shift?:number; rise?:number
  time?:number; roll?:number; width?:number; aperture?:number; focus?:number
}

/** One camera for the menu and game. Geometry and light maps survive camera movement. */
function studio(canvas:HTMLCanvasElement){
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:true})!
  function shader(v:string,f:string){
    const prog=gl.createProgram()!
    const locations=new Map<string,WebGLUniformLocation|null>()
    for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]] as const){
      const stage=gl.createShader(type)!
      gl.shaderSource(stage,src)
      gl.compileShader(stage)
      if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(stage)!)
      gl.attachShader(prog,stage)
      gl.deleteShader(stage)
    }
    gl.linkProgram(prog)
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog)!)
    return {
      use:()=>gl.useProgram(prog),
      uniform:(name:string)=>{
        if(!locations.has(name))locations.set(name,gl.getUniformLocation(prog,name))
        return locations.get(name)!
      }
    }
  }
  const model=shader(cameraVertex,litFragment),film=shader(screenVertex,photograph)
  const light=gl.createFramebuffer(),camera=gl.createFramebuffer()
  function buffer(unit:number,linear:boolean){
    const t=gl.createTexture()
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(gl.TEXTURE_2D,t)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,linear?gl.LINEAR:gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,linear?gl.LINEAR:gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    return t
  }
  const shadow=buffer(0,true),label=buffer(1,true),picture=buffer(2,true),range=buffer(3,false)
  // One repeatable grain sheet serves both world surfaces and film.
  buffer(4,true)
  const grain=new Uint8Array(256*256)
  let seed=213
  for(let i=0;i<grain.length;i++){
    seed=Math.imul(1664525,seed)+1013904223|0
    grain[i]=seed>>>24
  }
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,grain)
  function allocate(unit:number,tex:WebGLTexture|null,w:number,h:number,depth=true){
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texImage2D(gl.TEXTURE_2D,0,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,
      depth?gl.DEPTH_COMPONENT:gl.RGBA,depth?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,depth?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,light)
  allocate(0,shadow,2048,2048)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)
  gl.drawBuffers([gl.NONE])
  gl.readBuffer(gl.NONE)
  const mesh=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh)
  for(const [loc,n,offset] of [[0,3,0],[1,4,3],[2,2,7],[3,3,9]]){
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc,n,gl.FLOAT,false,4*stride,4*offset)
  }
  model.use()
  const m=model.uniform,s=film.uniform
  gl.uniform1i(m('shadows'),0);gl.uniform1i(m('letters'),1)
  gl.uniform1i(m('grainSheet'),4)
  film.use()
  gl.uniform1i(s('picture'),2);gl.uniform1i(s('range'),3)
  gl.uniform1i(s('grainSheet'),4)
  let current='', count=0,actor=0,parts=new Map<string,[number,number]>(), moving=false
  function shoot(key:string,make:()=>Model,roof:boolean,opts:Shot={}){
    const {x=0,y=0,zoom=1,shift=0,rise=0,time=0,width=1440,aperture=5.4,focus=68}=opts
    const height=width/2,f=(opts.focalLength??800)/zoom
    const ex=(600-x)/zoom+shift,ey=(300-y)/zoom-rise-95/zoom
    gl.enable(gl.DEPTH_TEST)
    model.use()
    let sx=(ex*zoom+x+(355-ex)*zoom*f/(f+1900))/1200
    let sy=1-(ey*zoom+y+(-215-ey)*zoom*f/(f+1900))/600
    if(opts.orbit){
      const {yaw,pitch,dx,dy}=opts.orbit
      const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch)
      const cx=(600-x)/zoom+dx,cy=(300-y)/zoom+dy
      gl.uniformMatrix3fv(m('view'),false,[a,0,-b,-d*b,c,-d*a,b*c,d,a*c])
      gl.uniform1f(m('focal'),f*zoom)
      gl.uniform3f(m('eye'),cx-b*c*f,cy-d*f,-a*c*f)
      const u=355-cx,v=-215-cy,z=1900,t=f*zoom/(f+u*b*c+v*d+z*a*c)
      sx=.5+t*(u*a-z*b)/1200
      sy=.5-t*(-u*d*b+v*c-z*d*a)/600
    }else{
      gl.uniform1f(m('focal'),0)
      gl.uniform3f(m('eye'),ex,ey,-f)
    }
    gl.uniform3f(m('board'),x,y,zoom)
    gl.uniform1f(m('clock'),time)
    function draw(){
      if(actor){
        gl.drawArrays(gl.TRIANGLES,0,actor)
        gl.uniform1f(m('roll'),opts.roll??0)
        gl.drawArrays(gl.TRIANGLES,actor,count-actor)
        gl.uniform1f(m('roll'),0)
      }else gl.drawArrays(gl.TRIANGLES,0,count)
      if(opts.players){
        const foreground=parts.get('close')
        if(foreground)gl.drawArrays(gl.TRIANGLES,...foreground)
        for(const p of opts.players.list){
          const span=parts.get(p.kind),loc=opts.players.poses[p.id]
          if(!span||!loc)continue
          gl.uniform4f(m('pose'),loc.x,loc.y,loc.angle,p.flip?-1:1)
          gl.drawArrays(gl.TRIANGLES,...span)
        }
        gl.uniform4f(m('pose'),0,0,0,0)
      }
    }
    if(current!==key){
      const obj=make()
      parts=obj.parts
      count=parts.values().next().value?.[0]??obj.size/stride
      actor=obj.actorStart/stride
      gl.bufferData(gl.ARRAY_BUFFER,obj.data.subarray(0,obj.size),gl.STATIC_DRAW)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D,label)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,obj.sheet)
      obj.sheet.width=0
      const a=roof?-.73:-.54, b=roof?-.64:-.87, c=roof?-.235:-.51, n=Math.hypot(a,b,c)
      gl.uniform3f(m('sun'),a/n,b/n,c/n)
      gl.uniform1f(m('roof'),+roof)
    }
    if(current!==key||actor||moving||opts.players){
      moving=!!opts.players
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D,null)
      gl.bindFramebuffer(gl.FRAMEBUFFER,light)
      gl.viewport(0,0,2048,2048)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.uniform1i(m('shadowPass'),1)
      draw()
      gl.bindTexture(gl.TEXTURE_2D,shadow)
      gl.uniform1i(m('shadowPass'),0)
      current=key
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,camera)
    if(canvas.width!==width){
      canvas.width=width;canvas.height=height
      allocate(2,picture,width,height,false)
      allocate(3,range,width,height)
    }
    gl.viewport(0,0,width,height)
    gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
    draw()
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.disable(gl.DEPTH_TEST)
    film.use()
    gl.uniform2f(s('pixel'),1/width,1/height)
    gl.uniform2f(s('sunSpot'),sx,sy)
    gl.uniform1i(s('cutout'),+(key==='stall'))
    gl.uniform1f(s('aperture'),aperture*width/1440)
    gl.uniform1f(s('focus'),f+focus)
    gl.uniform1f(s('lens'),800*width/1440)
    gl.uniform1f(s('roof'),+roof)
    gl.drawArrays(gl.TRIANGLES,0,3)
    return canvas
  }
  return shoot
}
let shared:ReturnType<typeof studio>|undefined
export function shoot(...args:Parameters<ReturnType<typeof studio>>){
  shared??=studio(document.createElement('canvas'))
  return shared(...args)
}
