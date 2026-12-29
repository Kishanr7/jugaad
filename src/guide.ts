import { JOINTS, PARTS } from './parts'
import type {Fixture, Level, Kind, JointKind} from './types'
import { verb } from './verbs'
import { placeWords } from './art/places'

// A puzzle can end on any physics step. Keep repeating decimals out of the HUD.
export const seconds=(steps:number)=>Number((steps/60).toFixed(2))

export const use:Record<Kind,string>={
  bamboo:'A long, light beam. Nail one end to a support for a bridge, or hinge the middle for a seesaw.',
  plank:'A sturdy board. Span a gap with it or put wheels on its ends to build a cart.',
  brick:'A small, heavy block. Use it as a stop or drop it onto a seesaw to launch the other end.',
  crate:'A wide box. Prop up a ramp, block a rolling ball or use it as a counterweight.',
  wheel:'A large, light wheel. Snap its centre to a beam end for a hinge that lets it spin.',
  tyre:'A heavy rubber wheel that grips and barely bounces. Hinge the centre to a cart so it can roll over bumps.',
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
  // Round eleven: how to change a joint is one sentence (JOIN_RULE in src/joins.ts), said once where it's needed.
  nail:'Locks the pieces together so they move as one.',
  hinge:'Lets two parts rotate around this pin. Use it for wheels or seesaws.',
  rope:'Limits how far the ends can move apart. Hang a load to let it swing.',
  band:'Stretches between the ends and pulls them together. Use it to launch a load.'
}
// Round twelve: on a slot board the player only fills spots, so its notes name no control
// (flip, turn, snap, join) and no part the board doesn't have (a stove, a cart). Each says what the
// part does by itself, from its behaviour in the sim.
const slotUse:Partial<Record<Kind,string>>={
  wheel:'A light wheel. It rolls, and turns on its pin, so what it is pinned to can roll along.',
  plank:'A sturdy board. It bridges a gap, or tips like a seesaw on a pin.',
  brick:'A small, heavy block. Dropped from up high, it lands hard.',
  crate:'A wide box. It slides and stops. It does not roll.',
  balloon:'Floats up and lifts about 2 kg. A rope ties it to what it lifts.',
  goat:'A toy goat. It walks the way it faces and pushes whatever is in front of it.',
  ladoo:'A round sweet. It rolls downhill.',
  tiffin:'A lunch box. It goes where it is pushed, pulled or flung.',
  chai:'A cup of tea. It cannot roll by itself.'
}
export function slotTip(kind:Kind,l:Level){
  if(kind==='chai'&&l.goal?.kind==='carry')return use.chai
  return slotUse[kind]??`${PARTS[kind].name}: ${verb[kind]}.`
}
/** What a fixture is called on the board. A fixed brick on a slot board is a post, so it never
 *  reads as the tray's Brick. Display only: the sim still sees a brick. */
export function fixtureName(f:Fixture,l:Pick<Level,'slots'>){
  return f.fixed&&f.kind==='brick'&&l.slots?.length?'Post':PARTS[f.kind].name
}
export function pieceTip(kind:Kind,l:Level){
  if(l.slots?.length&&kind!=='fan')return slotTip(kind,l)
  // Goats placed by the puzzle itself aren't the player's to flip, so their tip says what they do.
  if(kind==='goat'&&!l.stock.goat&&l.fixtures.some(f=>f.kind==='goat'))return 'These goats drive right along the floor and shove whatever stands in their way.'
  if(kind==='stove'&&!l.stock.balloon)return 'No balloon to warm in this puzzle, but at 3.4 kg the stove still lands hard.'
  if(kind!=='fan')return use[kind]
  if(l.power)return use.fan
  if(l.powerAfter)return `Power comes on after ${l.powerAfter/60} s. ${use.fan}`
  return 'No fan power in this puzzle. The fan still has weight, but it cannot blow.'
}
export function jointName(kind:JointKind){
  return (kind==='band'?'Rubber band':kind[0].toUpperCase()+kind.slice(1))+' · ₹'+JOINTS[kind]
}
// The task tells the story. The card and the inspector explain what actually scores.
export function objective(l:Level){
  const g=l.goal
  if(!g)return 'Try any combination of parts. Press Chalo! to set them moving.'
  const item=l.fixtures.find(f=>f.id===g.target)!
  const name=item.kind==='marble'?'kancha':PARTS[item.kind].name.toLowerCase()
  const place=g.place&&placeWords[g.place]
  const spot='the green spot'+(place?` ${place.at} ${place.noun}`:'')
  if(g.kind==='bell'||g.kind==='switch')return `Touch ${spot} once with any part of the ${name}.`
  const carry=g.kind==='carry'
  const warning=carry?`Carry the ${name} without tipping it over (35° max tilt). `:''
  const middle=carry?'its middle':`the middle of the ${name}`
  // Round twelve: say plainly whether the cargo has to stay (the sim counts steps in a row inside
  // the spot and starts again when it leaves) or only arrive (one step inside wins at once).
  if((g.holdSteps??1)>1)return warning+`Keep ${middle} in ${spot} until the gold bar fills; if it leaves, the bar resets.`
  return warning+`Get ${middle} into ${spot}${g.kind==='timed'?' before time runs out':''}; just passing through counts.`
}
