import { JOINTS, PARTS } from './parts'
import type {Level, Kind, JointKind} from './types'
import { placeWords } from './art/places'

// A puzzle can end on any physics step. Keep repeating decimals out of the HUD.
export const seconds=(steps:number)=>Number((steps/60).toFixed(2))

export const use:Record<Kind,string>={
  bamboo:'A long, light beam. Nail one end to a support for a bridge, or hinge the middle for a seesaw.',
  plank:'A sturdy board. Span a gap with it or put wheels on its ends to build a cart.',
  brick:'A small, heavy block. Use it as a stop or drop it onto a seesaw to launch the other end.',
  crate:'A wide box. Prop up a ramp, block a rolling ball or use it as a counterweight.',
  wheel:'A large, light wheel. Snap its centre to a beam end for a hinge that lets it spin.',
  tyre:'A rubber wheel with extra bounce. Hinge the centre to a cart so it can roll over bumps.',
  roller:'A rolling pin. Slide it underneath a load, or nail one end to make a short ramp.',
  marble:'A glass marble. It rolls downhill and can ring a bell or press a switch on contact.',
  fan:'Blows straight ahead in a widening cone. Move it closer for a stronger push. Flip it to reverse the air.',
  cooker:'Kicks upward after half a second, then every 3 seconds. Rotate it to point the thrust sideways.',
  balloon:'Lifts about 2 kg. Attach it above a load. A stove directly below raises the lift to 3.5 kg.',
  umbrella:'Slows a fall and catches a breeze. Attach it to cargo and aim a fan at the canopy.',
  bucket:'An open container. Catch a falling piece inside, or tip it to drop the contents.',
  mattress:'A very bouncy pad. Put it under a falling part and tilt it to aim the rebound.',
  goat:'A toy goat that drives along the floor. Put it behind a load to push. Flip it to drive left.',
  ladoo:'A round sweet. Give it a downhill ramp to roll on or a backstop to keep it in place.',
  tiffin:'A lunch box. Hang it from a rope to swing it, or attach a balloon to lift it.',
  chai:'A cup of tea. On upright deliveries, tipping past 35° spills it. Use a wide base.',
  almirah:'A 15 kg cupboard. Put it on wheels to move it, or use its weight to tip a lever.',
  charpai:'A woven cot that bounces. Tilt the bed to send a falling object in a new direction.',
  tumbler:'A smooth steel cup. It slides easily. Push it with a fan or let it slide down a slope.',
  engine:'Snap a wheel centre to an engine end. The hinge lets the motor turn it. Flip to reverse.',
  blade:'A windmill blade. Add a hinge so it can pivot, then aim a fan at it to make it spin.',
  stove:'Warms balloons directly above it, increasing their lift. Keep the balloon over the stove as it rises.'
}
export const joints:Record<JointKind,string>={
  nail:'Locks the pieces together. Tap once to turn it into a hinge.',
  hinge:'Lets two parts rotate around this pin. Use it for wheels or seesaws.',
  rope:'Limits how far the ends can move apart. Hang a load to let it swing.',
  band:'Stretches between the ends and pulls them together. Use it to launch a load.'
}
export function pieceTip(kind:Kind,l:Level){
  // Goats placed by the puzzle itself aren't the player's to flip, so their tip says what they do.
  if(kind==='goat'&&!l.stock.goat&&l.fixtures.some(f=>f.kind==='goat'))return 'These goats drive right along the floor and shove whatever stands in their way.'
  if(kind!=='fan')return use[kind]
  if(l.power)return use.fan
  if(l.powerAfter)return `Power comes on after ${l.powerAfter/60} s. ${use.fan}`
  return 'No fan power in this puzzle. The fan still has weight, but it cannot blow.'
}
// Levels don't restrict joint kinds, so offer every kind the budget can pay for.
export function joinKinds(l:Level){
  return (Object.keys(joints) as JointKind[]).filter(k=>JOINTS[k]<=l.budget)
}
export function jointName(kind:JointKind){
  return (kind==='band'?'Rubber band':kind[0].toUpperCase()+kind.slice(1))+' · ₹'+JOINTS[kind]
}
// Plain words for the goal card, How to play and the cargo's tooltip: where the cargo is
// going, then the exact rule in one short sentence. The gold bar is the hold gauge under
// the clock sign; the green spot is the dashed highlight inside the destination.
export function objective(l:Level){
  const g=l.goal
  if(!g)return 'Try any combination of parts. Press Chalo! to set them moving.'
  const item=l.fixtures.find(f=>f.id===g.target)!
  const name=item.kind==='marble'?'kancha':PARTS[item.kind].name.toLowerCase()
  const where=placeWords[g.place??'stall']
  // The place words say "up to" for high places; drop the "up" when the cargo starts above the goal.
  const to=g.place?(item.y<g.y?where.to.replace(/^up /,''):where.to):'to the green spot', noun=g.place?where.noun:'the green spot'
  const stay=(g.holdSteps??1)>=120?'a good while':'a moment'
  const once='Reaching the green spot once is enough.'
  switch(g.kind){
    case 'hold':return `Get the ${name} ${to}. It has to stay in the green spot ${stay}, until the gold bar fills.`
    case 'carry':return `Bring the ${name} ${to} without tipping it over. ${(g.holdSteps??1)>1?`Keep it in the green spot ${stay}, until the gold bar fills.`:once}`
    case 'bell':return `Ring ${noun} with the ${name}. One touch of the green spot is enough.`
    case 'switch':return `${g.place==='bell'?'Ring':'Flick'} ${noun} with the ${name}. One touch of the green spot is enough.`
    case 'timed':return `Get the ${name} ${to} before time runs out. ${once}`
    default:return `Get the ${name} ${to}. ${once}`
  }
}
