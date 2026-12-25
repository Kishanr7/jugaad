import type { WorldName } from '../types'

// Each campaign puzzle looks at its own part of the world. Only the painted
// scenery moves: the board, platforms, fixtures and the camera stay exactly
// where they were, so the solid outline layer still sits on its platforms.
//
// The scenery turns about the front edge of the ground, under the middle of
// the board (PIVOT). pan slides it sideways, tilt tips the far end up (+) or
// down (-) like a higher or lower eye, scale moves the street nearer (>1) or
// further (<1). sun points towards the light (y is down, z runs into the set),
// tint warms the painted scenery before the round-seven haze, dusk warms the
// sky, hide leaves out small props. Tune by eye; tests hold the SAFE ranges.
export type Prop='auto'|'mango'|'roadster'|'kiteEast'|'kiteWest'
export type Vec=readonly [number,number,number]
export interface Framing {
  look:string
  pan:number; tilt:number; scale:number
  sun:Vec; tint:Vec; dusk:number
  hide?:readonly Prop[]
}

export const PIVOT:Vec=[600,550,0]
// The lighting every world had before round eight.
export const SUN:Record<WorldName,Vec>={Shuru:[-.54,-.87,-.51],Gali:[-.54,-.87,-.51],Rasoi:[-.54,-.87,-.51],Chhat:[-.73,-.64,-.235]}
const SUN_DISC:Vec=[355,-215,1900]

export const SAFE={
  // Chhat keeps its walls near the 2D sunset silhouettes; Rasoi keeps its
  // painted counters near where round seven checked them.
  pan:{Shuru:160,Gali:160,Chhat:80,Rasoi:90} as Record<WorldName,number>,
  tilt:.03, scale:[.92,1.14] as const, dusk:[0,.8] as const, tint:[.86,1.08] as const,
  // Normalised sun. Gali's light stays on the left so the 2D street shadows
  // (which always fall to the right) agree with the painted ones.
  sun:{
    Shuru:{x:[-.8,-.25],y:[-.92,-.4],z:[-.7,-.3]},
    Gali:{x:[-.8,-.25],y:[-.92,-.4],z:[-.7,-.3]},
    Rasoi:{x:[-.8,.5],y:[-.92,-.4],z:[-.7,-.3]},
    Chhat:{x:[-.85,.5],y:[-.85,-.4],z:[-.5,-.15]}
  } as Record<WorldName,Record<'x'|'y'|'z',readonly [number,number]>>,
  props:{Shuru:['auto','mango','roadster'],Gali:['auto','mango','roadster'],Chhat:['kiteEast','kiteWest'],Rasoi:[]} as Record<WorldName,readonly Prop[]>
}

export const NEUTRAL=(world:WorldName):Framing=>({look:'the original view',pan:0,tilt:0,scale:1,sun:SUN[world],tint:[1,1,1],dusk:0})

const view=(look:string,pan:number,tilt:number,scale:number,sun:Vec,tint:Vec,dusk:number,hide:Prop[]=[]):Framing=>
  ({look,pan,tilt,scale,sun,tint,dusk,hide})
const morning:Vec=[1,.99,.95], noon:Vec=[1.03,1.02,.98], late:Vec=[1.03,1,.94]
const gold:Vec=[1.06,.97,.88], evening:Vec=[1.02,.92,.86]

// One row per campaign puzzle. Archived '-v2' boards share their puzzle's row.
export const FRAMINGS:Record<string,Framing>={
  gali1:view('chai stall on the left, early morning',88,.006,1.09,[-.72,-.5,-.48],morning,.1),
  gali2:view('mango cart and chai stall at noon, a step closer',29,-.02,.975,[-.3,-.88,-.38],noon,0,['auto']),
  gali3:view('inner lane from a higher eye, mid-morning',40,.024,1,[-.5,-.72,-.48],[1.02,1,.96],0,['roadster']),
  gali4:view('clock gate straight ahead, close, afternoon',0,.01,1.13,SUN.Gali,late,.2,['mango']),
  gali5:view('bicycle and right-hand lane, late afternoon, low eye',-75,-.018,1.04,[-.62,-.58,-.52],gold,.35),
  gali6:view('upper storeys and sky from a low eye, quiet street',-42,-.028,1,[-.4,-.82,-.42],[1.02,1.01,.97],0,['auto','mango']),
  gali7:view('kite shop on the right, bright late morning',-113,.012,1.135,[-.55,-.7,-.46],late,.05,['roadster']),
  gali8:view('the whole street, wide, evening lamps',20,-.008,.93,[-.78,-.45,-.44],evening,.75,['mango','roadster']),

  chhat1:view('round-seven framing, clear morning',0,0,1,[-.6,-.72,-.3],morning,0),
  chhat2:view('wide over the roofs, kites up',-60,.015,.94,SUN.Chhat,late,.15),
  chhat3:view('east house laundry, high sun',-80,0,1.06,[-.55,-.78,-.25],noon,0,['kiteWest']),
  chhat4:view('kite workshop on the left, low eye',75,-.02,1,[-.78,-.55,-.28],[1.04,.99,.92],.2,['kiteEast']),
  chhat5:view('close on the chhatri, higher eye, no kites',30,.022,1.12,[-.65,-.7,-.3],[1.04,1,.94],0,['kiteWest','kiteEast']),
  chhat6:view('sunset over the parapets',-25,-.012,.97,[-.82,-.45,-.33],evening,.8),
  chhat7:view('laundry lines at noon, higher eye',-70,.026,.98,[-.4,-.82,-.32],noon,0,['kiteEast']),
  chhat8:view('wide and low, late afternoon',55,-.028,.93,[-.75,-.6,-.2],gold,.45),

  rasoi1:view('round-seven framing, morning',0,0,1,[-.62,-.68,-.5],[1.02,1,.96],.1),
  rasoi2:view('round-seven framing, noon',65,0,1.09,[-.3,-.88,-.42],noon,0),
  rasoi3:view('towards the stove, afternoon',-70,.03,1.14,[-.5,-.75,-.45],[1.04,.99,.92],.2),
  rasoi4:view('window side, early morning, low eye',80,-.015,1,[-.75,-.48,-.47],morning,.05),
  rasoi5:view('close on the counters, higher eye',30,.02,1.1,[-.45,-.8,-.4],[1.03,1.01,.96],0),
  rasoi6:view('pantry, light from the right, wide',-45,-.02,.95,[.35,-.78,-.5],[1.02,1,.95],0),
  rasoi7:view('window side in the evening',55,.008,.97,[-.7,-.5,-.5],evening,.7),
  rasoi8:view('stove end at teatime, light from the right',-85,-.01,1.03,[.25,-.7,-.62],gold,.3)
}

export function framingFor(world:WorldName,id?:string):Framing{
  const row=id?FRAMINGS[id]??FRAMINGS[id.replace(/-v\d+$/,'')]:undefined
  return row&&id!.toLowerCase().startsWith(world.toLowerCase())?row:NEUTRAL(world)
}

export function unit([x,y,z]:Vec):Vec{
  const n=Math.hypot(x,y,z)
  return [x/n,y/n,z/n]
}
/** Where a scenery point lands after the framing (the same matrix the model builder uses). */
export function sceneryPoint(f:Framing,[x,y,z]:Vec):Vec{
  const c=Math.cos(f.tilt),s=Math.sin(f.tilt),k=f.scale
  const u=(x-PIVOT[0])*k,v=(y-PIVOT[1])*k,w=(z-PIVOT[2])*k
  return [PIVOT[0]+f.pan+u,PIVOT[1]+c*v-s*w,PIVOT[2]+s*v+c*w]
}
/** The resting camera (camera.ts with no orbit, zoom 1): z=0 maps to itself. */
export function project([x,y,z]:Vec):[number,number]{
  const ex=600,ey=300-95,ez=-800,t=-ez/(z-ez)
  return [ex+(x-ex)*t,ey+(y-ey)*t]
}
/** How far a scenery point moves on screen at rest. */
export function screenShift(f:Framing,p:Vec):[number,number]{
  const a=project(p),b=project(sceneryPoint(f,p))
  return [b[0]-a[0],b[1]-a[1]]
}
/** The painted sun disc follows the light: same disc as before for the default sun. */
export function sunDisc(world:WorldName,f:Framing):Vec{
  const [x,y]=unit(f.sun),[x0,y0]=unit(SUN[world])
  return [SUN_DISC[0]+519*(x-x0),SUN_DISC[1]+678*(y-y0),SUN_DISC[2]]
}
