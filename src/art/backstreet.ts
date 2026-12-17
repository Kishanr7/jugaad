import { Paper } from './paper'

const indigo='#3f2848', rose='#853653', terracotta='#c34542', amber='#ffa546', apricot='#ffd47e', teal='#295964'

// Projected fronts and returns of hand-folded buildings. Cornices sit proud of
// both faces. The sunset only catches the planes that turn toward the right.
function cornice(p:Paper,x:number,y:number,w:number,h:number,dx:number,dy:number) {
  p.at(x,y,()=>{
    p.path(`M0 0 h${w} l${dx} ${dy} h-${w}Z`,apricot)
    p.path(`M0 0 h${w} v${h} H0Z`,p.grad(0,0,0,h,'#f0985c','#a44240'))
    p.path(`M${w} 0 l${dx} ${dy} v${h} l${-dx} ${-dy}Z`,'#ffb758')
    p.line(`M0 1 h${w} l${dx} ${dy}`,'#ffe697',1.6)
    p.line(`M1 ${h} H${w}`,rose,1.3)
  })
}

function jharokha(p:Paper,x:number,y:number,s:number,lit:boolean) {
  p.at(x,y,()=>{
    // A scalloped window, deep reveal and fretwork sill.
    const scallop='M-14 0 V-31 Q-16 -37 -9 -38 Q-12 -45 -4 -46 L0 -53 L5 -46 Q12 -45 10 -39 Q16 -39 14 -32 V0Z'
    p.path(scallop,lit?p.grad(0,-52,0,0,'#ffe88d','#ff7940'):indigo,amber,3.3)
    p.path('M-14 0 V-31 Q-16 -37 -9 -38 Q-12 -45 -4 -46 L0 -53 L5 -46 L-1 -40 Q-7 -37 -4 -34 L-9 -29 V0Z','#40254c97')
    p.line('M-11 -28 H12 M1 -28 V-1','#6e3046',2.2)
    if(lit) {
      p.glow(3,-17,23,'#ff97344f')
      p.line('M-6 -11 V-24 M6 -15 V-24','#fff6aa',2.4)
    } else {
      p.path('M-10 -26 H0 L-1 0 H-10Z',teal)
      p.line('M-8 -24 H-3 M-8 -20 H-3 M-8 -16 H-3','#e59967',1.5)
    }
    p.path('M-19 -8 H18 V5 L11 8 L8 14 L3 8 H-3 L-8 14 L-11 8 L-19 5Z',terracotta,rose,1.5)
    p.line('M-19 -7 H19 M-18 4 H18',apricot,1.8)
    for(let j=-2;j<3;j++) p.path(`M${7*j} -6 l3 4 -3 4 -3 -4Z`,indigo)
    p.path('M-23 -54 L-12 -63 H13 L23 -54Z',teal)
    p.path('M1 -63 H13 L23 -54 H8Z','#68b490')
    p.line('M-23 -54 H23',amber,3)
    p.path('M-21 -51 H21 L-2 -47 L-21 -35Z','#4b153c60')
  },0,s)
}

function ribbon(p:Paper,x:number,y:number,w:number,sag:number) {
  p.at(x,y,()=>{
    p.line(`M0 0 Q${w*.5} ${sag*2} ${w} 0`,indigo,1.5)
    for(let i=1;i<9;i++){
      const t=i/9, x=w*t, y=4*t*(1-t)*sag
      const bright=i%3!==0
      if(bright)p.glow(x,y+4,12,'#ffb43aab')
      p.oval(x,y+3,2.2,3,bright?'#fff9a5':'#f17253')
    }
  })
}

function haveli(p:Paper) {
  p.at(274,288,()=>{
    p.c.transform(1,.026,0,1,0,0)
    // A rooftop drying line disappears behind the projecting corner room.
    p.line('M-75 -21 V-59 M-76 -54 Q-27 -26 29 -51',indigo,2)
    p.path('M-63 -48 L-41 -42 L-43 -15 L-67 -18Z M-7 -41 L8 -45 L12 -24 L-2 -20Z',terracotta)
    p.path('M-37 -43 L-18 -42 L-19 -11 L-36 -11Z',teal)
    p.line('M-35 -17 H-19 M-64 -24 L-45 -21',amber,2.5)
    p.shadow(()=>p.path('M-54 9 L-5 -20 H125 L172 0 L171 147 L-54 150Z',indigo),12,'#6d244756')
    p.path('M-54 9 L-5 -20 H125 L172 0 L129 15 H-54Z','#ffa558')
    p.path('M128 4 L172 -8 V145 L128 149Z',p.grad(120,-6,158,140,'#f59248','#c7554b'))
    p.path('M-54 6 H128 V143 H-54Z',p.grad(0,0,0,145,'#ad4052','#71345c','#552850'))
    p.line('M128 8 V138 M159 -1 V110',apricot,2)
    for(let j=0;j<2;j++) {
      const y=29+j*59
      p.path(`M138 ${y} l13 -4 v28 l-13 4Z`,rose)
      p.line(`M139 ${y+1} l10 -3 M151 ${y} v24`,amber,1.7)
    }
    for(let j=0;j<4;j++) jharokha(p,-27+43*j,75,.89,j===2)
    p.path('M-44 14 H130 L84 32 H-14 L-44 54Z','#4117377a')
    p.path('M130 12 L169 -1 L163 10 L130 29Z','#6f213b5c')
    cornice(p,-59,2,192,11,46,-13)
    p.path('M-50 96 H130 L90 109 H-51Z','#3516348f')
    cornice(p,-57,87,190,8,42,-11)
    p.path('M-48 100 H124 V135 H-48Z',teal)
    for(let j=0;j<7;j++) p.box(-49+25*j,101,6,32,rose)
    // Rooftop loggia, balusters and pierced screen.
    p.path('M14 -66 H108 V-3 H14Z',p.grad(0,-66,0,-3,'#a23e54','#e17746'))
    p.path('M108 -66 L137 -75 V-17 L108 -4Z','#ff9a45')
    p.path('M112 -50 L130 -57 L129 -22 L112 -16Z',terracotta)
    p.line('M114 -49 V-18 M120 -52 V-22 M126 -53 V-24','#ffdc78',2)
    for(let j=0;j<3;j++) jharokha(p,30+31*j,-15,.67,j!==1)
    p.path('M14 -66 H108 L79 -51 H14Z','#50224670')
    cornice(p,7,-73,108,8,27,-9)
    p.path('M17 -74 L35 -98 L79 -98 L106 -74Z',teal)
    p.path('M79 -98 L106 -103 L135 -84 L106 -74Z','#51a29a')
    p.path('M34 -98 L58 -104 H107 L79 -98Z',apricot)
    p.line('M77 -97 L104 -75 M108 -76 L134 -84 M36 -98 H78',apricot,2.1)
    for(const y of [-94,-88,-82]) p.line(`M${32-(y+94)*.7} ${y} H${81+(y+94)*1.2}`,'#67989a',1.8)
    p.line('M-37 -21 H125 M-38 -2 H125',indigo,3)
    for(let j=0;j<14;j++) p.line(`M${12*j-35} -21 v18`,indigo,2.6)
    ribbon(p,-30,-22,153,12)
    p.path('M15 -21 H39 V13 L14 10Z','#bb2849')
    p.line('M16 0 H38 M16 6 H38',amber,2.1)
  })
}

function courtyard(p:Paper) {
  // An open gallery across the lane. Angled roof plane and projecting
  // shutters pick up last light while the recesses have gone cool.
  p.at(783,333,()=>{
    p.c.transform(1,-.045,0,1,0,0)
    p.path('M-40 17 L-13 -3 L187 -25 L221 -8 V125 H-40Z',indigo)
    p.path('M-34 10 H175 V118 H-34Z',p.grad(0,10,0,92,'#753560','#442947'))
    p.path('M-34 10 L6 -8 L204 -12 L178 11Z',amber)
    p.path('M-40 24 L-18 13 V118 H-40Z',terracotta)
    for(let i=0;i<4;i++) p.at(9+43*i,28,()=>{
      p.box(0,0,21,49,i%2?'#db6049':apricot)
      p.line('M11 1 V48 M1 15 H21',rose,2.7)
      p.path('M0 2 L-8 -2 V39 L0 45Z M22 1 L32 -4 V41 L22 46Z',teal)
      p.line('M24 4 L31 0 M24 9 L31 5 M24 14 L31 10 M24 19 L31 15','#69a48f',1.6)
      p.path('M-6 31 L29 26 L15 42 L-5 49Z','#421b4077')
    })
    cornice(p,-24,7,209,10,21,-10)
    p.path('M-24 17 H188 V31 L-24 24Z','#41133566')
    p.line('M-12 61 H174 M-10 74 H174',terracotta,4.5)
    for(let j=0;j<16;j++) p.line(`M${j*12-9} 62 v14`,rose,2)
    // Graded stairs and a narrow handrail on the sunward return.
    p.path('M0 6 H29 V-4 H42 V-16 H55 V-28 H68 V-40 H81 V-52 H95 V5Z',terracotta)
    p.line('M0 6 H29 V-4 H42 V-16 H55 V-28 H68 V-40 H81 V-52 H95',apricot,2)
    p.line('M17 5 V-10 L93 -79 M47 -15 V-37 M77 -44 V-63',indigo,2)
    p.path('M91 1 V-93 H165 V-16 L166 9Z',p.grad(94,0,138,-88,'#35737c','#20525d'))
    p.path('M165 -90 L208 -101 V-5 L165 8Z','#173952')
    p.box(108,-60,40,62,indigo,1)
    p.box(114,-55,28,51,amber)
    p.line('M127 -54 V-4 M114 -38 H142',indigo,3)
    p.glow(124,-40,41,'#ffb74d6e')
    p.path('M90 -89 H165 V-79 L90 -60Z','#301d4288')
    cornice(p,82,-97,93,10,38,-9)
    p.box(100,-115,42,19,indigo,4)
    p.line('M101 -110 H141 M110 -119 H133','#9e5565',3)
    p.line('M202 -108 V-150 M188 -141 H222 M196 -148 V-134 M208 -148 V-134 M216 -148 V-134',indigo,2.2)
    ribbon(p,-8,-21,103,13)
  })
}

export function neighbours(p:Paper) {
  haveli(p)
  courtyard(p)
  // Atmospheric perspective is strongest low in the lane.
  p.box(0,148,1200,285,p.grad(0,157,0,437,'#ffae6a00','#ff81480e','#d6676031'))
  p.glow(714,355,248,'#ffaf592e')
}
