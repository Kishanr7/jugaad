import { Paper } from './paper'
import { pigeon } from './outdoors'

const deep='#271833', rim='#653046', amber='#ffb74f', fire='#ffe06d'

// A little dovecote made from a reused crate. Three exposed cuts of the card
// under the roof and a separate perch clip in front of the resident pigeons.
export function dovecote(p:Paper) {
  p.at(1044,309,()=>{
    p.path('M-61 31 L-35 0 L114 -22 L156 -6 V22 L92 39Z','#381631b0')
    p.path('M-25 27 L17 -15 L128 -4 L121 23Z','#170f3080')
    for(let i=0;i<2;i++) {
      const x=8+103*i
      p.box(x,0,13,23,p.grad(x,0,x+13,0,'#aa4532',rim,deep),1,deep,1.7)
      p.line(`M${x} 9 v11`,amber,2)
    }
    p.shadow(()=>p.path('M-3 -98 L64 -145 L165 -103 V-5 L126 8 H-3Z',deep),12,'#1b1124a6')
    p.path('M126 -100 L168 -107 V-4 L126 8Z',p.grad(125,-107,148,-11,'#191634','#602045'))
    p.path('M0 -98 L62 -144 L129 -100 V0 H0Z',p.grad(2,-112,88,6,'#bd442e','#e98135','#a13732'),rim,2.2)
    for(let j=0;j<7;j++) {
      const x=6+18*j, top=-103-Math.min(j,6-j)*10
      p.line(`M${x} ${top} V-2`,'#87302e',2)
      p.line(`M${x+2} ${top} V-7`,'#fcbb57',1.3)
    }
    p.path('M1 -97 L59 -143 L131 -92 V-67 L63 -114 L0 -64Z','#672339af')
    p.line('M1 -102 V-3 H129 M129 -100 V-2','#ffc65a',3)
    for(let j=0;j<5;j++) p.line(`M132 ${-77+j*16} l31 -6`,deep,2)
    // The entrance holes are two layers deep. A stripe of sunlight clips
    // the inside edge of the timber face.
    for(const x of [34,94]) p.at(x,-48,()=>{
      p.path('M-23 23 V-9 A23 23 0 0 1 23 -9 V23Z',deep,rim,2)
      p.line('M-22 23 H23 V-11 Q24 -21 14 -28',fire,2.6)
      p.line('M-19 20 V-10 Q-16 -27 0 -28','#8a3531',2.7)
      p.path('M-19 22 L20 6 V22Z','#c572414f')
      pigeon(p,x===34?2:-1,21,x===34?-.98:1.05)
    })
    p.oval(63,-96,15,15,'#591c36','#ffbe5b',2.1)
    p.oval(60,-98,11,11,deep)
    p.line('M56 -105 L54 -93 M61 -107 L60 -89 M67 -104 L66 -93','#9e4937',1.5)
    p.path('M0 -20 H127 L83 2 H0Z','#30112e86')
    p.path('M-11 -22 L3 -30 H132 L122 -20Z',fire,rim,1.4)
    p.box(-11,-23,135,7,p.grad(2,-23,2,-15,'#b34d36',rim),.7,deep,1.3)
    for(let j=0;j<9;j++) p.path(`M${j*15-10} -16 h14 q-7 13 -14 0Z`,j%2?'#bb302e':'#f7a647',rim,1.1)
    p.path('M-9 1 H135 L167 -10 V-3 L135 11 H-9Z',rim,deep,1.8)
    p.line('M-7 2 H133 L163 -9',amber,2.7)
    for(const x of [4,23,98,119]) p.oval(x,6,1.7,1.7,'#ffbe7b')
    // Several overlapping folds reveal the corrugated end of the roof.
    p.path('M-18 -93 L59 -158 L99 -164 L174 -113 L152 -93 L61 -143 L0 -86Z','#194959',deep,3)
    p.path('M59 -158 L99 -164 L174 -113 L146 -98Z','#167875')
    for(let i=0;i<6;i++) {
      p.line(`M${60+i*7} ${-157-i} l78 53`,'#083448',4)
      p.line(`M${60+i*7} ${-158-i} l78 53`,'#53b08e',1.7)
    }
    p.line('M-13 -91 L61 -151 L144 -94',deep,14)
    p.line('M-13 -92 L61 -152 L144 -95','#ad4535',10)
    p.line('M-15 -96 L61 -157 L143 -100',fire,3)
    p.line('M-14 -89 L61 -148 L143 -92',amber,2)
    for(let i=0;i<19;i++) {
      const x=-10+i*8
      p.oval(x,-152+Math.abs(61-x)*(x<61?.807:.69),1.8,1.8,'#ffe083')
    }
    p.path('M-25 -81 L58 -163 L60 -156 L-16 -91Z','#ffbf5d')
    p.line('M56 -160 L100 -165',fire,4)
    p.oval(60,-156,5,5,amber,rim,1.6)
    p.glow(-1,-80,53,'#ffbe5143')
  })
}

export function leftWall(p:Paper) {
  // The hatch door is inset. A valve and a little cotton reel occupy the
  // shadow beneath the pipe, leaving the interaction lane empty.
  p.path('M-6 493 V361 L136 355 V487Z','#50203b',rim,3)
  p.path('M-1 489 V372 L123 366 V480Z',p.grad(0,370,125,476,'#172644','#236067','#2a424e'))
  for(let i=0;i<6;i++) {
    const x=i*20
    p.line(`M${x} 371 L${x+2} 480`,'#162343',2.5)
    p.line(`M${x+3} 378 L${x+5} 482`,'#588077',1.5)
  }
  p.path('M0 376 L128 367 V382 L0 433Z','#1915316f')
  p.line('M12 472 L119 385 M0 382 L123 375 M0 479 L121 471','#182034',11)
  p.line('M11 469 L118 382 M0 379 L124 372 M0 476 L122 468','#638d76',4)
  p.line('M134 357 V486 L0 500',amber,2.4)
  p.box(101,415,23,9,'#cb6e3f',2,deep,1.6)
  p.oval(108,420,2,2,fire)
  p.path('M5 172 H-3 V316 Q-3 349 23 350 H47 V496 H67 V331 H24 V172Z','#130f26a8')
}

export function pipework(p:Paper) {
  const route='M-8 174 H16 V295 Q14 335 39 339 H75 V450 Q75 466 53 466 H38 V477'
  p.line(route,deep,18)
  p.line(route,'#8e413d',13)
  p.line(route,'#d0733d',8)
  p.line('M20 177 V292 Q21 331 44 335 H79 V440 M69 448 Q68 461 57 462',fire,2.7)
  for(const [x,y] of [[16,278],[75,359],[75,438]]) {
    p.box(x-12,y,24,11,'#693245',2,deep,1.8)
    p.line(`M${x-9} ${y+2} h18`,amber,2.2)
  }
  p.oval(76,398,15,15,'#221335a6')
  p.oval(80,393,15,15,'',deep,6)
  p.oval(80,393,15,15,'','#dd4934',4)
  p.line('M66 393 H94 M80 379 V407','#fb6d3d',3.5)
  p.oval(80,393,5,5,amber,deep,1.4)
  p.line('M27 475 H48','#ffd37a',3)
  p.oval(38,488,3,5,'#64c9ca',deep,1)
}
