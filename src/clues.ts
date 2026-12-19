import type {Level} from './types'
import * as Gali from './hints/gali'
import * as Chhat from './hints/chhat'
import * as Rasoi from './hints/rasoi'

const hints={Gali,Chhat,Rasoi}
export function first(l:Level){
  return hints[l.world].tips[Number(l.id.slice(l.world.length))-1]
}

const daily=[
  'Watch where the sweet falls. A ramp only needs one fixed end.',
  'The tyre will bounce past the mark unless you slow it near the left edge.',
  'Make the first push count. You have very little time after the whistle.',
  'The crate is a useful anchor for a shelf under the falling cup.',
  'A steady upward breeze can balance a falling bucket.',
  'Give the balloon enough weight to sink without blocking the switch.',
  'Start with the high anchor. A swing can turn a drop into a trip to the left.',
  'An open canopy can ride a current coming from below.',
  'Turn an upward push sideways. Look for a way to keep the belan level.',
  'Move the box along the ground. The high brick gives you another way to pull it.',
  'Balance the lift on both sides of the crate so it rises straight.',
  'Centre your upward force beneath the cup to avoid spilling the tea.',
  'The tyre needs a push to the left, then a stop at the far edge of the bay.',
  'Plan the last upward turn first. Aim for the bell from below.',
  'Bridge the missing section from the fixed block. Even a springy surface can work.',
  'Keep the source of extra heat below the lift. The first whistle is your best chance.',
  'A hanging load can swing clear of the box. Slow its travel through the air.',
  'A flat runner under the cup helps when pushing it left.',
  'Give the blade a pivot first. Blow across it from the right.',
  'A short pedestal under the box can stop the fall at just the right height.',
  'A sideways nudge from the left can send the tumbler sliding along the counter.',
  'Balance a lever on the brick. A sudden drop on the right lifts the left.',
  'Give the rolling marble a tall stop just beyond the green box.',
  'Make room for the bucket inside the box, and a backstop on the far side.',
  'A wheel needs a hinge before the engine can turn it.',
  'Direct the push straight up. The centre of the cup should stay over the breeze.',
  'The high crate gives you a pivot. Let the rolling pin swing under it.',
  'Build a stable base for the cup before you add the push.',
  'Stay low. Push from the left instead of trying to go over the counter.',
  'Get lunch up into the air before the timed fan switches on.'
]
export function clue(l:Level){
  return l.id.startsWith('daily')?daily[Number(l.id.slice(5))-1]:hints[l.world].next[Number(l.id.slice(l.world.length))-1]
}
