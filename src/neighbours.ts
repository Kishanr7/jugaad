import type {Level} from './types'

// The shopkeeper, neighbour and kitchen goat have a line for every delivery.
const cheers={
  Gali:[
    'One small plank. One giant leap for ladoos.',
    'Quick, put the lid on!',
    'I can finally open the shop.',
    'That tyre beat the mechanic here.',
    'Still hot. You get the first sip.',
    'Lunch just knocked on my window!',
    'How much for a ride home?',
    'Sign here. Mind the chutney.',
    'Lovely. Can we move it two inches left?',
    'Next time, I’m sending the whole shop.'
  ],
  Chhat:[
    'Even the pigeons clapped.',
    'Airmail with extra pickle!',
    'I put that bucket out for rain.',
    'A flying ladoo! Come back for tea.',
    'My bucket’s got a better view than me.',
    'Just in time. Pull up a stool.',
    'Now we can see the kites!',
    'I knew it remembered the way home.',
    'The whole lane heard that one.',
    'Your table on the terrace is ready.'
  ],
  Rasoi:[
    'Chutney in three, two, one…',
    'Whistle downstairs. Doorbell upstairs.',
    'Saved you the last one.',
    'Let’s see a biscuit do that.',
    'At last, some fresh air!',
    'Dry as a biscuit. Sweeter, though.',
    'Could you lift me up to the mangoes?',
    'That glass held its breath.',
    'Leave the bucket. I’ll wash up.',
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
