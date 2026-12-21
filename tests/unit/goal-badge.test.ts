import { beforeAll, expect, test } from 'vitest'
import { badgePosition } from '../../src/fx/goalBadge'
import { levels, dailies } from '../../src/levels'
import { PARTS } from '../../src/parts'
import { createRun, initPhysics } from '../../src/sim'

beforeAll(initPhysics)

test.each(['chhat5','rasoi7'])('%s keeps the sign clear through both reference runs', id => {
  const level=levels.find(l=>l.id===id)!
  const g=level.goal!, badge=badgePosition(id,g)
  // The sign is 100 by 70. Include room for the moving sign and sprite borders.
  expect(Math.abs(badge.x-g.x)).toBeGreaterThan(g.w/2+50)
  for(const build of Object.values(level.solutions)){
    const piece=build.parts.find(p=>p.kind===(id==='chhat5'?'balloon':'bucket'))!
    const {w,h}=PARTS[piece.kind]
    const run=createRun(level,build)
    let clearance=Infinity
    try{
      let f=run.frame()
      while(true){
        const {x,y,angle}=f.poses[piece.id]
        const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
        const dx=Math.abs(x-badge.x)-53-c*(w/2+10)-s*(h/2+10)
        const dy=Math.abs(y-badge.y)-41-s*(w/2+10)-c*(h/2+10)
        clearance=Math.min(clearance,Math.max(dx,dy))
        if(id==='rasoi7'){
          // Both ends of the rope must stay to the right of the entire sign.
          clearance=Math.min(clearance,Math.min(f.poses.hook2.x,x-h/2)-badge.x-53)
        }
        if(f.status!=='running')break
        f=run.step()
      }
      expect(f.status).toBe('success')
      expect(clearance).toBeGreaterThan(0)
    }finally{run.free()}
  }
})

test('all other signs keep their original position above the box', () => {
  for(const l of [...levels,...dailies]){
    if(!l.goal||l.id==='chhat5'||l.id==='rasoi7')continue
    const {x,y,h}=l.goal
    expect(badgePosition(l.id,l.goal)).toEqual({x,y:Math.max(35,y-h/2-35)})
  }
})
