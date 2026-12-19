import type {Level} from './types'
import * as Gali from './hints/gali'
import * as Chhat from './hints/chhat'
import * as Rasoi from './hints/rasoi'

const hints={Gali,Chhat,Rasoi}
export function first(l:Level){
  return hints[l.world].tips[Number(l.id.slice(l.world.length))-1]
}

const daily=[
  "Hinge a belan across the brick and hang the cupboard on the short end. The tin rides high on the long end.",
  "Give the brick a balloon on each cheek. A short puff above the parapet will set it drifting.",
  "Start a wooden road at the brick. The tyre needs a smooth run all the way to the far kerb.",
  "A brick at the short end lifts the glass marble on the long end. Let the bamboo pivot.",
  "Flip the motor before you drop it under the marble. Both wheel centres go on the motor itself.",
  "Two balloons on a motor need a little help. Put the flame right below one of them.",
  "Build out from the brick and finish with a charpai. Leave a drop onto its bouncy face.",
  "A long plank keeps both wheels clear of the step. Line the cup up with its middle.",
  "Six belans span the gap from brick to bucket. Turn just the middle nail into a hinge for the big swing.",
  "Sit the chest on bamboo. Balance a balloon on each end for a level ride.",
  "Wheel the bamboo cart with a sideways whistle. Mount a cooker on top of the crate facing left.",
  "Hang a balloon off each end and one above the middle. The roof fan takes care of the rest.",
  "Give the stove a low bamboo chassis. The goat should nudge the back wheel.",
  "Mend the gap with a plank. Let the engine share a single wheel with the back end of the bamboo."
]
export function clue(l:Level){
  return l.id.startsWith('daily')?daily[Number(l.id.slice(5))-1]:hints[l.world].next[Number(l.id.slice(l.world.length))-1]
}
