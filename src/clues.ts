import type {Level,WorldName} from './types'

// Each second clue describes the mechanism in the optional sketch.
const next:Record<WorldName,string[]>={
  Gali:[
    'Snap the left end of the plank to the right dot on the brick. Leave the far end resting on the ledge, then press Chalo!',
    'Place a crate on the floor just left of the green box. Leave the box open so the marble can roll inside.',
    'Set the table fan on the floor to the left of the wheel. Point the breeze right, straight at the hub.',
    'No new parts needed. Connect the right dot on the tyre to the left dot on the high brick. Change the rope to a band.',
    'Join the bottom of the cup to the top of a plank. Hinge both tyres to its ends. Put a fan on the floor to the left.',
    'Drag the balloon just above the tiffin. Its bottom dot should touch the top dot of the lid. One nail holds them together.',
    'Place one tyre centre on each side dot of the engine. Tap both gold nails once. The two teal hinges let the motor drive.',
    'Tie the lunch box to the bottom of the high brick. Stand the cupboard just beyond the right edge of the goal to stop the swing.',
    'Nail the cupboard to a plank. Hinge a tyre at each end. Put the toy goat on the floor just behind the left tyre.',
    'Nail bamboo across the gap. Hinge a wheel to each side of the crate. Place the fan behind it on the starting shelf.'
  ],
  Chhat:[
    'Match the bottom dot of one balloon to the top dot of the marble. Look for a gold nail, then let the pair rise straight up.',
    'Tap the top of the tiffin and the bottom of the high brick to make a rope. Leave space below for the tiffin to swing right.',
    'Turn a plank three steps anticlockwise. Attach its top middle dot to the right side of the brick. The right end should point up.',
    'Nail the bottom of an umbrella to the top of the ladoo. The fixed fan will blow both pieces to the right.',
    'Tie one balloon to the bucket with a short rope. Let the brick stop the balloon so the bucket hangs in the box below it.',
    'Nail one balloon to the top of the tiffin. Leave the path up to the fan clear. The breeze will do the rest.',
    'Hinge the top of the blade to the brick above it. Fix a fan on top of the crate so it blows right at the blade.',
    'Nail a brick under the balloon. As they sink, the fan on the right will steer them towards the green box.',
    'Hinge the centre of a bamboo beam to the brick. Suspend the cupboard above its left end so it drops and flings the marble up.',
    'Join one balloon directly above the tiffin. Let the ceiling stop the rise and the fan push lunch into the box.'
  ],
  Rasoi:[
    'Turn the belan two steps anticlockwise. Nail its high right end to the left side of the brick, under the falling ladoo.',
    'Tie one balloon to each side of the cooker. Keep the ropes the same length so it rises straight.',
    'Stand a crate on the high shelf just left of the box. It will stop the ladoo from rolling past.',
    'Nail a horizontal rolling pin beneath the cup. Set the fan on the right and flip it to blow left.',
    'Rotate the cooker so its lid faces left. Nail the lid to the right side of the bucket. The first puff comes after half a second.',
    'Nail a balloon above the ladoo, then another above that one. They need to reach the breeze before the fan starts.',
    'Attach a balloon above the crate. Set a stove on the floor directly below it to give the balloon extra lift.',
    'Stand two fans on the floor to the right of the tumbler. Flip both to blow left under the shelf.',
    'Turn a mattress upright just past the right edge of the bucket. Leave space for the ladoo to rebound into it.',
    'Nail a bamboo bridge to the brick. Put the cup on the engine and give each tyre a hinge. Keep the wheels level.'
  ]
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
  return l.id.startsWith('daily')?daily[Number(l.id.slice(5))-1]:next[l.world][Number(l.id.slice(l.world.length))-1]
}
