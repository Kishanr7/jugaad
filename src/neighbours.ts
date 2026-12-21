import type {Level} from './types'

// The shopkeeper, neighbour and kitchen goat have a line for every delivery.
const cheers={
  Gali:[
    'One small plank. One giant leap for ladoos.',
    'All that traffic and not a drop spilled!',
    'Sweets in single file, please!',
    'Lovely. Can we move it two inches left?',
    'Still hot. You get the first sip.',
    'The whole lane heard that one.',
    'Stuck to the wall like a film poster!',
    'Next time, I’m sending the whole shop.'
  ],
  Chhat:[
    'Even the pigeons clapped.',
    'Airmail with extra pickle!',
    'A light touch. With a brick.',
    'That tyre beat the mechanic here.',
    'Best kite on the roof, and nobody cut the string!',
    'Just in time. Pull up a stool.',
    'The whole roof heard that one.',
    'Airmail by the dozen!'
  ],
  Rasoi:[
    'Up there, even the cat can only stare.',
    'Let’s see a biscuit do that.',
    'That ladoo deserves the spotlight.',
    'How much for a ride home?',
    'Pulled from both ends and still smiling.',
    'Whistle downstairs. Doorbell upstairs.',
    'One bucket, one ladoo, zero for the cat.',
    'Two counters, one cup. We’re open!'
  ]
}
const retry={
  Gali:['I kept the offcuts for you.','A bit more string? I know a guy.','Tea break? I’ll watch the shop.'],
  Chhat:['I’ll ask the wind for a favour.','One more go before the sun sets?','The pigeons want another look.'],
  Rasoi:['One biscuit break, then we go again.','I’ll keep the chai warm.','I know where we keep the good spoons.']
}
export function reaction(level:Level,won:boolean,tries:number){
  if(!won)return retry[level.world][Math.max(0,tries-1)%3]
  if(level.id.startsWith('daily'))return 'Same time tomorrow? I’ll bring snacks.'
  return cheers[level.world][Number(level.id.slice(level.world.length))-1]??'Tea is on me!'
}
