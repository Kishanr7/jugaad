import type { Model } from './model'

export type Point = [number, number, number]
export const pi = Math.PI
export const teak = '#70452e:wood', dark = '#392b25:wood', iron = '#343735:tin'
export const brass = '#d49c4c:brass', ivory = '#f2ddb0', red = '#b3482b'
export const blue = '#267472:wood', tide = '#50938c:wood', shadow = '#182e2c'

// Small variations in cuts and paint should persist across camera moves.
export function dice(seed:number) {
  return () => ((seed = Math.imul(1664525,seed) + 1013904223 | 0) >>> 0) / 4294967296
}

// Split lath laid against a wall. The thin chips leave the wood showing through.
export function chips(m:Model,x:number,y:number,z:number,w:number,h:number,ink:string,n:number) {
  const random=dice((x+423*y+z*89+w)|0)
  for(let i=0;i<n;i++) {
    const a=x+w*(random()-.5),b=y+h*(random()-.5)
    const length=Math.min(w*.16,19)*(.2+random()),height=Math.min(h*.13,6)*(.2+random())
    m.quad([a,b,z],[a+length,b-height*.5,z],[a+length*.66,b+height*.45,z],
      [a-length*.15,b+height,z],ink)
  }
}

export function wire(m:Model,a:Point,b:Point,sag:number,r=.95,col=iron,n=10) {
  let p=a
  for(let i=1;i<=n;i++) {
    const t=i/n
    const q:Point=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+4*sag*t*(1-t),a[2]+(b[2]-a[2])*t]
    m.rod(p,q,r,col,4)
    p=q
  }
}

// Turned profiles for fluted eaves, rolled pots, sheet-metal tanks and kettles.
export function turn(m:Model,x:number,z:number,profile:[number,number][],colors:string[],n=12) {
  function vertex(i:number,k:number):Point {
    const [y,r]=profile[k],angle=(i+.5)*2*pi/n
    return [x+Math.sin(angle)*r,y,z-Math.cos(angle)*r]
  }
  for(let k=1;k<profile.length;k++)for(let i=0;i<n;i++) {
    const ink=colors[(k-1)%colors.length],a=vertex(i,k-1),b=vertex(i+1,k-1),c=vertex(i+1,k),d=vertex(i,k)
    if(!profile[k][1])m.tri(a,b,c,ink)
    else if(!profile[k-1][1])m.tri(a,c,d,ink)
    else m.quad(a,b,c,d,ink)
  }
}

export function potted(m:Model,x:number,y:number,z:number,r:number,h:number,clay='#ab5436') {
  turn(m,x,z,[[y,r*.65],[y-r*1.13,r*.92],[y-r*1.13,r],[y-r*1.41,r],[y-r*1.41,0]],
    [clay,'#803620','#cc7245','#3a2f1c'],9)
  const random=dice(x*331+y*17+z)
  for(let i=0;i<17;i++) {
    const angle=i*2.4,s=Math.sin(angle),c=Math.cos(angle),len=r*(.48+random()*1.65)
    const low=y-r*1.37,hi=low-h*(1.15-len/(3*r))*(.5+random()*.5)
    const a:Point=[x+s*r*.25,low,z+c*r*.25],b:Point=[x+s*len*.67,hi,z+c*len*.67]
    const tip:Point=[x+s*len,hi+len*.6-r*.66,z+c*len]
    const green=['#4d6335','#416249','#889438','#88a052','#356347'][i%5]
    for(const k of [-1,1]) {
      const edge:Point=[b[0]+c*k*r*.27,b[1]+r*.32,b[2]-s*k*r*.27]
      m.tri(a,b,edge,green)
      m.tri(b,tip,edge,green)
    }
  }
}

export function shutters(m:Model,x:number,y:number,z:number,w:number,h:number,
  paint:string,open:number,slats=8) {
  m.box(x,y,z,w+15,h+14,12,dark)
  m.box(x,y,z-7,w,h,5,shadow)
  m.box(x,y+h/2+6,z-9,w+25,11,29,teak)
  m.box(x,y,z-12,4,h,8,teak)
  m.box(x,y-h*.15,z-12,w,4,8,teak)
  for(const k of [-1,1]) {
    const angle=k*open*(k===1?.72:1)
    m.group(x+k*w/2,y,z-13,-angle,()=>{
      const mid=-k*w*.25
      for(const j of [-1,1]) {
        m.box(mid+j*(w/4-4),0,0,8,h,8,paint)
        m.box(mid,j*(h/2-5),0,w/2,10,8,paint)
      }
      const step=(h-20)/slats
      m.box(mid,0,2,w/2-12,h-16,2,shadow)
      for(let i=0;i<slats;i++)m.box(mid,-h/2+10+(i+.48)*step,-2,w/2-13,step*.94,5,
        paint,0,0,-.31)
      m.box(mid-k*w*.165,h*.15,-5,4,14,4,brass)
    })
  }
}

export function rail(m:Model,x:number,y:number,z:number,w:number,depth:number,paint=teak,h=62) {
  m.box(x,y+5,z-depth/2,w+12,12,depth,dark)
  m.box(x,y+3,z-depth,w+23,10,11,paint)
  m.box(x,y-h,z-depth,w+19,8,12,paint)
  m.box(x,y-12,z-depth,w,5,6,paint)
  const count=Math.round(w/19)
  for(let i=0;i<=count;i++) {
    const u=x+w*(i/count-.5)
    m.box(u,y-h/2,z-depth,i%4===0?7:3,h,6,paint)
  }
  for(const k of [-1,1]) {
    const u=x+k*(w/2-7)
    m.box(u,y-h,z-depth/2,8,8,depth,paint)
    m.rod([u,y+depth*.62,z],[u,y+9,z-depth+9],7,teak,4)
    m.box(u,y+10,z-depth/2,12,17,depth+14,teak)
  }
}

// Each panel is cut across the bias and sags between the two supporting arms.
export function canopy(m:Model,x:number,y:number,z:number,w:number,depth:number,drop:number,
  colors:string[],panels:number) {
  const random=dice(x+29*y+depth),width=w/panels
  const edge=(i:number,t:number):Point=>[x-w/2+i*width,
    y+drop*t+Math.sin(pi*i/panels)*t*6+Math.sin(pi*t)*depth*.082+t*i*.39,
    z-depth*t+Math.sin(i*1.3)*t*1.1]
  m.box(x,y,z,w+8,10,12,teak)
  m.rod(edge(0,1),edge(panels,1),3,iron,6)
  for(const i of [0,panels]) {
    m.rod(edge(i,1),edge(i,0),2.7,iron,5)
    m.rod(edge(i,1),[edge(i,0)[0],y+drop+53,z],2.3,iron,5)
  }
  for(let i=0;i<panels;i++) {
    const col=colors[i%colors.length]
    for(let j=0;j<4;j++)m.quad(edge(i,j/4),edge(i+1,j/4),edge(i+1,(j+1)/4),edge(i,(j+1)/4),col)
    const a=edge(i,1),b=edge(i+1,1),length=14+random()*4
    const c:Point=[b[0],b[1]+length,b[2]-2],d:Point=[a[0],a[1]+length,a[2]-2]
    m.quad(a,b,c,d,col)
    m.quad(d,c,[c[0]-width*.2,c[1]+5,c[2]-1],[d[0]+width*.2,d[1]+5,d[2]-1],col)
  }
}
