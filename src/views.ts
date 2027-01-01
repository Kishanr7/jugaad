import { drawing } from './drawing'
import { levels } from './levels'
import {background, partArt, platformArt, puppet} from './art'
import {canLight,diorama} from './models/sets'
import {logo} from './sign'
import {btn,tool,icon} from './icons'
import type {Build,Kind,Level,WorldName} from './types'
import {bands,starPriceShown,unlocked,type RecordBook} from './progress'
import {PARTS} from './parts'
import {objective,pieceTip,seconds} from './guide'
import {joinKinds,joinRows,joinSaid} from './joins'
import {SURROUND} from './solidLook'
import {goalCard} from './coach'
import {verbFor} from './verbs'
import {canFreeLadoo} from './jointAdvice'
import {dailyButton} from './daily'
import {starGap} from './rematch'

export const root=document.querySelector<HTMLElement>('#root')!
export const panel=document.querySelector('dialog')!
export const el=(id:string)=>document.getElementById(id)!
const themes:WorldName[]=['Shuru','Gali','Chhat','Rasoi']
export function copy(cv:HTMLCanvasElement,style=''){
  const out=document.createElement('canvas')
  out.className=style;out.width=cv.width;out.height=cv.height
  out.getContext('2d')!.drawImage(cv,0,0)
  return out
}
function worldArt(target:HTMLElement,world:WorldName) {
  if(canLight()){
    target.append(copy(diorama(world,{width:960,focus:260,aperture:0})))
    return
  }
  const canvas=copy(background(world,'far'))
  canvas.getContext('2d')!.drawImage(background(world,'near'),0,0)
  target.append(canvas)
}
export const sound=(book:RecordBook)=>tool('sound',book.muted?'Turn sound on':'Mute sound',book.muted?'mute':'sound')
export function stars(n:number) {
  return `<span class="stars" role="img" aria-label="${n} of 3 stars">${'★'.repeat(n)}<i>${'☆'.repeat(3-n)}</i></span>`
}
export function home(book:RecordBook) {
  root.className='home'
  root.innerHTML=`<div id="set"></div>
    <div class="corners">${tool('about','About','info')}${sound(book)}</div>
    <div class="lettering">
      <div class="devanagari" lang="hi" aria-hidden="true">जुगाड़</div>
      <h1 aria-label="Jugaad"></h1>
      <p>Fix everyday problems with scrap. Build a contraption, press Chalo!, and let real physics decide.</p>
      <ol>
        <li class="upright">${icon('rotate')}Turn your phone sideways to play.</li>
        <li>${icon('sandbox')}Drag scrap onto the board.</li>
        <li>${icon('link')}Snap it into place, or join two dots.</li>
        <li>${icon('play')}Press Chalo! and watch.</li>
      </ol>
      <nav aria-label="Main menu">${btn('play','Play','play','yellow hero')}
      <div>${dailyButton(book)}${btn('sandbox','Sandbox','sandbox')}</div>
      <div class="load">${btn('load-progress','Load progress')}</div></nav>
    </div>`
  root.querySelector('h1')!.append(logo())
  // Frame the cart and its driver as they appear before the very first step.
  const l=levels.find(l=>l.id==='gali2')!
  const machine=l.solutions.cheap
  const board=document.createElement('canvas')
  board.width=1920;board.height=960
  const c=board.getContext('2d')!
  // The home picture keeps the plain street view, not Gali 2's own framing.
  if(canLight())c.drawImage(diorama(l.world,{width:board.width,focus:102,aperture:0},{...l,id:'home'}),0,0)
  else{
    for(const layer of ['back','middle','near'] as const)c.drawImage(background(l.world,layer),0,0,board.width,board.height)
    c.fillStyle='rgba(36,51,50,.3)';c.fillRect(0,0,board.width,board.height)
    c.save();c.scale(board.width/1200,board.height/600)
    for(const p of l.platforms)c.drawImage(platformArt(p.w,p.h),p.x-p.w/2-10,p.y-p.h/2-10,p.w+20,p.h+20)
    c.restore()
  }
  el('set').append(drawing(l,{parts:[...l.fixtures,...machine.parts],joints:machine.joints},board,2))
}
export function boxes(book:RecordBook,levels:Level[]) {
  root.className='pick'
  const next=levels.find(l=>!book.best[l.id]&&unlocked(book,l.id))??levels.find(l=>book.best[l.id]?.stars<3)
  const total=levels.reduce((n,l)=>n+(book.best[l.id]?.stars||0),0)
  root.innerHTML=`<header>${tool('back','Home','back')}<h1>${next?'Pick a level':'All stars!'} <span class="tally" aria-label="${total} out of ${levels.length*3} stars">★ ${total}/${levels.length*3}</span></h1>${sound(book)}</header>
  <div class="worlds">${themes.map((w,i)=>`<section class="box ${w}">
    <div class="scene" id="scene${i}"><h2>${w}<span>${['First steps','Market street','Kite rooftops','Home kitchen'][i]}</span></h2></div>
    <div class="numbers">${levels.filter(l=>l.world===w).map((l,j)=>{
      const score=book.best[l.id]
      if(!unlocked(book,l.id)){
        // Round twelve: each world's first puzzle waits for the end of Shuru.
        const reason=j?`Solve ${w} ${j} or try it five times`:'Finish Shuru first, or try Shuru 6 five times'
        return `<button aria-disabled="true" data-do="level-${l.id}" class="cut" title="${reason}" aria-label="${w} ${j+1}, locked. ${reason}">${j+1}${icon('lock')}</button>`
      }
      // Round thirteen: a solved puzzle names its best price and what the third star still needs.
      const gap=starGap(l,score)
      const best=score?`, best ₹${score.rupees}${gap?`, ₹${gap} to three stars`:''}`:''
      return `<button data-do="level-${l.id}" class="cut${l===next?' yellow upcoming':''}" aria-label="${w} ${j+1}, ${l.title}, ${score?.stars||0} stars${best}">${j+1}${score?.badge?'<b aria-label="Pure Jugaad">✦</b>':''}${stars(score?.stars||0)}</button>`
    }).join('')}</div></section>`).join('')}</div>`
  themes.forEach((w,i)=>worldArt(el('scene'+i),w))
  root.querySelectorAll<HTMLButtonElement>('.numbers button').forEach((button,index)=>{
    const l=levels[index],scene=button.closest('.box')!.querySelector('.scene')!
    const score=book.best[l.id]
    const show=()=>{
      const label=document.createElement('div')
      const item=l.fixtures.find(p=>p.id===l.goal?.target)
      label.className='ticket'
      if(item)label.append(copy(partArt(item.kind)))
      const words=document.createElement('div')
      const gap=starGap(l,score)
      words.innerHTML=`<strong>${l.title}</strong><span>${score?'Best ₹'+score.rupees+' '+'★'.repeat(score.stars)+'☆'.repeat(3-score.stars)+(gap?` · ₹${gap} to ★★★`:''):'Budget ₹'+l.budget}</span>`
      label.append(words)
      scene.querySelector('.ticket')?.remove()
      scene.append(label)
    }
    const hide=()=>scene.querySelector('.ticket')?.remove()
    button.addEventListener('pointerenter',ev=>{if(ev.pointerType==='mouse')show()})
    button.addEventListener('focus',show)
    button.addEventListener('pointerleave',hide)
    button.addEventListener('blur',hide)
  })
}
let joinsVisibility:IntersectionObserver|undefined
export function bench(l:Level,label:string,book:RecordBook,build?:Build){
  root.className='bench '+l.world
  // The arrow says where it goes: the level picker for puzzles, home for the rest.
  const away=levels.includes(l)&&label!=='Replay'?'Levels':'Home'
  // Round eleven: only the joins this puzzle needs (and any its build already holds), each in words.
  const ties=joinKinds(l,build)
  root.innerHTML=`<header class="hud">
    ${btn('back',away,'back','square named')}
    <div class="mission${l.goal?' objective':''}"${goalCard(l)?' role="button" tabindex="0" aria-controls="goal-card" title="Show the goal"':''}><div><b>${label}</b> ${l.title}${l.goal?`<small>${seconds(l.limit)} s</small>`:''}</div><span>${l.task}</span></div>
    <div id="payoff" role="status"></div>
    ${!l.goal ? btn('ideas','Ideas','bulb','yellow ideas') : btn('hint',l.id.startsWith('daily')?'Guide':'Hint','bulb','yellow ideas')}
    ${l.goal&&!l.id.startsWith('daily')?`<div id="tracing" hidden>${btn('trace','Hide trace','close')}</div>`:''}
    ${l.goal?tool('track','Follow cargo','track','follow'):''}
    <div id="money" aria-label="Cost and budget"></div>
    <div class="edits">${tool('undo','Undo','undo')}${tool('redo','Redo','redo')}</div>
    <div class="optional">${tool('share','Share link','share')}${sound(book)}</div>
    ${tool('menu','Options','more')}
    </header>
    <div id="desk"><div id="stage">
      <div class="tips" id="tip"></div>
      ${l.id==='gali8'||canFreeLadoo(l.id)?`<div id="joint-note" hidden>
        <i aria-hidden="true"></i>
        <div><span role="status"></span><button class="cut yellow" data-do="adjust-joint"></button></div>
      </div>`:''}
      ${goalCard(l)?`<div id="goal-card" role="status" hidden><b>Goal</b><strong>${l.task}</strong><span>${objective(l)}</span><em class="star-target"${starPriceShown(l,book.tries[l.id])?'':' hidden'}>★★★ at ₹${bands(l).three} or less</em></div>`:''}
      <div id="handle">${tool('rotate-back','Rotate back 15°','rotateBack','yellow')}${tool('rotate','Rotate 15°','rotate','yellow')}${tool('flip','Flip','flip')}${tool('delete','Delete','trash','red')}</div>
      <div id="camera">${tool('fit','Reset zoom','fit')}</div>
      ${!l.goal?`<div class="weather">${tool('wind','Wind','wind')}${tool('rain','Rain','rain')}</div>`:''}
    </div></div>
    <footer>
      <div id="tray" aria-label="Scrap tray">${(Object.keys(l.stock) as Kind[]).map(k=>`<button class="part${k===l.silly&&l.goal?' silly':''}" data-kind="${k}" aria-description="${pieceTip(k,l)}${k===l.silly&&l.goal?' Use it in a win for Pure Jugaad.':''}" aria-label="${PARTS[k].name}, ${verbFor(k,l)}, ₹${PARTS[k].price}"${k===l.silly&&l.goal?' title="Use it in a win for ✦ Pure Jugaad"':''}><strong>₹${PARTS[k].price}</strong><i></i><span>${PARTS[k].name}${k===l.silly&&l.goal?' <b class="badge-mark" aria-hidden="true">✦</b>':''}</span><small class="verb">${verbFor(k,l)}</small></button>`).join('')}
        ${ties.length?`<button type="button" class="part joins" data-do="joins" data-kinds="${ties.join(' ')}" title="How to join parts" aria-haspopup="dialog" aria-label="Joins: ${ties.map(joinSaid).join(', ')}. How to join two parts">
          ${joinRows(ties)}
        </button>`:''}
      </div>
      <button type="button" class="cut join-help" aria-haspopup="dialog" hidden>How to join</button>
      <div id="transport">
        ${tool('rewind','Rewind','rewind')}${tool('pause','Pause','pause','yellow')}
        <div class="spool"><div id="timer" role="timer"></div>
          <input type="range" id="scrub" aria-label="Review run" min="0" max="1" value="0" step="1">
        </div>
        ${btn('speed','1×',undefined,'speed')}
      </div>
      ${btn('result','Result','card','after')}${btn('run','Chalo!','play','yellow go')}${btn('reset','Reset','reset','yellow go')}
      <button type="button" data-do="next" class="cut green go after onward" aria-label="Next level" title="Next level"><span>Next level</span>${icon('next')}</button>
    </footer>
    <div class="landscape">${icon('rotate')}<b>Turn your phone sideways to play</b><p>If the screen doesn’t turn, switch off rotation lock in your phone’s quick settings.</p>${tool('back',levels.includes(l)&&label!=='Replay'?'Levels':'Home','back')}</div>`
  // Keep a shortcut beside Chalo while the price card is out of view, even after a resize.
  joinsVisibility?.disconnect()
  const joins=root.querySelector<HTMLButtonElement>('.joins')
  // A slot board has no Joins card on show, so it needs no shortcut to one.
  if(joins&&!l.slots?.length){
    const help=root.querySelector<HTMLButtonElement>('.join-help')!
    help.onclick=()=>joins.click()
    joinsVisibility=new IntersectionObserver(([entry])=>{
      help.hidden=entry.intersectionRatio>=.99
    },{root:el('tray'),threshold:.99})
    joinsVisibility.observe(joins)
  }
  for(const card of root.querySelectorAll<HTMLButtonElement>('[data-kind]')){
    const art=partArt(card.dataset.kind as Kind)
    card.prepend(copy(art,l.goal&&art.width>=2*art.height?'wide':''))
  }
  // Wide screens show the world's own backdrop around the board, well behind it and clearly outside play.
  const wide=document.createElement('canvas')
  wide.className='surround';wide.width=600;wide.height=300;wide.style.opacity=String(SURROUND)
  const c=wide.getContext('2d')!
  for(const layer of ['back','middle'] as const)c.drawImage(background(l.world,layer),0,0,600,300)
  el('desk').prepend(wide)
}
export function speak(level:Level,text:string) {
  const aside=document.createElement('aside')
  aside.innerHTML=`<q>${text}</q>`
  aside.append(copy(puppet(level.world)))
  return aside
}
export function dialog(title:string,body:string,style='') {
  panel.className=style
  panel.innerHTML=`<header><h2 id="panel-title">${title}</h2>${tool('close','Close','close')}</header>${body}`
  if(!panel.open) panel.showModal()
  panel.scrollTop=0
}
