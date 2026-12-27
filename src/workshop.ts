import { drawing } from './drawing'
import { partArt, puppet } from './art'
import { btn } from './icons'
import { inventions } from './inventions'
import { cost, PARTS } from './parts'
import { clue, first } from './clues'
import { fixtureName, joints, jointName, objective, pieceTip, seconds } from './guide'
import { joinKinds, joinSteps } from './joins'
import { jointVerb, verbFor } from './verbs'
import { bands, sandbox, starsAt } from './progress'
import { copy, dialog, panel, root } from './views'
import type {Level,Kind,JointKind} from './types'

export function workshop(){
  dialog('Wind-up wonders',`<p>Pick one to tinker with. Undo brings your own build back.</p>
    <div class="models">${inventions.map((m,i)=>`<button class="model" data-do="toy-${m.id}" aria-label="${m.name}">
      <strong>${m.name}</strong><span>${m.line}</span><b>Build ${i+1} ↗</b></button>`).join('')}</div>`,'album')
  panel.querySelectorAll('.model').forEach((card,i)=>card.prepend(drawing(sandbox,inventions[i].build)))
}
export function loadToy(id:string){return inventions.find(m=>m.id===id)?.build}
export function sketch(l:Level){
  return ['gali4','gali5'].includes(l.id)
    ? l.solutions.obvious : l.solutions.cheap
}
export function hint(l:Level,step:'hint'|'more-hint'|'sketch'='hint',tracing=false,board?:HTMLCanvasElement){
  const daily=l.id.startsWith('daily'),shown=step==='sketch'&&!daily
  const specific=step!=='hint'||daily
  const tip=specific?clue(l):first(l)
  const plan=sketch(l)
  const cargo=l.fixtures.find(f=>f.id===l.goal!.target)!
  dialog(l.title,`<div class="brief"><div class="brief-goal">
    <strong>Goal · ${seconds(l.limit)} s · ₹${l.budget} budget</strong>
    <p>${objective(l)}</p></div></div>
    <div class="advice"><div><strong>${shown?'One way to build it · ₹'+cost(plan):specific&&!daily?'How to set it up':'Where to start'}</strong>
    <p>${tip}</p></div></div>
    ${daily?'':`<p class="cap">${l.tutorial?'Hints are free here: they never cap your stars.':specific?'With this hint, this puzzle can earn up to ★★ on this visit.':'The next hint and the sketch cap this puzzle at ★★ on this visit.'}</p>`}
    <div class="actions">${!specific?btn('more-hint','Next hint','bulb','yellow'):''}
    ${daily?'':shown?btn('trace',tracing?'Hide trace':'Trace on board','bulb','yellow'):btn('sketch','Show sketch')}
    ${btn('parts','Parts')}${btn('close','Got it','play','green')}</div>`,'casebook'+(shown?' drawn':''))
  panel.querySelector('.brief')!.prepend(copy(partArt(cargo.kind)))
  if(shown)panel.querySelector('.actions')!.before(drawing(l,plan,board))
  else panel.querySelector('.advice')!.append(copy(puppet(l.world)))
}

// The kinds the tray's Joins card shows: the ones this puzzle offers, kept in step with the build.
function offered(l:Level){
  const card=root.querySelector<HTMLElement>('#tray .joins')
  return (card?.dataset.kinds?.split(' ') as JointKind[]|undefined)??joinKinds(l)
}
export function partsGuide(l:Level){
  // Round twelve: a slot board's fixed post gets its own card, so it never reads as the tray's Brick.
  const posts=l.fixtures.filter(f=>fixtureName(f,l)==='Post')
  const kinds=[...new Set([...l.fixtures.filter(f=>!posts.includes(f)).map(p=>p.kind),...Object.keys(l.stock) as Kind[]])]
  const post=posts.length?`<article><div><strong>Post</strong> · Fixed · ${PARTS[posts[0].kind].mass} kg<p>A fixed post. It never moves, and a spot can pin a part to it.</p></div></article>`:''
  const cards=kinds.map(k=>{
    const p=PARTS[k],fixtures=l.fixtures.filter(f=>f.kind===k&&!posts.includes(f))
    const labels=[]
    if(fixtures.some(f=>f.id===l.goal?.target))labels.push('Cargo')
    if(fixtures.some(f=>f.fixed))labels.push('Fixed')
    if(l.stock[k])labels.push('₹'+p.price)
    const label=labels.join(' · ')||'On the board'
    return `<article><div><strong>${p.name}</strong> <em class="verb">${verbFor(k,l)}</em> · ${label} · ${p.mass} kg<p>${pieceTip(k,l)}</p></div></article>`
  }).join('')
  const ties=offered(l).map(k=>`<article><i class="${k}"></i><div><strong>${jointName(k)}</strong> <em class="verb">${jointVerb[k]}</em><p>${joints[k]}</p></div></article>`).join('')
  const how=l.slots?.length?'Drag a part onto a dashed spot. It snaps in and joins itself. Hover or hold to inspect it.'
    :'Drag a part onto the board. Hover or hold to inspect it. Match two dots to join them.'
  dialog('Parts & joints',`<p>${how}</p>
    <div class="manual">${cards}${post}${ties}</div>
    <div class="actions">${l.goal?btn('hint','Goal','bulb','yellow'):''}${btn('close','Got it','play','green')}</div>`,'parts-book')
  const rows=panel.querySelectorAll('article')
  kinds.forEach((k,i)=>rows[i].prepend(copy(partArt(k))))
  if(posts.length)rows[kinds.length].prepend(copy(partArt(posts[0].kind)))
}

// Joins are not in the parts tray, so the tray's Joins card shows how to make one.
export function joinsGuide(l:Level){
  const kinds=offered(l), {step,line}=joinSteps(kinds)
  const ties=kinds.map(k=>`<article><i class="${k}"></i><div><strong>${jointName(k)}</strong> <em class="verb">${jointVerb[k]}</em><p>${joints[k]}</p></div></article>`).join('')
  dialog('Join two parts',`<ol class="join-steps">
      <li>Tap a free dot on a starting piece. For a part you placed, select it first, then tap a free dot or <b>Join</b> if shown.</li>
      <li>${step}</li>
      <li>Tap a dot on another piece.</li>
    </ol>
    <p>${line}</p>
    <div class="manual">${ties}</div>
    <div class="actions">${btn('close','Got it','play','green')}</div>`,'parts-book joins-book')
}
export function updatePrice(l:Level,total:number,sketched=false,priced=true){
  const meter=root.querySelector<HTMLElement>('#money')!
  const prices=bands(l), {three,two}=prices
  // Round thirteen: a first-steps puzzle has star prices too, but its hints never cap them. Before
  // its first run a starsAfterRun puzzle shows only the cost and budget (src/progress.ts starPriceShown).
  const stars=!!l.goal&&priced
  const label=`₹${total}${l.goal?` / ₹${l.budget}`:''}${stars?` · ★★★ at ₹${three} or less${three<l.budget?`, ★★ at ₹${Math.min(two,l.budget)} or less`:''}`:''}`+
    (sketched&&stars&&!l.tutorial?' · Hint used, up to ★★ this visit':'')
  if(meter.title===label)return
  meter.title=label
  meter.classList.toggle('over',total>l.budget)
  meter.textContent='₹'+total
  if(l.goal){
    const limit=document.createElement('span'),bar=document.createElement('i'),rating=document.createElement('em')
    limit.textContent=' / ₹'+l.budget
    bar.style.setProperty('--cost',Math.min(total/l.budget,1)*100+'%')
    meter.append(limit)
    // Ticks mark the prices for three and two stars, so the target is visible while building.
    if(stars)for(const [price,name] of [[three,'three'],[two,'two']] as const){
      if(price>=l.budget)continue
      const tick=document.createElement('b')
      tick.className=name
      tick.style.setProperty('--at',price/l.budget*100+'%')
      bar.append(tick)
    }
    if(!stars){meter.append(bar);return}
    const now=total>l.budget?0:starsAt(total,prices,sketched&&!l.tutorial)
    rating.textContent=total?'★'.repeat(now)+'☆'.repeat(3-now):`★★★ ≤ ₹${three}`
    rating.dataset.stars=total?String(now):'target'
    rating.setAttribute('role','img')
    rating.setAttribute('aria-label',!total?`Three stars at ₹${three} or less`:total>l.budget?'Over budget':`${now} ${now===1?'star':'stars'} if it works at this price`)
    meter.append(rating,bar)
  }
}
