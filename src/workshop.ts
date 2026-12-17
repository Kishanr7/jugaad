import { background, partArt, platformArt, puppet } from './art'
import { btn } from './icons'
import { inventions } from './inventions'
import { anchor, PARTS } from './parts'
import { sandbox } from './progress'
import { copy, dialog, panel, root } from './views'
import type {Build,Level,Part} from './types'

// A tiny working drawing from the actual pieces. Reuse all baked art at thumbnail scale.
function drawing(l:Level,b:Build){
  const cv=document.createElement('canvas')
  const d=Math.min(devicePixelRatio,2)
  cv.width=360*d;cv.height=180*d
  const c=cv.getContext('2d')!
  c.scale(.3*d,.3*d)
  for(const layer of ['back','middle','near'] as const)c.drawImage(background(l.world,layer),0,0,1200,600)
  c.fillStyle='#fff3cc40';c.fillRect(0,0,1200,550)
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
export function hint(l:Level,shown=false){
  const tip=tips[l.world][Number(l.id.slice(l.world.length))-1]
  dialog('A little nudge',`<aside><q>${tip}</q></aside>
    ${shown?'':'<p>Want to peek at one way to build it?</p>'}
    <div class="actions">${shown?'':btn('sketch','Show sketch','help')}${btn('close','Got it','play','yellow')}</div>`,'nudge')
  panel.querySelector('aside')!.append(copy(puppet(l.world)))
  // The picture must use the mechanism the neighbour just described.
  const plan=['gali1','gali4','gali6','gali9','chhat1','chhat2','chhat3','chhat4','chhat6','chhat8','chhat10'].includes(l.id)
    ? l.solutions.cheap : l.solutions.obvious
  if(shown)panel.querySelector('.actions')!.before(drawing(l,plan))
}

export function updatePrice(l:Level,total:number){
  const meter=root.querySelector<HTMLElement>('#money')!
  const label=`₹${total}${l.goal?` / ₹${l.budget}`:''}`
  if(meter.title===label)return
  meter.title=label
  meter.classList.toggle('over',total>l.budget)
  meter.innerHTML='₹'+total+(l.goal?`<span> / ₹${l.budget}</span><i style="--cost:${Math.min(total/l.budget,1)*100}%"></i>`:'')
}
