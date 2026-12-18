import { bake, cream, ink, type Paper } from './paper'

const bark = '#562e26'

// Each leaf is creased down its midrib. Turn the two cut faces towards the light.
function leaf(p:Paper,x:number,y:number,angle:number,size:number,tone:number) {
  const [lit,dark] = [
    ['#62956a','#1a4c43'],['#a8b342','#406934'],['#428674','#104742'],['#bed357','#658434']
  ][tone%4]
  p.at(x,y,()=>{
    p.path('M0 0 Q-10 -7 -3 -15 L-4 -16 Q-1 -17 2 -24 Q12 -9 0 0Z',dark,'#263932',1)
    p.path('M0 0 Q-9 -7 -2 -15 L-3 -16 L2 -23 Q-1 -11 0 0',lit)
    p.line('M0 -1 Q-1 -10 1 -18 M0 -8 L-4 -11 M0 -11 L4 -15','#ffed9777',.85)
  },angle,size)
}

function bloom(p:Paper,x:number,y:number,size:number,saffron:boolean) {
  const tones = saffron ? ['#a4361c','#f88612','#ffc52b','#ffec85'] : ['#912529','#d83b1a','#ff7218','#ffcc55']
  p.at(x,y,()=>{
    p.oval(0,1,8,8,tones[0],bark,1)
    for(let i=0;i<10;i++) p.at(0,0,()=>{
      p.path('M-3 0 L-3 -6 Q-4 -10 -1 -9 L0 -10 Q4 -10 3 -5 L1 0',tones[1],tones[0],.7)
      p.line('M-1 -8 L0 -6 L1 -8',i<4||i>7?tones[3]:tones[2],1.2)
    },i*.628,.89+.1*Math.sin(i*8))
    for(let i=0;i<6;i++) p.at(.5,-1,()=>{
      p.oval(0,-3,2.6,3.3,tones[2],tones[1],.9)
      p.line('M-1 -5 L0 -3 L1 -5',tones[3],1)
    },i*1.047)
    p.oval(1,-2,2.3,2.1,tones[3])
  },x*.3,size)
}

function flowers(p:Paper,x:number,y:number,flip=1) {
  p.at(x,y,()=>{
    for(let i=0;i<10;i++) {
      const a=(i-5)*.25
      const height=26+10*Math.sin(i*7.7)+4*Math.cos(i*2)
      p.at((i-5)*10,0,()=>{
        p.line(`M0 2 Q-6 -13 0 ${-height}`,'#254b33',3.4)
        for(let j=0;j<5;j++) leaf(p,-2,-j*height*.18,(j%2?1:-1)*(.8+.28*Math.sin(i+j)),1.14-j*.11,i+j)
        if(i%3!==1) bloom(p,0,-height,1.06+.26*Math.cos(i),i%3===0)
        else leaf(p,0,-height,.2,.84,i)
      },a)
    }
    for(let i=0;i<16;i++) leaf(p,(i-8)*9,3*Math.sin(i),.9*Math.sin(8*i),1+.4*Math.cos(i*2),i+1)
    for(const [u,v,s] of [[-52,-17,1.32],[-36,-4,1.14],[7,-17,1.28],[34,-4,1.5],[68,-13,.93]]) bloom(p,u,v,s,u!==7)
  },0,flip,1)
}

function mango(p:Paper,x:number,y:number,angle:number,colour:number) {
  const skin=['#f48113','#e64a16','#98ad27','#fc9815'][colour%4]
  p.at(x,y,()=>{
    p.path('M-9 2 Q-5 -9 4 -7 C14 -6 9 6 3 7 Q-4 9 -8 5 L-11 6Z',
      p.light(3,-4,13,'#ffec7b','#ffc129',skin,'#af4724'),bark,1.3)
    p.line('M-1 -4 Q2 -6 5 -4','#fff2ad',1.5)
    p.line('M6 -5 L8 -8','#4d4722',1.7)
    p.oval(-5,2,.7,.7,'#a44528')
    p.oval(-3,4,.5,.5,'#a44528')
  },angle,.91+.12*Math.cos(x*.3))
}

function fruitBasket(p:Paper,x:number,y:number,scale=1,green=false) {
  p.at(x,y,()=>{
    // Slatted crate with a folded bit of checked cloth hanging over its side.
    p.path('M-63 27 L-46 17 H61 L51 27Z','#e5ab59',bark)
    p.path('M51 27 L61 17 V55 H51Z','#7c4428',bark)
    for(let row=0;row<2;row++) p.at(-63,27+row*14,()=>{
      p.box(0,0,114,13,'#ba6e38',1,bark,1.8)
      p.line('M1 2 H113 M10 8 Q26 8 32 6 L63 6 M76 10 H93','#f7bf6a',1)
      for(const i of [5,108]) p.oval(i,7,1.8,1.8,'#dbbd83',ink,1)
    })
    p.path('M-56 26 L-41 20 L-21 23 L-28 32 L-36 52 L-59 44Z','#fcdfa0',bark,1.4)
    p.line('M-54 27 L-56 44 M-46 27 L-47 46 M-37 27 L-40 49 M-56 33 L-30 39 M-57 39 L-34 46','#be3932bb',3.8)
    p.oval(-1,26,49,6,'#59251f95')
    p.oval(0,0,51,11,'#7c4223',bark,2)
    for(let i=0;i<5;i++) leaf(p,(i-2)*17,0,(i-2)*.59,.92,i)
    for(let j=0;j<3;j++) for(let i=0;i<j+3;i++) {
      const u=(i-1-j*.5)*17
      mango(p,u,-16+j*10+Math.sin(i*7+j*3)*2,Math.sin(8*i+j)*.8,green?i%2+1:i*3+j)
    }
    leaf(p,14,-9,.8,.67,1)
    leaf(p,14,-9,1.6,.73,0)
    p.path('M-50 1 Q0 17 50 1 L39 23 Q6 35 -37 24Z',
      p.grad(-44,0,40,0,'#99502c','#db8d42','#f5c26d','#b06431'),bark,2)
    // Curved cane uprights pass over alternate strands of the weave.
    for(let i=-7;i<=7;i++) p.at(i*6,9-i*i*.128,()=>{
      p.line('M0 0 L0 18','#894222',2)
      p.line('M1 0 V17','#efb765',1)
    },i*.065)
    for(let j=0;j<4;j++) p.at(0,j*4.4,()=>{
      const w=46-j*2.5
      p.line(`M${-w} 5 Q0 18 ${w} 5`,'#80411f',1.5)
      for(let i=-6;i<=6;i+=2) {
        const u=(i+j%2-.5)*w/7
        p.at(u,10-6*(u/w)**2,()=>p.line('M-3 0 H3','#ffcf74',1.8),-u*.007)
      }
    })
    p.line('M-51 0 Q0 17 51 0',bark,7)
    p.line('M-51 -1 Q0 16 51 -1','#ffcd76',4.2)
    for(let i=-48;i<=48;i+=6) p.at(i,7.5-i*i*.0033,()=>p.line('M-1 -2 L1 2','#a4592e',1.8))
    leaf(p,-39,3,-2.05,.91,0)
  },green ? .047 : -.035,green ? -scale : scale,scale)
}

function tea(p:Paper,x:number,y:number) {
  p.at(x,y,()=>{
    const steel=p.grad(-27,0,25,0,'#41414b','#90a1a0','#576265','#f7edc7','#fff9e6','#92a6a1','#445460')
    p.path('M-66 3 L-49 -7 H72 L55 5Z','#efb453',bark,1.8)
    p.box(-66,4,122,20,'#087973',1,ink,2)
    p.path('M56 4 L72 -7 L72 14 L56 25Z','#16464a',ink,1.6)
    p.line('M-64 7 H54 M-64 19 H54','#f7bf56',2)
    for(let i=-60;i<55;i+=12) p.at(i,13,()=>p.path('M-4 0 L0 -3 L4 0 L0 3Z',cream))
    p.oval(-6,1,33,4,'#54203895')
    p.at(-13,0,()=>{
      p.line('M-18 -9 C-51 -1 -46 -37 -24 -29 L-15 -24',ink,9)
      p.line('M-18 -9 C-51 -1 -46 -37 -24 -29 L-15 -24','#99472a',4.5)
      p.line('M-38 -22 Q-36 -30 -28 -29','#e9a061',1.5)
      p.path('M15 -8 Q31 -6 42 -26 L47 -30 L36 -32 Q30 -20 16 -21Z',steel,ink,1.8)
      p.line('M23 -15 Q34 -17 39 -29',cream,2)
      p.line('M36 -32 L46 -30',ink,3)
      p.path('M-23 -4 Q-32 -14 -17 -28 H17 Q31 -18 24 -4 Q6 3 -23 -4Z',steel,ink,2)
      p.path('M-25 -15 Q-16 -8 26 -13 L25 -8 Q-10 -3 -25 -9Z','#54202f51')
      p.line('M-22 -6 Q0 0 23 -6 M8 -22 L13 -20',cream,1.5)
      p.oval(0,-28,19,4,steel,ink,1.6)
      p.path('M-18 -29 Q0 -43 18 -29 Q0 -25 -18 -29Z',steel,ink,1.4)
      p.oval(0,-37,5,3.5,'#923321',ink,1.6)
      p.line('M0 -38 H2','#ffca72',1)
    })
    for(let i=0;i<3;i++) p.at(24+15*i,2-i*1.5,()=>{
      p.path('M-8 -16 L-5 0 Q0 2 5 0 L8 -16Z',p.grad(-7,0,6,0,'#7a3324','#c66334','#f8924e'),bark,1.4)
      p.line('M-6 -10 Q0 -8 6 -10 M-5 -7 Q0 -5 5 -7','#ffe185',1.2)
      p.oval(0,-16,8,2.6,'#8e4021','#ffbf72',1.8)
      p.oval(3,-16,2,.7,cream)
    },.07-i*.08)
  },.027)
}

export function market(): HTMLCanvasElement {
  return bake('market',1560,130,p=>{
    flowers(p,69,120)
    fruitBasket(p,198,96)
    flowers(p,124,134,-1)
    tea(p,385,113)
    leaf(p,307,121,-1.33,.98,1)
    bloom(p,310,117,.85,true)
    // Low strings of loose flowers leave the centre of the track clear.
    for(const [x,n] of [[676,8],[973,5]]) {
      p.at(x,124,()=>{
        leaf(p,-12,0,-1.2,1.19,0)
        leaf(p,12,0,1.2,1.45,1)
        for(let i=0;i<n;i++) bloom(p,(i-n/2)*12,Math.sin(i*.88+x)*9,.8+i%3*.12,i%3!==0)
      })
    }
    fruitBasket(p,1194,101,.93,true)
    p.path('M1235 124 L1261 119 L1298 121 L1290 134 H1235Z','#bf7641',bark,1.8)
    p.line('M1236 128 L1294 125','#f5bc68',2)
    mango(p,1252,117,.33,0)
    mango(p,1270,116,-.48,3)
    leaf(p,1276,110,1.2,.88,1)
    flowers(p,1413,126,-1)
    flowers(p,1518,121)
  })
}
