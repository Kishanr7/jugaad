import type { Joint, Level, Part } from '../types'

// Early round-seven previews also wrote v2. Prefer the release unless a
// part or fixture in this machine was unavailable on the released board.
export function usesPreviewLayout(old:Level, parts:Pick<Part,'id'|'kind'>[], joints:Pick<Joint,'a'|'b'>[]){
  if(parts.some(p=>!old.stock[p.kind]))return true
  const ids=new Set([...old.fixtures,...parts].map(p=>p.id))
  return joints.some(j=>!ids.has(j.a)||!ids.has(j.b))
}

// Released boards from e74e39b, kept outside the picker for old replay links.
// Separate ids keep their scenery cache and archived scores apart from the new puzzles.
export const rasoiV2 = new Map<string, Level>([
  ['rasoi1', {
    id:'rasoi1-v2',
    world:"Rasoi",
    title:"Warm air",
    task:"Lift the mango crate to the high box in four seconds.",
    budget:90,
    stock:{"balloon":2,"stove":1,"bamboo":1},
    silly:"balloon",
    power:false,
    limit:240,
    platforms:[{"id":"shelf1","x":305,"y":184,"w":168,"h":22},{"id":"shelf2","x":883,"y":315,"w":290,"h":22}],
    fixtures:[{"id":"cargo","kind":"crate","x":518,"y":439,"rot":0}],
    goal:{"kind":"timed","target":"cargo","x":519,"y":220,"w":153,"h":112},
    solutions:{
      cheap:{"parts":[{"kind":"balloon","id":"p1","x":446,"y":439,"rot":0},{"kind":"balloon","id":"p2","x":590,"y":439,"rot":0}],"joints":[{"kind":"nail","a":"cargo","ai":1,"b":"p1","bi":2},{"kind":"nail","a":"cargo","ai":2,"b":"p2","bi":1}]},
      obvious:{"parts":[{"id":"p1","kind":"balloon","x":518,"y":359,"rot":0},{"id":"p2","kind":"stove","x":518,"y":529,"rot":0}],"joints":[{"kind":"nail","a":"cargo","ai":3,"b":"p1","bi":4}]}
    }
  }],
  ['rasoi5', {
    id:'rasoi5-v2',
    world:"Rasoi",
    title:"Dough rising",
    task:"Float the mattress into the breeze and hold the high box for 1 s.",
    budget:165,
    stock:{"balloon":3,"stove":1,"fan":1},
    silly:"balloon",
    power:true,
    limit:300,
    fixtures:[{"id":"cargo","kind":"mattress","x":556,"y":463,"rot":0},{"id":"post1","kind":"fan","x":305,"y":191,"rot":0,"fixed":true}],
    platforms:[{"id":"shelf1","x":920,"y":352,"w":294,"h":22}],
    goal:{"kind":"hold","target":"cargo","x":910,"y":158,"w":180,"h":152,"holdSteps":60},
    solutions:{
      cheap:{"parts":[{"id":"p1","kind":"balloon","x":556,"y":400,"rot":0},{"id":"p2","kind":"balloon","x":445,"y":463,"rot":0},{"id":"p3","kind":"balloon","x":667,"y":463,"rot":0}],"joints":[{"kind":"nail","a":"cargo","ai":3,"b":"p1","bi":4},{"kind":"nail","a":"cargo","ai":1,"b":"p2","bi":2},{"kind":"nail","a":"cargo","ai":2,"b":"p3","bi":1}]},
      obvious:{"parts":[{"id":"p1","kind":"balloon","x":445,"y":463,"rot":0},{"id":"p2","kind":"balloon","x":667,"y":463,"rot":0},{"id":"p4","kind":"stove","x":667,"y":524,"rot":0}],"joints":[{"kind":"nail","a":"cargo","ai":1,"b":"p1","bi":2},{"kind":"nail","a":"cargo","ai":2,"b":"p2","bi":1}]}
    }
  }]
])
