import type {Level} from './types'
import * as Shuru from './hints/shuru'
import * as Gali from './hints/gali'
import * as Chhat from './hints/chhat'
import * as Rasoi from './hints/rasoi'

const hints={Shuru,Gali,Chhat,Rasoi}
export function first(l:Level){
  return hints[l.world].tips[Number(l.id.slice(l.world.length))-1]
}

/** The free hint's first sentence, for a quiet nudge. Dailies have no free hint, only the full Guide. */
export const opening=(l:Level)=>l.id.startsWith('daily')?'':/^.*?[.!?]+(?=\s|$)/.exec(first(l))?.[0]??''

const daily=[
  "Hinge the middle of a belan to the top of the fixed brick. Two more belans carry lunch on the right. Two bricks pay for it on the left.",
  "Give the lower brick a balloon on each cheek. Put a fan on the high brick to catch them on the way up.",
  "Two planks reach far enough for a jump. Tilt a brick 15° clockwise at the tip to give the tyre a kick.",
  "A brick at the short end lifts the glass marble on the long end. Let the bamboo pivot.",
  "One wheel at the left end of the plank is plenty. Give the goat a run-up from the right and turn it to face left.",
  "Hang bamboo from the bottom of the fixed brick on a hinge. A belan links the motor on the left. Add bamboo and two bricks on the right.",
  "Build out from the brick and finish with a charpai. Leave a drop onto its bouncy face.",
  "A long plank keeps both wheels clear of the step. Nail the cup to its middle so the stop at the wall can't tip it.",
  "The brick is too far from the bucket for one long rope. Build an arm of belans out to the left, then hang the bucket from it on something stretchy.",
  "Hinge bamboo on the fixed brick. Reach the centre of the crate with a second pole. A belan on the left gives a single brick more leverage.",
  "Hinge a wheel to each end of the bamboo so it rolls over the kerb. Mount a cooker on top of the crate facing left.",
  "Give the fan three more things to push. Nail a kancha by its centre to each end dot of the mattress and to its top dot.",
  "Give the stove a low bamboo chassis and one front wheel. The goat can push from behind.",
  "Mend the gap with a plank. Nail the bucket onto bamboo with a back wheel. Set a fan well behind it.",
  "Hinge a long bat to the side of the fixed brick. It has to reach the kancha at the bottom of its swing.",
  "Hold a bucket out from the brick on the left, right where the ladoo lands. It takes more than one pole.",
  "A balloon alone shoots straight into the sunshade. Weigh the kancha down so the fan can push it clear first.",
  "Hinge a pole on the post. Tie the bucket to its far end with a rope and hang weight on the short end.",
  "Extend the counter with a slope from the brick and nail a flat brick to the tip as a kicker.",
  "Swing a long arm down from the high brick. Give it a heavy end that knocks the tyre at the bottom.",
  "Too much lift and the ladoo sticks under the wires. Slow it down so the fan carries it past their end.",
  "Heat only reaches so high above the stove. Make the load too heavy for the balloon alone.",
  "A pendulum hinged on the high brick can sweep the counter. Weight its end so the ladoo jumps the gap.",
  "Reach out from the brick with two poles and hang the bucket on a rope where the ladoo falls."
]
/** What a miss card adds on a first-steps board: the nudge, and only from the third miss the hint that may name the part. */
export const missHint=(l:Level,misses:number)=>misses>=3?clue(l):first(l)
export function clue(l:Level){
  return l.id.startsWith('daily')?daily[Number(l.id.slice(5))-1]:hints[l.world].next[Number(l.id.slice(l.world.length))-1]
}
