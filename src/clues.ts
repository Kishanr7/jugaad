import type {Level} from './types'
import * as Gali from './hints/gali'
import * as Chhat from './hints/chhat'
import * as Rasoi from './hints/rasoi'

const hints={Gali,Chhat,Rasoi}
export function first(l:Level){
  return hints[l.world].tips[Number(l.id.slice(l.world.length))-1]
}

const daily=[
  "Hinge the middle of a belan to the top of the fixed brick. Two more belans carry lunch on the right. Two bricks pay for it on the left.",
  "Give the lower brick a balloon on each cheek. Put a fan on the high brick to catch them on the way up.",
  "Two planks reach far enough for a jump. Tilt a brick 15° clockwise at the tip to give the tyre a kick.",
  "A brick at the short end lifts the glass marble on the long end. Let the bamboo pivot.",
  "One wheel at the left end of the plank is plenty. Give the goat a run-up from the right and turn it to face left.",
  "Hang bamboo from the bottom of the fixed brick on a hinge. A belan links the motor on the left. Add bamboo and two bricks on the right.",
  "Build out from the brick and finish with a charpai. Leave a drop onto its bouncy face.",
  "A long plank keeps both wheels clear of the step. Nail the cup to its middle so the stop at the wall can't tip it.",
  "Six belans span the gap from brick to bucket. Turn just the middle nail into a hinge for the big swing.",
  "Hinge bamboo on the fixed brick. Reach the centre of the crate with a second pole. A belan on the left gives a single brick more leverage.",
  "Hinge a wheel to each end of the bamboo so it rolls over the kerb. Mount a cooker on top of the crate facing left.",
  "Give the fan three more things to push. Nail a kancha by its centre to each end dot of the mattress and to its top dot.",
  "Give the stove a low bamboo chassis and one front wheel. The goat can push from behind.",
  "Mend the gap with a plank. Nail the bucket onto bamboo with a back wheel. Set a fan well behind it."
]
export function clue(l:Level){
  return l.id.startsWith('daily')?daily[Number(l.id.slice(5))-1]:hints[l.world].next[Number(l.id.slice(l.world.length))-1]
}
