import type {Level} from './types'

// The shopkeeper, neighbour and kitchen goat have a line for every delivery about that puzzle's own
// scene, never an English pun: a short street Hinglish exclamation, then plain English, so a
// player who reads only English still gets the cheer.
const cheers={
  Shuru:[
    'Chal padi! The chai rolled all the way.',
    'Wah! One plank and the ladoo is home.',
    'Uchhal gaya! Right through the hoop.',
    'Shabaash bakri! Mangoes at the door.',
    'Upar pahuncha! Lunch at the window.',
    'Ekdum jugaad! It rolled, and both gaps held.'
  ],
  Gali:[
    'Arre wah! The ladoo rolled onto the thali.',
    'Shabaash! Not a drop spilled.',
    'Wah! Ladoos in a line, right to the shop.',
    'Almirah andar! Even the tempo men stared.',
    'Garam hai! Still hot. First sip is yours.',
    'Ghanti baji! The aunty upstairs is coming.',
    'Ekdum time pe! Chai caught at the window.',
    'Pakad liya! The mangoes made the tempo.'
  ],
  Chhat:[
    'Ghanti baj gayi! Even the pujari is happy.',
    'Tiffin pahuncha! Lunch, with extra pickle.',
    'Motor chalu! The tank is filling up.',
    'Howzaat! Right onto the stumps.',
    'Kya patang! Pinky got her chai.',
    'Bilkul time pe! Come, pull up a stool.',
    'Suna? Every roof on the lane heard the bell.',
    'Kya chhalang! Even the mangoes are amazed.'
  ],
  Rasoi:[
    'Billi dekhti reh gayi! The cat can only stare.',
    'Wah! The bell rang and the ladoo is safe.',
    'Batti jal gayi! What a flick.',
    'Dadaji khush! Not a drop of milk spilled.',
    'Chintu ne pakda! Now share it fairly.',
    'Seeti baji! Whistle down here, bell up there.',
    'Balti mein! One ladoo, nothing for the cat.',
    'Dukaan khuli! Counter to counter, chai served.'
  ]
}
const retry={
  Shuru:['Koi baat nahi. Swap a part and go again.','Phir se! Try the other spot or the other part.','Ek aur baar. Watch where it goes wrong.'],
  Gali:['Koi baat nahi. I kept the offcuts. Again?','Ek phatta aur? Try a plank or a wheel.','Chai pi lo. We’ll watch the shop.'],
  Chhat:['Hawa se baat karenge. One more go.','Ek aur try? The sun hasn’t set yet.','Phir se! The pigeons want another look.'],
  Rasoi:['Ek biscuit break! Then we go again.','Chai garam hai. Have a sip, then try again.','Achhe chammach nikalo! Time for the good spoons.']
}
export function reaction(level:Level,won:boolean,tries:number){
  if(!won)return retry[level.world][Math.max(0,tries-1)%3]
  if(level.id.startsWith('daily'))return 'Kal phir? Same time tomorrow. Samosas on us.'
  return cheers[level.world][Number(level.id.slice(level.world.length))-1]??'Chai humari taraf se! Tea is on us.'
}
