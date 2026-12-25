import { beforeAll, expect, test } from 'vitest'
import { badgePosition, destinationLayout, gaugePosition, keepsSign, tickPosition } from '../../src/fx/goalBadge'
import { levels, dailies } from '../../src/levels'
import { PARTS, WIDTH } from '../../src/parts'
import { createRun, initPhysics } from '../../src/sim'

beforeAll(initPhysics)

const displaced=['gali7','chhat5','rasoi7']
test.each(displaced)('%s keeps the sign and hold gauge clear through both reference runs', id => {
  const level=levels.find(l=>l.id===id)!
  const g=level.goal!, badge=badgePosition(id,g), gauge=gaugePosition(g,badge)
  expect(Math.abs(badge.x-g.x)).toBeGreaterThan(g.w/2+50)
  expect(badge.y).toBeGreaterThanOrEqual(53) // half-height, tilt, pulse and win bounce
  expect(gauge.x).toBe(badge.x)
  expect(gauge.y-5).toBeGreaterThanOrEqual(badge.y+41)
  // Include the moving sign, the full gauge, and the parts' sprite borders.
  const top=badge.y-53, bottom=gauge.y+5, rx=53, ry=(bottom-top)/2
  for(const build of Object.values(level.solutions)){
    const pieces=[...level.fixtures,...build.parts]
    const run=createRun(level,build)
    let clearance=Infinity
    try{
      let f=run.frame()
      while(true){
        for(const piece of pieces){
          const {x,y,angle}=f.poses[piece.id], {w,h}=PARTS[piece.kind]
          const dx=x-badge.x, dy=y-(top+ry), a=w/2+10, b=h/2+10
          const c=Math.cos(angle), s=Math.sin(angle), C=Math.abs(c), S=Math.abs(s)
          // Check both rectangles' axes so a slanted bamboo can pass below the gauge.
          clearance=Math.min(clearance,Math.max(
            Math.abs(dx)-rx-C*a-S*b, Math.abs(dy)-ry-S*a-C*b,
            Math.abs(c*dx+s*dy)-a-C*rx-S*ry, Math.abs(c*dy-s*dx)-b-S*rx-C*ry
          ))
          if(id==='rasoi7'&&piece.kind==='bucket'){
            // Both ends of the rope must stay to the right of the entire sign.
            clearance=Math.min(clearance,Math.min(f.poses.hook2.x,x-h/2)-badge.x-rx)
          }
        }
        if(f.status!=='running')break
        f=run.step()
      }
      expect(f.status).toBe('success')
      expect(clearance).toBeGreaterThan(0)
    }finally{run.free()}
  }
})

test('all other signs and gauges keep their original positions', () => {
  for(const l of [...levels,...dailies]){
    if(!l.goal||displaced.includes(l.id))continue
    const {x,y,h}=l.goal, badge=badgePosition(l.id,l.goal)
    expect(badge).toEqual({x,y:Math.max(35,y-h/2-35)})
    if(l.goal.holdSteps)expect(gaugePosition(l.goal,badge)).toEqual({x,y:y-h/2})
  }
})

test('the win tick of a signless goal stays on the board and off the drawing', () => {
  for(const l of [...levels,...dailies]){
    if(!l.goal||keepsSign(l.goal))continue
    const {art,badge}=destinationLayout(l.id,l.goal,PARTS[l.fixtures.find(p=>p.id===l.goal!.target)!.kind].h)
    const {x,y}=tickPosition(badge,art)
    expect(y+28<=art!.t||x-40>=art!.r||x+40<=art!.l,l.id).toBe(true)
    expect(x>=40&&x<=WIDTH-40&&y>=28,l.id).toBe(true)
  }
})
