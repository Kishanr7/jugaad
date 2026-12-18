import { background, partArt, platformArt, puppet } from './art'
import { btn } from './icons'
import { inventions } from './inventions'
import { anchor, cost, PARTS } from './parts'
import { clue } from './clues'
import { joints, jointName, objective, pieceTip } from './guide'
import { sandbox } from './progress'
import { copy, dialog, panel, root } from './views'
import type {Build,Level,Part,Kind,JointKind} from './types'

// A tiny working drawing from the actual pieces. Reuse all baked art at thumbnail scale.
function drawing(l:Level,b:Build){
  const cv=document.createElement('canvas')
  const d=Math.min(devicePixelRatio,2)
  cv.width=360*d;cv.height=180*d
  const c=cv.getContext('2d')!
  c.scale(.3*d,.3*d)
  for(const layer of ['back','middle','near'] as const)c.drawImage(background(l.world,layer),0,0,1200,600)
  c.fillStyle='#fff3cc40';c.fillRect(0,0,1200,550)
  if(l.goal){
    const {x,y,w,h}=l.goal
    c.fillStyle='#99ffda99';c.fillRect(x-w/2,y-h/2,w,h)
    c.strokeStyle='#fffbdc';c.lineWidth=16;c.strokeRect(x-w/2,y-h/2,w,h)
    c.strokeStyle='#006655';c.lineWidth=9;c.setLineDash([22,13]);c.strokeRect(x-w/2,y-h/2,w,h);c.setLineDash([])
  }
  function place(obj:{x:number;y:number;rot?:number;flip?:boolean},art:HTMLCanvasElement,w:number,h:number){
    c.save();c.translate(obj.x,obj.y);c.rotate((obj.rot||0)*Math.PI/12)
    if(obj.flip)c.scale(-1,1)
    c.drawImage(art,-w/2-10,-h/2-10,w+20,h+20)
    c.restore()
  }
  for(const p of l.platforms)place(p,platformArt(p.w,p.h),p.w,p.h)
  const parts=new Map<string,Part>()
  for(const p of [...l.fixtures,...b.parts]){
    parts.set(p.id,p)
    place(p,partArt(p.kind,0,false,l.world),PARTS[p.kind].w,PARTS[p.kind].h)
  }
  for(const j of b.joints){
    const a=anchor(parts.get(j.a)!,j.ai),z=anchor(parts.get(j.b)!,j.bi)
    const colour={rope:'#eec07e',band:'#ff7b72',nail:'#ffbb23',hinge:'#58dbca'}[j.kind]
    c.strokeStyle='#472817';c.lineWidth=11;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(z.x,z.y);c.stroke()
    c.strokeStyle=colour;c.lineWidth=5;c.stroke()
    c.strokeStyle='#472817';c.beginPath();c.arc((a.x+z.x)/2,(a.y+z.y)/2,11,0,7);c.fillStyle=colour;c.fill();c.stroke()
  }
  return cv
}
export function workshop(){
  dialog('Wind-up wonders',`<p>Pick one to tinker with. Undo brings your own build back.</p>
    <div class="models">${inventions.map((m,i)=>`<button class="model" data-do="toy-${m.id}" aria-label="${m.name}">
      <strong>${m.name}</strong><span>${m.line}</span><b>Build ${i+1} ↗</b></button>`).join('')}</div>`,'album')
  panel.querySelectorAll('.model').forEach((card,i)=>card.prepend(drawing(sandbox,inventions[i].build)))
}
export function loadToy(id:string){return inventions.find(m=>m.id===id)?.build}
const tips:Record<string,string[]>={
  Gali:[
    'Lay a plank across the gap. When its left end touches the brick, look for the gold nail.',
    'A marble that lands in the box can still roll straight out. Give it a backstop.',
    'Give the wheel a push from behind. A little breeze or a hungry goat will do.',
    'Join the tyre to the brick with a band. Tap the rope knot once to make it stretchy.',
    'Nail a flat bed under the cup. Put wheels on hinges at both ends so the bed stays level. Now find a tailwind.',
    'A balloon can carry two kilos. A tiffin weighs less than that. Join them before lunch gets cold.',
    'An engine wants to turn. Put the centre of a wheel on each side, then tap each nail once for a hinge.',
    'Let the tiffin swing from a high anchor. Give it something to rest against when it reaches the window.',
    'Even a goat can shift a cupboard once it has wheels. Keep the load centred on the axle bed.',
    'A bridge doubles as a road. Save enough rupees for something to push the crate across it.'
  ],
  Chhat:[
    'The bell needs just a touch. Drop a balloon on the marble to nail them together.',
    'Start at the tiffin and tap a dot on the high brick. A long rope makes a fine pendulum.',
    'A slanted board can turn a fast marble down towards the bucket. Think of a bank shot.',
    'Even a ladoo can sail. Use a canopy to catch the moving air.',
    'Lift the bucket, then let it rest against the brick. A second balloon can be too much of a good thing.',
    'Catch the wind near the ceiling. Launch to the left of the balcony and let the breeze bring lunch across.',
    'A blade needs a free pivot. Tap its nail once for a hinge, then push one end.',
    'Too much lift? Add a little ballast to the balloon and let the breeze do the rest.',
    'Make a seesaw from bamboo. Drop a weight on the end opposite the marble.',
    'Aim for a gentle landing against the ceiling. Give lunch room to drift into the box.'
  ],
  Rasoi:[
    'A rolling pin makes a tiny ramp. Fix one end to the brick and tilt the other towards the switch.',
    'The whistle gives you a head start. Borrow a little lift to keep climbing.',
    'Stop the ladoo on the shelf before it rolls off the far edge.',
    'A low, wide base steadies the chai. Flip your fan to send the cup left.',
    'Aim the cooker whistle sideways or give the bucket a steady breeze from the right.',
    'You have a moment before the fan starts. Put the ladoo in the flight path first.',
    'Warm air gives a balloon extra lift. Keep it directly above a stove as it rises.',
    'Tuck a fan behind the tumbler. Its steel base slides easily under the shelf.',
    'Stand something springy on its end. Let the rebound do the aiming.',
    'Build a long, low chassis. Hinge the wheels at the ends and keep the cup in the middle.'
  ]
}
export function sketch(l:Level){
  return ['gali1','gali4','gali6','gali9','chhat1','chhat2','chhat3','chhat4','chhat6','chhat8','chhat10'].includes(l.id)
    ? l.solutions.cheap : l.solutions.obvious
}
export function hint(l:Level,step:'hint'|'more-hint'|'sketch'='hint',tracing=false){
  const daily=l.id.startsWith('daily'),shown=step==='sketch'&&!daily
  const specific=step!=='hint'||daily
  const tip=specific?clue(l):tips[l.world][Number(l.id.slice(l.world.length))-1]
  const plan=sketch(l)
  const cargo=l.fixtures.find(f=>f.id===l.goal!.target)!
  dialog(l.title,`<div class="brief"><div class="brief-goal">
    <strong>Goal · ${l.limit/60} s · ₹${l.budget} budget</strong>
    <p>${objective(l)}</p></div></div>
    <div class="advice"><div><strong>${shown?'One way to build it · ₹'+cost(plan):specific&&!daily?'How to set it up':'Where to start'}</strong>
    <p>${tip}</p></div></div>
    <div class="actions">${!specific?btn('more-hint','Next hint','bulb','yellow'):''}
    ${daily?'':shown?btn('trace',tracing?'Hide trace':'Trace on board','bulb','yellow'):btn('sketch','Show sketch')}
    ${btn('parts','Parts')}${btn('close','Got it','play','green')}</div>`,'casebook'+(shown?' drawn':''))
  panel.querySelector('.brief')!.prepend(copy(partArt(cargo.kind)))
  if(shown)panel.querySelector('.actions')!.before(drawing(l,plan))
  else panel.querySelector('.advice')!.append(copy(puppet(l.world)))
}

export function partsGuide(l:Level){
  const kinds=[...new Set([...l.fixtures.map(p=>p.kind),...Object.keys(l.stock) as Kind[]])]
  const cards=kinds.map(k=>{
    const p=PARTS[k],fixtures=l.fixtures.filter(f=>f.kind===k)
    const labels=[]
    if(fixtures.some(f=>f.id===l.goal?.target))labels.push('Cargo')
    if(fixtures.some(f=>f.fixed))labels.push('Fixed')
    if(l.stock[k])labels.push('₹'+p.price)
    const label=labels.join(' · ')||'On the board'
    return `<article><div><strong>${p.name}</strong> · ${label} · ${p.mass} kg<p>${pieceTip(k,l)}</p></div></article>`
  }).join('')
  const ties=(Object.keys(joints) as JointKind[]).map(k=>`<article><i class="${k}"></i><div><strong>${jointName(k)}</strong><p>${joints[k]}</p></div></article>`).join('')
  dialog('Parts & joints',`<p>Drag a part onto the board. Hover or hold to inspect it. Match two dots to join them.</p>
    <div class="manual">${cards}${ties}</div>
    <div class="actions">${l.goal?btn('hint','Goal','bulb','yellow'):''}${btn('close','Got it','play','green')}</div>`,'parts-book')
  const rows=panel.querySelectorAll('article')
  kinds.forEach((k,i)=>rows[i].prepend(copy(partArt(k))))
}

export function updatePrice(l:Level,total:number){
  const meter=root.querySelector<HTMLElement>('#money')!
  const label=`₹${total}${l.goal?` / ₹${l.budget}`:''}`
  if(meter.title===label)return
  meter.title=label
  meter.classList.toggle('over',total>l.budget)
  meter.textContent='₹'+total
  if(l.goal){
    const limit=document.createElement('span'),bar=document.createElement('i')
    limit.textContent=' / ₹'+l.budget
    bar.style.setProperty('--cost',Math.min(total/l.budget,1)*100+'%')
    meter.append(limit,bar)
  }
}
