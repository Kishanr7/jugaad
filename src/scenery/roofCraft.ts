import { bake, Paper } from '../art/paper'
import { pigeon, plant } from '../art/outdoors'
import { jali } from './roofGlaze'

const edge='#57263e', gold='#ffb34c', light='#ffe6a3', teal='#167170', shadow='#281736'

// Polychrome wood. Each post is turned from the same profile, but the
// highlights move from the inside to the outside of the opening.
function spindle(p:Paper,x:number,h:number,lit:boolean) {
  p.at(x,0,()=>{
    const timber=p.grad(-7,0,7,0,...(lit?[edge,'#b6533a',light,'#ffd978','#874146']:
      ['#43203d','#86394a','#ed8660','#b94d41',edge]))
    p.path('M-6 0 H6 L4 6 Q10 10 4 14 L3 22 Q11 30 5 36 L7 42 H-7 L-5 36 Q-11 30 -3 22 L-4 14 Q-10 10 -4 6Z',timber,edge,1)
    p.line('M-5 6 H5 M-4 15 H4 M-6 36 H6',lit?light:gold,1.4)
    p.line('M-6 8 H6 M-5 17 H4 M-7 38 H6',edge,1.5)
  },0,1,h/42)
}

function flower(p:Paper,x:number,y:number,r:number,dye=light) {
  p.at(x,y,()=>{
    for(let i=0;i<8;i++)p.at(0,0,()=>p.path('M0 -1 Q-3 -5 0 -9 Q3 -5 0 -1Z',dye),i*Math.PI/4)
    p.oval(0,0,2.4,2.4,gold,edge,.8)
  },0,r/9)
}

function rail(p:Paper,w:number,n:number) {
  for(let i=0;i<n;i++)spindle(p,w*(i+.5)/n,42,i%4!==0)
  p.box(0,-8,w,10,p.grad(0,-8,0,3,light,gold,'#ae533c',edge))
  p.box(0,41,w,8,p.grad(0,41,0,49,light,'#c44e42',edge))
  for(let i=0;i<w;i+=83)p.line(`M${i} -8l-2 6`,edge,1.4)
}

function railSegment() {
  return bake('chhat terrace rail',270,94,p=>{
    p.at(0,43,()=>rail(p,270,16))
    p.c.clearRect(18,38,134,54)
    p.c.drawImage(jali(),18,36,134,57)
    for(let i=0;i<2;i++)p.at(17+i*135,0,()=>{
      p.box(-12,32,24,62,p.grad(-12,0,12,0,edge,'#bd4c43','#da7647',light,gold))
      p.box(-17,29,34,11,p.grad(0,29,0,40,light,gold,'#8e3343',edge),2)
      p.path('M-9 29 L-5 24 Q-15 18 0 8 Q15 18 5 24 L9 29Z',p.light(3,15,12,light,gold,'#af3d36'),edge,1.3)
      p.oval(0,8,3,6,gold)
      p.box(-9,43,18,39,'#773148',1,light,1.2)
      flower(p,0,63,9)
    })
  })
}

export function parapet() {
  return bake('chhat terrace railing',1620,94,p=>{
    for(let i=0;i<6;i++)p.c.drawImage(railSegment(),i*270,0,270,94)
  })
}

export function terrace() {
  return bake('chhat inlaid court',1620,168,p=>{
    p.c.save()
    p.c.scale(1,168/350)
    p.box(0,0,1620,350,'#934645')
    const colours=['#ec8752','#ee9159','#fac16c','#ef9855','#e97b4f']
    for(let i=0;i<18;i++)for(let j=0;j<4;j++)p.at(90*i,90*j,()=>{
      p.box(1,1,88,88,colours[(i*17+j*j)%5])
      p.line('M2 88V2 H88','#ffdc8e',2.3)
      const border=j===0||j===3||i%9===0
      if(border) {
        p.path('M0 0 L45 45 L90 0Z M0 90 L45 45 L90 90Z','#cf5540')
        p.path('M45 0 L90 45 L45 90 L0 45Z','#ffde8b')
        p.path('M45 13 L77 45 L45 77 L13 45Z',teal)
        flower(p,45,45,27)
      } else {
        p.path('M0 0 L45 20 L90 0 L70 45 L90 90 L45 70 L0 90 L20 45Z',i%2?'#ffca79':'#eb843e',light,1.7)
        p.path('M11 12L45 27L79 11L64 45L79 79L45 63L11 79L27 45Z',i%2?'#dd6340':'#ffc358')
        p.path('M23 45L45 22L67 45L45 68Z',i%3?'#146c6c':'#ae3638',light,2.2)
        p.path('M23 45H67L45 68Z','#47233866')
        p.box(4,5,81,77,p.grad(14,7,72,66,'#fffce85c','#ffeac728','#44203226'))
      }
    })
    p.box(0,0,1620,350,p.grad(0,0,1620,0,'#431b4b96','#67183811','#fff68150','#b0353830','#31173ab3'))
    p.at(928,211,()=>p.glow(0,0,108,'#fffcbdb5'),.1,2,1)
    // The same cut-outs cast long perforated shadows into the tiled floor.
    const cast=bake('chhat rail shadow',270,94,q=>{
      q.c.drawImage(railSegment(),0,0,270,94)
      q.c.globalCompositeOperation='source-in'
      q.box(0,0,270,94,'#321a45')
    })
    p.c.save()
    p.c.transform(1,0,1.12,-2.65,-105,255)
    p.c.globalAlpha=.58
    p.c.filter='blur(.85px)'
    p.c.globalCompositeOperation='multiply'
    for(let i=0;i<6;i++)p.c.drawImage(cast,i*270,0,270,94)
    p.c.restore()
    p.c.save()
    p.c.filter='blur(5px)'
    p.path('M-20 -20H553L302 370H-20Z M1317 -20H1640V370H948Z','#36173596')
    p.c.restore()
    p.box(0,0,1620,35,p.grad(0,0,0,35,'#3d10358e','#25163d00'))
    p.c.restore()
  })
}

// Scalloped cutouts are actually open. A second skin behind the colonnade
// catches the low sun, and the view through changes as the camera passes.
export function arcade(sun:boolean,blue:boolean) {
  return bake('chhat carved arcade'+sun+blue,240,180,p=>{
    const wood=blue?'#154955':'#8e3442'
    const inset=blue?'#2b7470':'#c65344'
    const paint=p.grad(0,0,0,80,shadow,wood,sun?'#ffae5d':inset)
    const arch='M0 108V0H120V108H105V85 Q105 74 96 73 Q101 59 88 56 Q91 43 76 42 Q74 34 67 34 L60 24 L53 34 Q46 34 44 42 Q29 43 32 56 Q19 59 24 73 Q15 74 15 85V108Z'
    for(let i=0;i<2;i++)p.at(120*i,0,()=>{
      p.at(3,4,()=>p.path(arch,shadow,edge,4))
      p.path(arch,paint,sun?light:gold,2.8)
      p.at(-6,-7,()=>p.line(arch,light,1.6),0,1.1,1)
      for(const dir of [-1,1])p.at(60,0,()=>{
        p.line('M5 20 Q35 25 44 50 Q42 58 35 52 Q32 47 39 44 M24 21 Q44 23 48 33',gold,1.8)
        flower(p,44,26,10,sun?wood:light)
        p.path('M29 31 Q12 29 16 23 Q25 23 29 31 M54 36 Q43 39 52 56Z',light)
      },0,dir,1)
    })
    for(const x of [0,120,240])p.at(x,0,()=>{
      const turned=p.grad(-14,0,14,0,shadow,wood,inset,sun?light:gold,wood)
      p.path('M-12 87H12L7 105L10 169H-10L-7 105Z',turned,edge,1.1)
      p.line('M3 98L5 160',light,1.8)
      for(const y of [77,88,151,163,172]) {
        const w=y===88||y===151?12:16
        p.box(-w,y,w*2,9,p.grad(0,y,0,y+9,light,gold,wood,shadow),2)
      }
      p.path('M-7 107L0 98L7 107L0 122Z',wood,gold,1.4)
    })
    p.box(0,0,240,15,p.grad(0,0,0,15,shadow,wood,'#33133699'))
    p.at(0,132,()=>rail(p,240,14))
  })
}

export function lodgers(blue:boolean) {
  return bake('chhat lodge'+blue,240,180,p=>{
    const plank=blue?'#0f575e':'#a23a47'
    p.box(0,0,240,180,p.grad(12,0,92,193,shadow,plank,'#e97642'))
    for(const x of [60,180])p.at(x,0,()=>{
      p.path('M-37 180V73 Q-40 46 -17 42 L0 26L17 42 Q40 46 37 73V180Z',shadow,gold,2.6)
      p.path('M-31 180V75 Q-31 51 -15 49 L0 36 L15 49 Q31 51 31 75V180Z',p.grad(0,50,0,140,plank,'#ed7c33','#fff39d'))
      p.line('M0 40 V169 M-34 79H35 M-34 127H35',shadow,5)
      for(const dir of [-1,1])p.at(0,0,()=>{
        p.path('M15 50 Q16 84 28 115 L20 170 H36V61Z',blue?'#b93240':'#124752')
        p.line('M15 50 Q16 84 28 115 L20 170',gold,2)
      },0,dir,1)
    })
    p.path('M0 0H240V43L0 99Z','#1f113790')
  })
}

// A folded peacock perches over the blue house. Layered train feathers
// trail past the sill. The ochre rings are the exposed card underneath.
function peacock(p:Paper) {
  const indigo='#183353',green='#117573',jade='#38a679'
  p.shadow(()=>{
    p.line('M75 112 L72 128 H62 M87 111 L84 128 H78',gold,3)
    for(let i=0;i<5;i++)p.at(103+i*4,101,()=>{
      const len=[138,167,154,126,104][i]
      p.path(`M0 0 Q39 38 11 ${len-28} Q8 ${len-11} -12 ${len} Q-27 ${len-10} -15 ${len-33} Q12 32 0 0`,
        p.grad(-18,0,29,0,indigo,green,jade,green,indigo),'#113944',2)
      p.line(`M2 3 Q28 45 -6 ${len-12}`,'#8cc270',1.7)
      for(let j=0;j<3;j++)p.at(-5+j*9,len-19-j*37,()=>{
        p.path('M-7 6 Q-13 -5 4 -18 Q12 -2 6 7 Q-2 14 -7 6',gold,light,1.3)
        p.oval(0,2,5.4,7,'#163b66')
        p.oval(-1,4,2.6,3,teal)
      },.12)
    },-.25+i*.045)
    p.path('M34 68 Q31 48 50 49 Q69 50 60 73 Q57 88 78 84 Q109 75 131 119 Q111 109 97 115 Q52 139 46 98 Q44 85 49 73 Q41 75 34 68Z',
      p.grad(32,58,85,121,'#27b5ad','#0b647b','#102656'),shadow,2)
    p.path('M68 91 Q88 70 119 108 Q95 102 88 110 Q72 119 68 91Z',green,light,1.8)
    for(let j=0;j<4;j++)p.line(`M${74+j*6} 90l9 12`,jade,3.5)
    p.path('M35 61Q47 52 55 62Q43 72 35 61',light)
    p.oval(44,61,3,3,shadow)
    p.path('M34 60L20 67L36 67Z',gold,edge,1.4)
    for(let j=0;j<3;j++)p.at(48,51,()=>{
      p.line('M0 0V-16',indigo,2)
      p.oval(0,-16,3.4,5,green,gold,1.4)
    },-.25+j*.53)
  },7,'#1a113ac9')
}

export function balcony(blue:boolean) {
  return bake('chhat balcony'+blue,240,286,p=>{
    p.at(blue?183:88,0,()=>{
      p.line('M0 0V66',shadow,2.5)
      p.glow(0,82,44,'#ff912da3')
      p.path('M-15 72L0 56L15 72L10 98H-10Z',p.light(0,83,22,'#fffad0','#ffb631','#c53134'),shadow,2)
      p.line('M-15 72H15 M-10 98H10 M-5 72L-3 98 M5 72L3 98 M0 56V72',edge,1.5)
      p.oval(0,102,3,6,gold)
    })
    p.at(0,7,()=>p.c.drawImage(arcade(false,blue),0,0,240,180))
    if(blue) {
      peacock(p)
      return
    }
    const x=168
    p.shadow(()=>p.at(x,129,()=>{
      const silk='#138480'
      p.path('M-30 0 Q-4 -5 29 1 L34 76 Q5 82 -28 76Z',p.grad(-32,0,33,0,shadow,silk,silk,'#ffd17d',silk),edge,1.6)
      p.line('M-28 5H29M-27 64Q5 68 32 64 M-27 69Q5 73 33 69',light,2.2)
      for(let i=-3;i<=3;i++)p.line(`M${i*9} 78 v7`,gold,2)
      for(const y of [17,49])for(let i=-1;i<=1;i++)flower(p,i*19,y,6)
      p.path('M0 21L12 33L0 45L-12 33Z',gold,light,1.5)
    },-.037),5)
    pigeon(p,92,130,-.96)
    pigeon(p,48,130,.82)
  })
}

export function planter() {
  return bake('chhat marigolds',180,136,p=>{
    plant(p,122,117,1.22,false)
    plant(p,48,127,1.09)
    plant(p,90,131,.7)
  })
}

export function facade(sun:boolean,blue:boolean) {
  return bake('chhat limewash'+sun+blue,240,310,p=>{
    const wall=blue?'#216571':'#c15348'
    p.box(0,0,240,310,p.grad(16,0,147,299,shadow,wall,sun?'#ffb24f':wall,sun?'#d86447':'#582041'))
    for(let i=0;i<32;i++){
      const x=i*67%280-14,y=(i*i*7+28)%290
      p.box(x,y,27,10,i%2?'#ffc78933':'#54193330',1)
      p.box(x,y+10,27,1,'#ffbc6b65')
    }
    for(const x of [56,180])p.at(x,75,()=>{
      const opening='M-37 143V41Q-37 26 -28 24Q-30 7 -12 10L0 0L12 10Q30 7 28 24Q37 26 37 41V143Z'
      p.shadow(()=>p.path(opening,shadow,sun?light:gold,7),6)
      p.path(opening,shadow,edge,3)
      p.path('M-32 139V47H32V139Z',p.grad(0,44,0,144,shadow,blue?'#c94a39':teal))
      p.line('M-35 42H35 M0 42V143 M-35 92H35',shadow,5)
      for(let j=0;j<10;j++)p.line(`M-29 ${52+9*j}h23m13 0h23`,sun?'#ffc86b':'#fff6b25e',2)
      p.box(-45,141,90,11,p.grad(0,142,0,152,light,gold,edge))
      for(const u of [-30,30])p.path(`M${u-7} 152h14l-4 18h-7Z`,edge)
      flower(p,0,26,12)
    })
    p.path('M0 0H240V46L0 147Z','#290f3299')
    for(let i=0;i<10;i++)p.at(i*24,14,()=>{
      p.path('M0 0H24L12 21Z',blue?'#b74541':teal,gold,1)
      p.oval(12,7,3,3,light)
    })
    p.box(0,0,240,19,p.grad(0,0,0,19,light,wall,edge))
    p.box(0,279,240,31,p.grad(0,279,0,310,wall,shadow))
    p.line('M0 268 H240 M0 276H240',gold,2)
    p.line('M238 0V310',sun?'#ba4939':gold,4)
  })
}

export function brackets(blue:boolean) {
  return bake('chhat corbels'+blue,316,81,p=>{
    p.box(0,0,316,23,p.grad(0,0,0,23,light,gold,'#853849',shadow))
    p.flutes(0,7,316,8)
    p.box(0,14,316,11,blue?'#12434c':'#92303e')
    p.line('M1 15H315M1 24H315',gold,2)
    for(let i=0;i<7;i++)p.at(22+i*45,24,()=>{
      p.path('M-21 0H21L19 11L10 18L7 36L0 51L-7 36L-10 18L-19 11Z',p.grad(-19,0,19,0,shadow,edge,blue?'#267072':'#bc4543',gold),edge,2)
      p.line('M-19 8H18M-10 15H9M-6 35H7',light,2)
      p.oval(0,25,3.5,6,gold)
      p.oval(0,51,3,4,light)
    })
  })
}

export function tiles(sun:boolean,blue:boolean) {
  return bake('chhat enameled roof'+sun+blue,300,112,p=>{
    const hip=blue?'#a33641':'#114959'
    const tile=blue?'#eb6a3a':'#188c85'
    p.box(0,0,300,112,p.grad(40,0,200,106,shadow,hip,tile,sun?gold:hip))
    for(let i=0;i<12;i++)p.at(i*25,0,()=>{
      for(let j=0;j<5;j++)p.at(0,22*j,()=>{
        p.path('M0 0 H25 V14 Q12 29 0 14 Z',i%2?'#fff9b917':'#360f3020',hip,1)
        p.line('M3 15 Q12 25 22 15',sun?light:'#fff0ad7d',1.4)
      })
      if(i%3===0) {
        p.box(-5,0,10,112,p.grad(-5,0,5,0,edge,hip,gold,light))
      }
    })
    p.box(0,0,300,6,light)
    p.box(0,106,300,6,gold)
    p.box(294,0,6,112,light)
  })
}

export function eaves(blue:boolean) {
  return bake('chhat painted eaves'+blue,300,48,p=>{
    p.box(0,0,300,19,p.grad(0,0,0,19,light,gold,'#cc5237',edge))
    p.flutes(0,6,300,7)
    for(let i=0;i<12;i++)p.at(i*25,15,()=>{
      p.path('M0 0H25Q28 9 18 14L12 24L6 14Q0 11 0 0Z',blue?'#c54335':'#104954',gold,1.8)
      flower(p,12,9,8)
      p.oval(12,25,2.5,4,light)
    })
    p.line('M0 1H300',light,2)
  })
}

export function soffit() {
  return bake('chhat underside',240,220,p=>{
    p.box(0,0,240,220,p.light(160,80,170,'#993850',shadow,edge))
    for(let j=0;j<4;j++){
      const x=6+j*15
      p.box(x,x,240-2*x,220-2*x,'',1,j%2?'#b55d46':shadow,6)
    }
    flower(p,120,110,47,'#b95745')
  })
}

export function crest() {
  return bake('chhat kalash',140,82,p=>{
    const metal=p.grad(50,0,89,0,'#85363c','#e67626',light,gold,edge)
    p.path('M70 0L74 24Q78 28 75 35Q96 46 79 58L88 73H52L61 58Q44 46 65 35Q60 27 66 24Z',metal,edge,1.2)
    p.line('M60 57H80 M64 34 H76 M66 25H74',light,3)
    p.path('M1 81L22 68H118L139 81Z',p.grad(0,0,140,0,edge,'#d84640',gold))
    p.line('M19 69H121',light,3)
    p.path('M69 6Q44 1 35 12T4 15Q19 25 37 18T69 19Z','#f86135',gold,1.3)
  })
}
