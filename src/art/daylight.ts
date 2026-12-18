import { Paper, cream, ink, red, teal } from './paper'

// The sun is high on the market's right. Expose the thickness of the
// cut on the opposite edge. Keep the rotating discs radially lit.
export function daylight(p:Paper,w:number,h:number,disc:boolean) {
  const c=p.c
  c.save()
  if(disc){
    c.globalCompositeOperation='source-atop'
    p.box(0,0,w,h,p.light(w/2,h/2,w/2-8,'#fff5d325','#74363100','#200e2444'))
  }else{
    c.globalCompositeOperation='source-atop'
    p.box(0,0,w,h,p.grad(w*.22,h*.93,w*.76,h*.12,'#28163276','#62303b26','#ffbd4c00','#fff1ab37'))
    const edge=document.createElement('canvas')
    edge.width=c.canvas.width;edge.height=c.canvas.height
    const m=edge.getContext('2d')!
    m.drawImage(c.canvas,0,0)
    m.globalCompositeOperation='source-in'
    m.fillStyle='#371e27'
    m.fillRect(0,0,edge.width,edge.height)
    c.globalCompositeOperation='destination-over'
    p.shadow(()=>c.drawImage(edge,-2,2,w,h),3.4,'#29162ca6')
    m.fillStyle='#ffe19a'
    m.fillRect(0,0,edge.width,edge.height)
    c.drawImage(edge,.85,-1,w,h)
  }
  c.restore()
}

export function cupboard(p:Paper) {
  const deep='#132634',jade='#187372'
  for(const x of [8,76]){
    p.box(x,134,14,14,p.grad(x,134,x,148,deep,'#354753',deep),2,ink,2)
    p.box(x+9,140,4,6,'#78918b',1)
  }
  // Recessed left side, folded steel plinth, and turned lip at the top.
  p.path('M0 2 L11 7 V140 L0 135Z',p.grad(0,0,11,0,'#175059',deep,'#25706c'),deep,2)
  p.box(9,5,89,135,p.grad(9,100,98,70,deep,'#1e4d54','#508e7d'),2,deep,2)
  p.line('M13 137 H93 L97 134','#71a384',1.5)
  for(const x of [12,53]){
    p.box(x,9,41,124,p.grad(x,129,x+39,15,'#1d535c','#29887f','#69b49d'),2,deep,2)
    p.line(`M${x+2} 130 h36 V12`,'#9dd6b3',1.6)
    p.line(`M${x+2} 129 V14`,'#19344285',2)
    p.path(`M${x+3} 15 h34 v34 l-34 42Z`,'#caf6d316')
  }
  p.box(10,9,85,14,p.grad(0,9,0,23,'#162638c9','#17344000'))
  p.path('M0 2 L89 0 L99 5 V11 H9 L0 8 Z',jade,deep,2)
  p.path('M0 2 L89 0 L99 5 H10Z',p.grad(0,3,90,0,'#84afa1','#ffe19c'))
  p.line('M10 6 H97','#b7edbd',2)
  for(const y of [25,111]){
    p.box(7,y,5,12,deep,1)
    p.box(9,y,2,10,'#80a298',1)
  }
  // Bevelled glass with a reflected stripe of sky and awning.
  p.shadow(()=>p.box(16,20,26,98,p.grad(18,109,37,29,'#c9c89d','#3d6364','#f6dc8d'),6,deep,2),3)
  p.box(18,22,22,94,p.grad(18,88,41,81,'#526e7b','#a7c4bb','#edf2ce','#588999'),5,deep,1.4)
  p.path('M19 44 L39 25 V44 L19 64Z M19 96 L39 76 V84 L19 104Z','#fffeeb9b')
  p.line('M20 69 L38 51','#fff5d7',2)
  for(const x of [47,59]) {
    p.shadow(()=>p.box(x-2,60,5,19,p.grad(x-2,0,x+3,0,'#8a410e','#ffc441','#fff8ab'),2,ink,1.6),3,'#142532bd')
  }
  p.oval(56,86,3,4,deep)
  for(const y of [99,106,113]){
    p.box(69,y,16,3,'#81ae92',1)
    p.box(69,y-1,16,2.5,deep,1)
  }
  p.at(75,36,()=>{
    p.shadow(()=>p.box(-11,-12,22,25,cream,1),3,'#172839c4')
    p.box(-9,-10,18,18,'#a9dfce')
    p.path('M-9 8 L-3 -5 L2 2 L6 -3 L9 8Z',teal)
    p.oval(5,-6,3,3,red)
    p.box(-5,-14,10,5,'#df9e4fb8')
  },.18)
}

export function scooterTyre(p:Paper){
  const rubber='#1e1825'
  p.oval(36,36,35.5,35.5,p.light(36,36,36,rubber,rubber,rubber,rubber,'#4b414d','#6e6264',rubber),rubber,1.6)
  for(let i=0;i<16;i++) p.at(36,36,()=>{
    p.line('M-4 -34 L2 -30','#251c2a',3)
    p.line('M-4 -32 L1 -29','#8c7770',1)
  },i*Math.PI/8)
  p.oval(36,36,26,26,'','#1a1521',1.4)
  p.oval(36,36,22,22,p.light(36,36,22,'#292434','#38414c','#a5b9b4','#688288','#ffebbb'),rubber,2)
  for(let i=0;i<5;i++) p.at(36,36,()=>{
    p.oval(0,-14,4,3,'#292737','#dad8b3',1)
    p.oval(6,-8,1.6,1.6,'#ede3b7',rubber,1)
  },i*Math.PI*.4)
  p.oval(36,36,7,7,'#ef9d32',rubber)
}
