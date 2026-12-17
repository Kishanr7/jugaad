import { bake, Paper } from '../art/paper'
import type { Platform } from '../types'
import type { SetBuilder } from './set'

type Corner=readonly [number,number,number]
const ink='#32172c',dark='#5a2536',rose='#a64135',sun='#ffdf8f',brass='#ec913c',patina='#165058'

function boss(p:Paper,x:number,y:number,r=4) {
  p.oval(x-1,y+2,r+1,r,ink)
  p.oval(x,y,r,r,p.light(x+r*.37,y-r*.6,r*1.8,'#fffbd0',brass,'#92342f'),ink,1.2)
  p.line(`M${x-1.5} ${y+1.5}l3 -3`,dark,1.1)
}

// Match the bands that wrap around the playable lip. Reuse three lengths
// of stock across the campaign instead of baking a sheet for each puzzle.
function timber(n:number,top:boolean) {
  const w=n*196
  return bake('gallery joists'+n+top,w,44,p=>{
    p.box(0,0,w,44,top?p.grad(0,0,0,44,'#bc5736','#ffc95c','#f8a449','#ffe998'):
      p.grad(0,0,0,44,'#24142d','#42203a','#773442','#431b29','#ac5032'))
    for(let i=0;i<n*7;i++)p.at(i*28,0,()=>{
      p.path('M1 0H27V44H1Z',i%2?'#ffba4826':'#6c263228')
      p.line('M0 1V43 M14 16L16 34',top?'#7b353386':'#2b1625a0',2)
      p.line('M2 3V42 M18 14V23',top?'#ffe391':'#ee965866',1.6)
      if(!top) {
        p.path('M4 34L14 16L24 34Z',patina,brass,1.6)
        p.oval(14,28,2,2,sun)
      }
    })
    p.box(0,35,w,9,p.grad(0,35,0,44,ink,rose,brass,dark))
    p.line(`M0 2H${w} M0 39H${w}`,top?sun:brass,2)
    for(let i=0;i<=n;i++)p.at(13+(w-26)*i/n,0,()=>{
      p.box(-8,0,16,44,p.grad(-9,0,9,0,ink,rose,'#c2452d',brass,dark))
      p.line('M-6 2V42M5 1V40',sun,1.4)
      boss(p,0,30)
    })
  })
}

function cap() {
  return bake('gallery end grain',48,28,p=>{
    p.box(0,0,48,28,p.grad(0,0,48,12,'#813334','#b65237','#71313c',ink))
    p.line('M0 1H48M1 4H48',sun,2)
    p.flutes(0,18,48,8)
    p.box(24,1,14,25,patina,1,ink,1.4)
    boss(p,31,10)
    p.line('M26 2V23 M2 14H18',brass,1.6)
  })
}

function fascia() {
  return bake('gallery carved frieze',812,24,p=>{
    p.box(0,0,812,22,p.grad(0,0,0,23,ink,patina,'#13333f',ink))
    for(let j=0;j<29;j++)p.at(j*28,1,()=>{
      p.path('M0 2L14 19L28 2L14 8Z',brass,ink,1.5)
      p.path('M8 6L14 0L20 6L14 13Z',j%2?rose:patina,sun,1.5)
      p.oval(0,11,3,3,brass)
    })
    p.line('M0 19H812',brass,2)
    p.line('M0 22H812',ink,2)
  })
}

// Paired wrought-iron tension rods. The brass eyes terminate on the
// balcony's front rail and on a band around the rear joist.
function tie() {
  return bake('gallery suspension rods',184,30,p=>{
    p.shadow(()=>{
      p.box(7,9,170,11,ink,4)
      p.box(7,10,170,6,patina,2)
      p.line('M9 10H173',brass,2.4)
      for(const x of [9,24,151,174]){
        p.box(x-4,4,8,20,p.grad(x-4,0,x+4,0,dark,sun,brass,rose),2,ink,1.4)
        boss(p,x,14,4)
      }
      p.path('M73 15L91 4L109 15L91 25Z',patina,brass,2)
      boss(p,91,14)
    },2)
  })
}

// An open, load-bearing knee. The curl and the two strips of brass are
// separate cuts, leaving the architecture visible through the negative space.
function knee() {
  return bake('gallery pierced bracket',156,122,p=>{
    p.shadow(()=>{
      p.path('M2 1H155V12Q121 13 116 31Q90 27 79 48Q45 53 36 80Q15 83 16 114H2Z M21 18V68Q54 28 96 18Z',
        p.grad(0,0,111,77,ink,'#511b31',patina,'#348078'),ink,2)
      p.line('M3 6H147 M6 7V104 M19 66Q52 26 96 18H19V64','#dd763e',2.8)
      p.line('M144 12 Q117 14 114 28Q90 25 77 45Q46 50 33 76Q14 83 14 106',brass,2.8)
      p.line('M26 48Q43 38 44 30Q44 19 34 23Q28 25 34 32 M45 32 Q62 20 67 23',ink,6)
      p.line('M26 48Q43 38 44 30Q44 19 34 23Q28 25 34 32 M45 32 Q62 20 67 23',brass,2)
      for(const [x,y] of [[11,14],[124,13],[65,43],[27,71],[9,100]])boss(p,x,y)
      for(const [x,y] of [[109,30],[71,48],[28,82]]) {
        p.oval(x,y+2,5,7,brass,dark,1.6)
        p.oval(x+1,y,2,3,sun)
      }
    },4,'#29132bb0')
  })
}

function column() {
  return bake('gallery turned column',58,201,p=>{
    const finish=p.grad(16,0,43,0,ink,'#5c2738','#993635','#dc6d38','#ffbf63',ink)
    p.path('M13 4H45V31L38 57L41 160L46 177H12L17 160L20 57L13 31Z',finish,ink,2)
    p.line('M23 60L20 147 M30 60L31 147','#57243c',2)
    p.line('M34 61L37 151',brass,2.5)
    for(const [y,w] of [[3,54],[17,44],[31,36],[46,28],[146,27],[162,36],[179,45],[190,55]]) {
      p.box(29-w/2,y,w,10,p.grad(0,y,0,y+10,sun,brass,'#a94132',ink),2,ink,1)
      p.line(`M${31-w/2} ${y+2}h${w-5}`,sun,1.4)
    }
    for(const y of [43,148])p.at(29,y,()=>{
      p.path('M0 -15L13 0L0 19L-13 0Z',patina,brass,2)
      boss(p,0,0,4)
    })
    for(const x of [10,48])boss(p,x,194,3)
  })
}

function foot() {
  return bake('gallery cast foot',190,102,p=>{
    p.c.filter='blur(2px)'
    p.path('M99 18L169 13L78 97L4 90L55 66Z','#33163783')
    p.path('M140 12L182 9L91 83L44 79Z','#2f193b67')
    p.at(136,19,()=>p.glow(0,0,19,'#21122cec'),0,2.6,1)
  })
}

function mount() {
  return bake('gallery shoe',66,88,p=>{
    p.shadow(()=>{
      p.path('M12 18L32 3L53 18L58 60L33 79L8 60Z',p.grad(0,12,54,68,dark,patina,ink),ink,3)
      p.path('M15 20L32 8L50 20L53 58L33 72L13 58Z','',brass,2)
      for(const x of [20,45])for(const y of [26,54])boss(p,x,y,4)
    },7,'#230e2dc4')
  })
}

function plinth() {
  return bake('gallery balcony pedestal',98,40,p=>{
    p.box(0,10,98,29,p.grad(0,10,0,39,'#201032d6','#32112e00'))
    p.path('M1 13H95L83 28H18Z',patina,ink,1.8)
    p.line('M19 25H82',brass,2)
    p.box(2,7,94,11,p.grad(0,6,0,18,sun,'#df8134','#984230',ink),2,ink,1.5)
    p.box(10,2,78,8,p.grad(0,2,0,10,brass,rose,dark),1,ink,1.2)
    for(const x of [14,84])boss(p,x,12,3)
  })
}

export function gallery(s:SetBuilder,platforms:Platform[]) {
  for(const plank of platforms) {
    const {w,h,x,y}=plank
    const angle=(plank.rot||0)*Math.PI/12,c=Math.cos(angle),r=Math.sin(angle)
    const at=(dx:number,dy:number,z:number):Corner=>[x+dx*c-dy*r,y+dx*r+dy*c,z]
    const left=-w/2,right=w/2,top=-h/2,low=h/2
    const span=w>520,high=span&&y<116,depth=high?95:Math.abs(y-294)<70?86:62
    // The rear timber shades the face of the wall and the upright below.
    const shade=bake('gallery shade',240,72,p=>{
      p.box(0,0,240,72,p.grad(0,0,0,72,'#130826a8','#2b10335e','#52213c00'))
    })
    s.quad(shade,at(left-12,low,depth),at(right,low,depth),at(right-20,low+36,depth),at(left-30,low+36,depth))
    const nearLeft=x<600,side=nearLeft?1:-1

    if(high||(!span&&y<342)) {
      // For the high crossing, land on the two carved corner posts of the
      // havelis. Short side shelves fasten to just the nearest house.
      for(const dir of high?[1,-1]:[side]) {
        const l=dir===1,deck=l?292:238
        const end=-(w/2-14)*dir
        const [px,py]=at(end,low,0)
        const upper=py<deck-15
        const wallX=l?(upper?231:147):(upper?1029:1104)
        const wallZ=(l?74:106)+(upper?0:105)-3
        const footY=upper?deck:Math.min(py+114,504)
        const reach=Math.min(high?143:170,w*.64)
        const [tip,tipY]=at(end+dir*reach,low,0)
        const height=Math.min(high?122:115,footY-py)
        // A mortise on the wall and two perpendicular faces of the bracket.
        if(high){
          // Carry the outer corner down to the terrace unless another
          // playable shelf already passes through the post's footprint.
          if(l&&!platforms.some(q=>q!==plank&&q.y>deck-40&&Math.abs(q.x-wallX)<q.w/2+23)){
            const z=wallZ+8
            s.quad(foot(),[wallX-133,550,z+30],[wallX+50,550,z+30],
              [wallX+50,550,2],[wallX-133,550,2])
            s.face(column(),wallX-23,deck+6,z,56,544-deck)
          }
          // A saddle wraps the balcony corner and takes the post's weight.
          s.face(plinth(),wallX+(l?-67:-31),footY-8,wallZ,98,40)
          s.face(column(),wallX-24,py-10,wallZ-2,48,footY-py+7)
        }
        s.face(mount(),wallX-32,py+height-61,wallZ-1,64,77)
        s.quad(knee(),[wallX,py,wallZ-2],[px,py,7],[px,py+height,7],[wallX,py+height,wallZ-2])
        s.quad(knee(),[wallX,py,wallZ-3],[tip,tipY,depth*.7],
          [tip,tipY+height,depth*.7],[wallX,py+height,wallZ-3])
        // The two knees meet obliquely. Close the wedge over them with
        // a board that runs from the projecting lip into the wall socket.
        s.quad(timber(1,false),[px,py,6],[tip,tipY,6],[tip,tipY,depth*.7],[wallX,py,wallZ])
        if(!upper&&py>deck+38) {
          const anchor=l?226:1033,front=l?71:103
          const [eye,eyeY]=at(end+dir*Math.min(w-34,171),top+4,depth-6)
          s.face(mount(),anchor-19,deck-14,front,38,43)
          s.quad(tie(),[anchor,deck-2,front-1],[eye,eyeY-9,depth-6],
            [eye,eyeY+9,depth-6],[anchor,deck+16,front-1])
          s.quad(tie(),[anchor-7,deck+5,front-1],[px-7,py-5,6],
            [px+7,py-5,6],[anchor+7,deck+5,front-1])
        }
      }
    } else {
      // On the open terrace, feet and diagonal braces go all the way down
      // to the tile plane. Their shadows stay behind the playable surface.
      const count=span?3:2
      for(let i=0;i<count;i++){
        const dx=left+21+(w-42)*i/(count-1),dir=i===count-1?-1:1
        const [X,Y]=at(dx,low,0),rise=550-Y,z=depth-5
        const len=Math.min(rise*.72,w*.32,104)
        s.quad(foot(),[X-119,550,62],[X+43,550,62],[X+43,550,0],[X-119,550,0])
        s.face(column(),X-24,Y,z,48,rise)
        if(rise>63) s.quad(knee(),[X,Y,z],[X+dir*len,Y,5],[X+dir*len,Y+len*.77,5],[X,Y+len*.77,z])
      }
    }
    const sections=Math.ceil(w/233)
    if(high)s.face(fascia(),x+left,y+low-1,depth,w,12)
    for(const dx of [left,right])s.quad(cap(),at(dx,top,0),at(dx,top,depth),at(dx,low,depth),at(dx,low,0))
    s.quad(timber(sections,false),at(left,low,0),at(right,low,0),at(right,low,depth),at(left,low,depth))
    s.quad(timber(sections,true),at(left,top,depth),at(right,top,depth),at(right,top,0),at(left,top,0))
  }
}
