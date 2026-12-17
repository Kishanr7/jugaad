import type { Model, P } from './model'

const {sin,cos,PI}=Math, tau=PI*2
const clay='#c36739', lime='#f4c689', cream='#ffe4ac', grout='#a4653d', teal='#197a74', peacock='#184b50'
const oak='#8d4929:wood', teak='#67352a:wood', edge='#c48043:wood', brass='#dea748:brass'
const iron='#302e36:tin', steel='#a4b4b5:tin', bright='#d4dbcc:tin', copper='#b85e34:brass', red='#c92e20'

// A wheel-thrown section, from the foot up to the lip and back inside.
type Section=[number,number,string]
function vessel(m:Model,profile:Section[],n=16){
  const at=([r,h]:Section,a:number):P=>[r*cos(a),-h,r*sin(a)]
  for(let j=1;j<profile.length;j++){
    const l=profile[j-1],h=profile[j]
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n
      if(h[0]===0)m.tri(at(l,a),at(l,b),at(h,b),l[2])
      else m.quad(at(l,a),at(l,b),at(h,b),at(h,a),l[2])
    }
  }
}

function roofs(m:Model){
  const block=(x:number,y:number,z:number,w:number,c:string)=>{
    m.box(x,y+420,z+148,w,840,296,c)
    m.box(x,y,z+144,w+16,13,315,cream)
    m.box(x,y+39,z-3,w+7,9,16,clay)
    for(const s of [-1,1]){
      m.box(x+s*w*.26,y+120,z-4,52,94,12,teak)
      m.box(x+s*w*.26,y+120,z-11,42,86,9,peacock)
      m.box(x+s*w*.26,y+66,z-13,72,10,43,edge)
      m.box(x+s*w*.26,y+164,z-12,63,7,24,cream)
      for(const dx of [-12,12])m.box(x+s*w*.26+dx,y+120,z-17,9,85,4,teal)
    }
  }
  for(let i=0;i<8;i++)block(-420+i*298,101+83*sin(i*4.2),2150,301,i%2?'#d89065':'#e6b570')
  m.group(850,99,1610,0,()=>{
    block(0,0,0,207,'#df9a5f')
    for(const x of [-74,-24,24,74])m.box(x,-55,25,16,114,16,lime)
    m.box(0,-110,65,232,15,218,clay)
    m.box(0,-93,65,197,11,188,edge)
    for(const x of [-74,-24,24,74])m.box(x,-77,25,29,21,31,cream)
    m.group(0,-118,65,0,()=>vessel(m,[[95,0,teal],[102,38,teal],[93,73,teal],
      [46,105,teal],[9,129,brass],[3,171,brass],[0,181,brass]]))
  })
  block(287,149,980,310,'#e38a56')
  block(608,239,1170,359,'#dda26a')
  block(911,176,895,255,'#75ad99')
  block(230,289,595,416,'#ce6449')
  block(798,315,675,450,'#d39056')
  for(const [x,y,s] of [[496,-6,1],[582,-78,.67],[686,-13,.46]]){
    for(const f of [-1,1]){
      m.tri([x,y,1480],[x+f*28*s,y-34*s,1480],[x+f*21*s,y-10*s,1480],teak)
      m.tri([x+f*21*s,y-10*s,1480],[x+f*28*s,y-34*s,1480],[x+f*61*s,y-20*s,1480],teak)
    }
  }
  m.rod([388,156,967],[388,89,967],3,teak)
  m.rod([388,98,967],[638,159,887],2,teak)
  m.rod([638,159,887],[892,129,807],2,teak)
  m.rod([892,129,807],[892,215,807],3,teak)
  for(const x of [315,923])m.rod([x,201,801],[x,370,801],5,oak)
  for(let i=0;i<10;i++){
    const p=(u:number):P=>[315+60.8*u,204+46*sin(u*PI/10),801]
    m.rod(p(i),p(i+1),2,teak,5)
    if(i===1||i===2||i===7){
      const [x,y,z]=p(i)
      m.box(x+29,y+34,z,49,i===2?55:72,3,i===7?'#e68218:cloth':'#c72d28:cloth',0,.21*cos(i*PI/10))
    }
  }
}

function windowWall(m:Model){
  m.group(610,0,330,0,()=>{
    const front=-33
    m.box(0,517,0,2360,250,66,teal)
    for(const s of [-1,1]){
      m.box(s*702,20,0,960,860,66,lime)
      m.box(s*702,374,-37,960,106,10,teal)
      m.box(s*702,321,-42,960,9,18,peacock)
      m.box(s*702,312,-42,960,7,13,cream)
      for(const [x,w,c] of [[225,17,teak],[238,18,teal],[252,8,cream],[260,8,clay]] as const){
        m.box(s*x,279,-40,w,251,22,c)
      }
      for(const y of [153,381]){
        m.box(s*242,y,-49,61,19,35,peacock)
        m.box(s*242,y-8,-53,67,6,40,cream)
        m.box(s*242,y+9,-53,62,5,37,clay)
      }
      for(let i=0;i<6;i++)m.box(s*239,189+i*33,-52,8,8,4,cream,0,PI/4)
    }
    // The cutout has real reveals. Small steps in each strip throw separate shadows.
    const arc=(a:number,r:number,z:number):P=>[r*sin(a),154-(r-22)*cos(a),z]
    for(let i=0;i<36;i++){
      const a=(i/36-.5)*PI,b=((i+1)/36-.5)*PI
      const [x]=arc(a,222,0),[u]=arc(b,222,0)
      m.quad([x,-500,front],[u,-500,front],arc(b,222,front),arc(a,222,front),lime)
      m.quad(arc(a,222,front),arc(b,222,front),arc(b,222,33),arc(a,222,33),clay)
      for(const [r,t,z,c] of [[216,231,-41,teak],[230,249,-55,teal],[248,254,-57,cream],[253,265,-47,clay]] as const){
        m.quad(arc(a,r,z),arc(b,r,z),arc(b,t,z),arc(a,t,z),c)
        m.quad(arc(a,r,z),arc(b,r,z),arc(b,r,front),arc(a,r,front),c)
        m.quad(arc(a,t,z),arc(b,t,z),arc(b,t,front),arc(a,t,front),c)
      }
      if(i%2===0){
        const p=arc(b,239,-56)
        m.box(...p,9,9,3,cream,0,b+PI/4)
      }
    }
    m.box(0,401,-33,577,22,164,oak)
    m.box(0,391,-39,590,8,169,edge)
    m.box(0,413,-59,547,10,106,teak)
    for(const x of [-182,182])m.rod([x,413,-104],[x,483,-36],11,oak,6)
    for(const y of [327,365])m.rod([-223,y,16],[223,y,16],4.3,teak)
    for(const x of [-197,-107,107,197])m.rod([x,318,16],[x,392,16],3.6,peacock)
  })
}

function counter(m:Model,x:number,y:number,s:number){
  m.group(x+s*402,y,194,0,()=>{
    m.box(0,110,2,780,181,229,teal)
    m.box(0,14,0,804,28,269,oak)
    m.box(0,3,0,808,8,273,edge)
    m.box(0,20,-133,804,5,7,teak)
    for(let i=0;i<4;i++){
      const u=(i-1.5)*190
      m.box(u,111,-116,181,133,10,peacock)
      m.box(u,111,-121,165,118,8,teal)
      if(i===3&&s===-1)continue
      m.box(u,70,-127,65,18,9,teak)
      m.rod([u-22,73,-143],[u+22,73,-143],5,brass)
      for(const d of [-22,22])m.rod([u+d,73,-130],[u+d,73,-144],5,brass)
    }
  })
}

function greens(m:Model){
  vessel(m,[[22,0,clay],[32,48,clay],[37,48,'#ae4927'],[37,57,clay],[30,57,teak],[0,53,teak]])
  for(let i=0;i<12;i++){
    const a=i*2.4,x=cos(a),z=sin(a)
    const c=['#4d732d','#98b63d','#5d9c44'][i%3],h=77+25*sin(i*8)
    const o:P=[x*7,-51,z*7],t:P=[x*27,-h,z*27],k:P=[x*46,-h-8,z*46]
    m.rod(o,t,1.6,'#5a7d29',5)
    m.tri(t,[x*40+z*13,-h-12,z*40-x*13],k,c)
    m.tri(t,[x*40-z*12,-h-12,z*40+x*12],k,c)
    m.tri(t,[x*18+z*8,-h-17,z*18-x*8],[x*18,-h-31,z*18],c)
    m.tri(t,[x*18-z*8,-h-17,z*18+x*8],[x*18,-h-31,z*18],c)
  }
}

function rail(m:Model){
  for(const x of [-113,364]){
    m.rod([x,31,214],[x,31,295],7,teak)
    m.rod([x,31,284],[x,31,296],15,copper)
  }
  m.rod([-135,31,214],[387,31,214],6,teak,10)
  m.ball(391,31,214,11,11,11,brass,10)
  for(const [x,y,r,a] of [[-25,201,77,.06],[109,145,34,-.11],[216,177,63,.16]]) {
    m.rod([x,24,211],[x,56,202],3,brass)
    m.group(x,52,202,0,()=>{
      m.box(0,(y-52)/2,0,15,y-52,9,iron)
      m.box(0,29,-4,18,61,10,oak)
      for(const h of [6,48])m.rod([0,h,-8],[0,h,-12],4,brass)
      m.group(0,y-52,-4,.17,()=>{
        const c=r===63?copper:steel
        vessel(m,[[r,0,c],[r,6,bright],[r-4,8,c],[r-8,17,c],[r*.78,27,c],[0,27,c]],24)
        m.rod([0,-27,0],[0,-28,0],r*.62,r===63?'#89482b:brass':bright,22)
        if(r===63) m.rod([0,-28,0],[0,-30,0],r*.54,copper,22)
      },0,PI/2)
    },a)
  }
  // Sun-drying chillies, strung by their green calyxes.
  for(let i=0;i<7;i++){
    const x=314+9*i,y=63+(i*53)%89,z=209-i*4
    m.rod([x-4,29,215],[x,y,z],1.8,cream,5)
    m.group(x,y,z,i*.83,()=>{
      m.rod([0,0,0],[0,16,0],3,'#556523',6,4)
      m.rod([0,12,0],[0,20,0],5,'#667c22',8,11)
      const c=i%2?red:'#ec4817'
      m.rod([0,19,0],[2,39,0],11,c,9,10)
      m.rod([2,39,0],[9,57,0],10,c,9,6)
      m.rod([9,57,0],[21,68,0],6,c,9,.5)
    },.34*cos(i*7))
  }
}

function cloth(m:Model){
  // A woven check follows the roll over the counter and breaks into short tassels.
  const profile=[[0,218],[-2,154],[-3,92],[-2,62],[6,50],[43,49],[86,47]]
  const colours=['#ffe5b6:cloth','#ed8371:cloth','#cc372e:cloth']
  const point=(x:number,y:number,z:number):P=>[x,y+2*sin(x*.2)+x*.02,z+4*cos(x*.13)]
  for(let i=0;i<12;i++){
    const x=i*13
    for(let j=1;j<profile.length;j++){
      const [a,b]=profile[j-1], [u,v]=profile[j]
      const n=Math.max(1,Math.round(Math.hypot(u-a,v-b)/13))
      for(let k=0;k<n;k++){
        const p=(q:number,t:number)=>point(q,a+(u-a)*t/n,b+(v-b)*t/n)
        const c=colours[(i%2)+((k+j)%2)]
        m.quad(p(x,k),p(x+13,k),p(x+13,k+1),p(x,k+1),c)
      }
    }
    m.rod(point(x+5,84,47),point(x+3,95+i%3*2,46),1.6,cream,4)
  }
}

function prep(m:Model){
  m.group(147,378,0,0,()=>cloth(m))
  m.group(279,376,143,.14,()=>{
    m.box(0,-6,0,171,12,101,edge)
    m.box(96,-6,0,33,10,32,oak)
    m.rod([101,-11,0],[101,-12,0],6,teak)
    for(const [x,z,r] of [[-46,12,26],[-7,-20,27],[25,19,22],[55,-15,18]]){
      const c=r===18?'#fae3a6':'#b7495c'
      m.group(x,-12,z,0,()=>{
        vessel(m,[[6,0,c],[.87*r,r*.38,c],[r,r,c],[.8*r,r*1.5,c],[5,r*1.9,c],
          [3,r*2.1,edge],[0,r*2.3,edge]],12)
        m.rod([1,-2*r,0],[-4,-2*r-8,3],3,edge,5,1)
      })
    }
  })
  m.group(151,383,245,0,()=>{
    vessel(m,[[33,0,teal],[37,62,teal],[38,74,lime],[40,82,peacock],[0,80,teak]])
    for(let i=0;i<4;i++)m.group(i*10-14,0,4*i,0,()=>{
      m.rod([0,-45,0],[0,-119-i*3,0],4,oak)
      m.ball(0,-129-i*3,0,11,20,6,edge,10)
    },(i-1.6)*.245)
  })
  for(const [x,r,h] of [[-98,79,114],[49,66,91],[86,38,46]])m.group(x,383,x===86?93:207,0,()=>{
    vessel(m,[[.75*r,0,clay],[r,h*.26,clay],[r,h*.65,clay],[r*.7,h,grout],[.78*r,h,clay],
      [.78*r,h+9,cream],[.68*r,h+12,teak],[0,h+12,teak]])
    m.ball(0,-h-14,0,12,11,12,oak)
  })
}

function coriander(m:Model){
  m.rod([0,-8,0],[0,31,0],2.4,cream)
  for(let i=0;i<17;i++){
    const a=i*2.4,x=cos(a),z=sin(a),d=22+33*sin(i*3.1)**2,h=99+27*cos(i*6.9)
    const c=['#77aa3b','#478043','#305e31','#97ac3b'][i%4]
    m.rod([x*12,19,z*8],[x*4,39,z*4],1.9,'#8ca637',5)
    m.rod([x*4,39,z*4],[x*d,h,z*d],1.9,c,5)
    for(const f of [.76,1])m.group(x*d*f,h*f,z*d*f,a,()=>{
      for(const s of [-1,0,1])m.group(0,0,0,0,()=>{
        m.quad([0,0,0],[-9,12,3],[2,23,0],[8,12,-4],c)
        m.tri([0,0,0],[1,22,0],[11,8,6],c)
      },s*.79)
    })
  }
  m.rod([0,29,0],[0,39,0],9,cream,10)
}

function pantry(m:Model){
  m.box(1217,136,238,701,18,119,oak)
  m.box(1217,132,178,705,8,11,edge)
  for(const x of [981,1293]){
    m.box(x,193,288,21,102,15,teak)
    m.rod([x,143,189],[x,219,286],8,teak,6)
  }
  for(const [x,r,c] of [[902,26,'#efa31a'],[1092,38,'#b72315'],[1166,30,'#f2c34a'],[1238,35,'#817832'],[1390,49,cream]] as const){
    m.group(x,127,231,0,()=>{
      vessel(m,[[r-4,0,steel],[r,4,c+':glass'],[r,2*r,bright],[r-5,2*r+8,oak],[r,2*r+10,oak],
        [r,2*r+20,oak],[0,2*r+20,oak]],12)
      m.box(0,-r,-r,1.16*r,.69*r,3,cream)
      m.box(0,-r,-r-2,.35*r,.35*r,2,red,0,PI/4)
    })
  }
  // Nested steel dabbas, with a loose lid and a little brass knob.
  m.group(988,127,233,0,()=>{
    for(const [h,r] of [[0,52],[34,49],[67,43]]){
      m.group(0,-h,0,0,()=>{
        vessel(m,[[r-14,0,steel],[r-5,5,steel],[r-2,12,steel],[r,27,iron],[r,29,bright],
          [r+3,29,bright],[r+3,34,steel],[0,34,steel]],20)
      })
    }
    m.rod([0,-100,0],[0,-107,0],33,bright,18,26)
    m.ball(0,-111,0,11,9,11,brass,10)
  })
  m.group(764,387,264,0,()=>greens(m))
  m.group(1198,145,186,0,()=>coriander(m))
  m.group(452,387,264,0,()=>{
    vessel(m,[[54,0,brass],[61,9,brass],[58,12,ochre],[0,7,ochre]])
    for(const [x,z,r,h,c] of [[-25,-12,24,32,'#ed541c'],[18,-21,19,45,'#ffb618'],[12,21,21,34,'#8c562b']] as const){
      m.group(x,-8,z,0,()=>{
        vessel(m,[[r-6,0,copper],[r,h,brass],[r-3,h+2,c],[r-10,h+8,c],[0,h+12,c]],12)
      })
    }
  })
}

const ochre='#8e4d23'
function steam(m:Model){
  // Curled slivers of tracing paper over the saucepan.
  for(const s of [-1,1]){
    const end=s===1?12:16
    const p=(i:number,d:number):P=>[
      s*14+8*sin(i*.46+s)+.056*i*i+d*(1.4+3*sin(PI*i/end)), -i*8, -8+s*5*cos(i*.52)
    ]
    for(let i=0;i<end;i++)m.quad(p(i,-1),p(i,1),p(i+1,1),p(i+1,-1),i<end-3?cream:'#efc38f')
  }
}

function stove(m:Model){
  m.group(937,418,208,-.065,()=>{
    for(const x of [-75,75])for(const z of [-57,57]){
      m.rod([x,0,z],[x,-11,z],10,iron)
    }
    m.box(0,-27,0,187,34,157,peacock)
    m.box(0,-34,0,190,25,160,'#26978d:tin')
    m.box(0,-46,0,198,7,166,steel)
    m.box(-44,-31,-81,56,12,4,cream)
    m.box(-44,-31,-84,20,6,3,red)
    m.rod([33,-29,-79],[33,-29,-87],15,brass,14)
    m.rod([33,-29,-87],[33,-29,-95],12,iron,12)
    m.box(33,-29,-96,6,19,7,teak,0,.48)
    m.rod([0,-49,0],[0,-54,0],65,iron,24)
    m.rod([0,-54,0],[0,-59,0],42,brass,20)
    for(let i=0;i<15;i++){
      const a=i*tau/15, x=38*sin(a),z=38*cos(a)
      m.rod([x,-58,z],[x,-68,z],7,'#33c8ee:lamp',6,4)
      m.rod([x,-66,z],[x+3,-77+3*sin(7*i),z],5,'#ff991e:lamp',6,.6)
    }
    for(let i=0;i<4;i++)m.group(0,0,0,tau*i/4+.76,()=>{
      m.box(59,-63,0,10,27,11,iron)
      m.box(50,-77,0,35,8,11,iron)
    })
    m.group(0,-81,0,0,()=>{
      vessel(m,[[34,0,iron],[44,4,copper],[49,11,copper],[51,44,steel],[51,55,bright],
        [55,56,bright],[55,62,bright],[49,62,steel],[46,56,'#c07034'],[0,56,clay]],24)
      m.rod([46,-40,0],[97,-49,0],8,iron,8)
      m.rod([77,-46,0],[157,-66,0],12,teak,10,14)
      m.rod([79,-46,0],[86,-48,0],13,copper,10)
      m.rod([143,-61,-12],[143,-61,12],4,brass)
      m.group(-6,-58,0,0,()=>steam(m))
    })
  })
  m.group(1094,418,226,0,()=>{
    vessel(m,[[39,0,brass],[53,27,brass],[55,49,brass],[29,89,brass],[30,117,brass],
      [41,126,copper],[39,131,brass],[32,127,teak],[0,97,teak]])
  })
  m.group(845,418,91,-.18,()=>{
    vessel(m,[[33,0,teal],[42,7,cream],[40,11,cream],[0,5,cream]])
    vessel(m,[[17,5,clay],[25,47,clay],[27,48,cream],[26,54,clay],[22,54,'#7e371d'],[0,52,clay]])
  })
}

export function buildRasoi(m:Model){
  roofs(m)
  windowWall(m)
  m.box(600,589,167,2130,72,331,teak)
  for(let i=0;i<13;i++){
    m.box(-384+i*164,586,167,163,72,334,i%3?'#c18456':'#ca905f')
  }
  counter(m,375,384,-1)
  counter(m,806,419,1)
  rail(m)
  prep(m)
  pantry(m)
  stove(m)
}
