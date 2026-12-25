import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { Editor } from '../../src/editor'
import { dailies, levels } from '../../src/levels'
import { empty, sandbox } from '../../src/progress'
import { JOINTS } from '../../src/parts'

const src = (f: string) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
const peg = { ...sandbox, fixtures: [{ kind: 'brick' as const, id: 'peg', fixed: true, x: 210, y: 260, rot: 0 }] }

describe('turning both ways', () => {
  test('rotate back turns a part −15° and undoes a forward turn', () => {
    const e = new Editor(sandbox, empty(), () => {})
    e.begin('plank'); e.move({ x: 500, y: 300 }, 15); e.drop()
    e.modify('rotate-back')
    expect(e.part?.rot).toBe(23)
    e.modify('rotate-back')
    expect(e.part?.rot).toBe(22)
    e.modify('rotate'); e.modify('rotate')
    expect(e.part?.rot).toBe(0)
    expect(e.part?.flip).toBeFalsy()
  })
  test('rotate back swings around a nail and comes back to the same place', () => {
    const e = new Editor(peg, empty(), () => {})
    e.begin('plank'); e.move({ x: 337, y: 266 }, 15); e.drop()
    const start = { ...e.part! }
    e.modify('rotate-back')
    expect(e.part?.rot).toBe(23)
    expect(e.part?.x).not.toBeCloseTo(start.x, 3)
    e.modify('rotate')
    expect(e.part?.rot).toBe(0)
    expect(e.part?.x).toBeCloseTo(start.x, 6)
    expect(e.part?.y).toBeCloseTo(start.y, 6)
  })
  test('goats stay put both ways', () => {
    const e = new Editor(sandbox, empty(), () => {})
    e.begin('goat'); e.move({ x: 400, y: 300 }, 15); e.drop()
    expect(e.modify('rotate-back')).toBeUndefined()
    expect(e.part?.rot).toBe(0)
  })
  test('the handle has a counter-clockwise button before the clockwise one, on tap, drag and keys', () => {
    const views = src('views.ts'), input = src('input.ts'), main = src('main.ts')
    expect(views).toMatch(/tool\('rotate-back','Rotate back 15°','rotateBack','yellow'\)\}\$\{tool\('rotate','Rotate 15°'/)
    expect(src('icons.ts')).toMatch(/rotateBack:'M5 3V9H11 M5 9A8 8 0 1 1 5 16'/)
    expect(input).toMatch(/closest<HTMLElement>\('\[data-do=rotate\],\[data-do=rotate-back\]'\)/)
    expect(input).toMatch(/e\.modify\(d\.turning\.back\?'rotate-back':'rotate'\)/)
    expect(input).toMatch(/closest\('\[data-do=rotate-back\]'\)\)notify\(e\.modify\('rotate-back'\)/)
    expect(input).toMatch(/e\.modify\(ev\.shiftKey\?'rotate-back':'rotate'\)/)
    expect(main).toMatch(/action\('rotate'\)\.hidden=action\('rotate-back'\)\.hidden=p\.kind==='goat'/)
    // The Join button still lands right after the clockwise button, so it hides with it for goats.
    expect(src('hands.ts')).toMatch(/querySelector\('\[data-do=rotate\]'\)!\.insertAdjacentHTML\('afterend'/)
  })
})

describe('a way on after the result card', () => {
  test('a win offers the next level, then Levels at the end or on a daily', async () => {
    const { after } = await import('../../src/after')
    expect(after(levels[0], true, false, undefined, levels)).toEqual({ tweak: 'Tweak', forward: { action: 'next', label: 'Next level' } })
    expect(after(levels.at(-1)!, true, false, undefined, levels).forward).toEqual({ action: 'levels', label: 'Levels' })
    expect(after(dailies[0], true, true, undefined, levels).forward).toEqual({ action: 'levels', label: 'Levels' })
  })
  test('a loss offers Tweak and nothing forward; a shared replay offers to beat it', async () => {
    const { after } = await import('../../src/after')
    expect(after(levels[2], false, false, undefined, levels)).toEqual({ tweak: 'Tweak' })
    expect(after(levels[2], true, false, 'watch', levels)).toEqual({ tweak: 'Replay', forward: { action: 'beat', label: 'Try to beat it' } })
    expect(after(levels[2], true, false, 'stale', levels).forward).toBeUndefined()
  })
  test('the bottom bar shows Result and the onward button only once a run ends and the card is closed', () => {
    const views = src('views.ts'), main = src('main.ts'), css = src('design.css')
    expect(views).toMatch(/btn\('result','Result','card','after'\)/)
    expect(views).toMatch(/data-do="next" class="cut green go after onward"[^>]*><span>Next level<\/span>\$\{icon\('next'\)\}/)
    expect(css).toMatch(/\.bench \.after\{display:none\}/)
    expect(css).toMatch(/\.bench\.done \.after\{display:inline-flex\}/)
    expect(css).toMatch(/#root\.done:has\(\+dialog\[open\]\) :is\(\.after,footer \[data-do=reset\]\)\{display:none\}/)
    // The bar changes only as the card opens, so Next level can't flash under a tap on Reset first.
    expect(main).toMatch(/!panel\.open&&!recording\)\{afterBar\(ok\);results\(f\)\}/)
    expect(main).not.toMatch(/hidden=false\n\s*afterBar\(ok\)/)
    expect(main).toMatch(/panel\.addEventListener\('close',\(\)=>\{if\(root\.classList\.contains\('done'\)\)/)
    expect(main).toMatch(/case 'result':if\(run&&finished\)results\(run\.frame\(\)\);return/)
    expect(main).toMatch(/root\.classList\.remove\('done','won','lost'\)/)
  })
  test('the top-left arrow is labelled Levels on puzzles and turns icon-only below 900 px', () => {
    const views = src('views.ts'), css = src('design.css')
    expect(views).toMatch(/const away=levels\.includes\(l\)&&label!=='Replay'\?'Levels':'Home'/)
    expect(views).toMatch(/btn\('back',away,'back','square named'\)/)
    expect(css).toMatch(/@media\(max-width:900px\)\{\n\s*\.hud \.named\{width:44px;padding:0\}\n\s*\.hud \.named span\{display:none\}/)
  })
})

describe('red means losing', () => {
  test('no forward or positive action is painted red', () => {
    const main = src('main.ts'), views = src('views.ts')
    for (const file of [main, views])
      expect(file.match(/btn\('(next|levels|beat|watch|run|close|daily-share)'[^)]*'[^']*\bred\b[^']*'\)/g) ?? []).toEqual([])
    expect(main).toMatch(/btn\('next','Next','next','green'\)/)
    expect(main).toMatch(/btn\('levels','Levels','next',today\?'':'green'\)/)
    // Red stays for failure and Delete.
    expect(views).toMatch(/tool\('delete','Delete','trash','red'\)/)
    expect(src('guide.css')).toMatch(/\.stamp\.won\{color:#237a3b\}/)
  })
})

describe('solid things look solid', () => {
  test('the painted set recedes further than in round two, with flat tone only', async () => {
    const { BACKDROP, SURROUND } = await import('../../src/solidLook')
    expect(BACKDROP.light).toBeLessThan(.72)
    expect(BACKDROP.grey).toBeGreaterThan(.3)
    expect(BACKDROP.veil).toBeGreaterThan(.3)
    expect(SURROUND).toBeLessThan(.5)
    expect(src('models/model.ts')).toMatch(/BACKDROP\.light\*\(\(1-BACKDROP\.grey\)\*this\.data\[channel\]\+BACKDROP\.grey\*grey\)/)
    // The 3D set gets the same flat haze as the painted fallback, so painted ledges lose their contrast too.
    expect(src('models/model.ts')).toMatch(/this\.data\[channel\]=\(1-BACKDROP\.veil\)\*flat\+BACKDROP\.veil\*haze\[channel-i\]/)
    expect(src('stage.ts')).toMatch(/veil\.tint=BACKDROP\.haze/)
    expect(src('stage.ts')).toMatch(/veil\.alpha=BACKDROP\.veil/)
  })
  test('every platform and fixed piece gets the ink outline, light top and flat shadow', async () => {
    const { SOLID, solids } = await import('../../src/solidLook')
    expect(SOLID.outline).toBeGreaterThanOrEqual(3)
    expect(SOLID.shadow.x).toBeGreaterThan(0)
    expect(SOLID.shadow.y).toBeGreaterThan(0)
    for (const l of [...levels, ...dailies]) {
      const list = solids(l)
      expect(list.length, l.id).toBe(l.platforms.length + l.fixtures.filter(f => f.fixed).length)
    }
    const fx = src('fx/solid.ts')
    expect(fx).toMatch(/\.stroke\(\{width:SOLID\.outline,color:SOLID\.ink/)
    expect(fx).toMatch(/fill\(\{color:SOLID\.top/)
    expect(fx).toMatch(/fill\(\{color:SOLID\.ink,alpha:SOLID\.shadow\.alpha\}\)\.rect\(-w\/2,-h\/2,w,h\)\.cut\(\)/)
    expect(src('stage.ts')).toMatch(/solidLayer\(this\.solids,l\)/)
  })
  test('a tilted slab still casts its shadow down and to the right on screen', async () => {
    const { SOLID, shadowOffset } = await import('../../src/solidLook')
    for (let rot = 0; rot < 24; rot++) {
      const o = shadowOffset(rot), a = rot * Math.PI / 12
      expect(o.x * Math.cos(a) - o.y * Math.sin(a)).toBeCloseTo(SOLID.shadow.x, 9)
      expect(o.x * Math.sin(a) + o.y * Math.cos(a)).toBeCloseTo(SOLID.shadow.y, 9)
    }
  })
  test('wide screens see the world backdrop around a crisp board edge', () => {
    expect(src('views.ts')).toMatch(/wide\.className='surround'/)
    expect(src('design.css')).toMatch(/#stage\{z-index:1;box-shadow:0 0 0 3px var\(--ink\),8px 9px 0 3px #0412138c\}/)
  })
})

describe('the cargo start marker', () => {
  test('a marigold ring and pointer replace the sunburst rays', () => {
    const goal = src('fx/goal.ts')
    expect(goal).not.toMatch(/rays/)
    expect(goal).toMatch(/badges\.set\('ring'/)
    expect(goal).toMatch(/badges\.set\('pointer'/)
    expect(src('main.ts')).not.toMatch(/yellow rays/)
    expect(src('main.ts')).toMatch(/marigold ring/)
  })
})

describe('joins in the tray', () => {
  test('every puzzle lists the joint kinds it allows, with prices', async () => {
    // Round eleven: what a puzzle offers is joinKinds in src/joins.ts. Dailies and the sandbox keep
    // every kind the budget pays for; campaign puzzles offer theirs (tests/unit/round11-joins.test.ts).
    const { joinKinds } = await import('../../src/joins')
    for (const l of [...dailies, sandbox]) expect(joinKinds(l), l.id).toEqual(['nail', 'hinge', 'rope', 'band'])
    for (const l of levels) expect(joinKinds(l).slice(0, 2), l.id).toEqual(['nail', 'hinge'])
    expect(joinKinds({ ...sandbox, budget: 3 })).toEqual(['nail', 'rope'])
    expect(JOINTS).toEqual({ nail: 2, hinge: 4, rope: 3, band: 5 })
  })
  test('the tray ends with a Joins card that explains how to join', async () => {
    const views = src('views.ts'), main = src('main.ts'), workshop = src('workshop.ts')
    expect(views).toMatch(/class="part joins" data-do="joins"/)
    expect(views).toMatch(/aria-label="Joins: \$\{ties\.map/)
    expect(main).toMatch(/case 'joins':joinsGuide\(level\);return/)
    expect(workshop).toContain('Tap a free dot on a starting piece.')
    expect(workshop).toContain('For a part you placed, select it first, then tap a free dot or <b>Join</b> if shown.')
    // Round eleven: step two names the kinds the puzzle offers (src/joins.ts), not always rope and band.
    const { joinSteps } = await import('../../src/joins')
    expect(joinSteps(['nail', 'hinge', 'rope', 'band']).step).toBe('Keep <b>Auto</b> or pick <b>Rope</b> or <b>Band</b>.')
    expect(workshop).toMatch(/const kinds=offered\(l\), \{step,line\}=joinSteps\(kinds\)/)
    expect(workshop).toMatch(/kinds\.map\(k=>`<article>/)
  })
})
