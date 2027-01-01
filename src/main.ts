import './style.css'
import './bench.css'
import { levels, dailies } from './levels'
import { anchor, cost, HEIGHT, PARTS } from './parts'
import { jointAdvice } from './jointAdvice'
import { missHint, opening } from './clues'
import { cargoPointer, destinationLayout, keepsSign } from './fx/goalBadge'
import { holdClock } from './fx/hold'
import { seconds } from './guide'
import { coach, goalCard, GOAL_CARD_MS, guided, starNote } from './coach'
import { pacer } from './pace'
import { closestLine, missLine, winLine, type Tries } from './verdict'
import { bands, dailyFor, dayNumber, empty, load, sandbox, save, score, site, starPriceShown, unlocked, win } from './progress'
import { encode, decode, watchOnly, type Shared } from './links'
import { beatLine, dailyShare, isDaily, tomorrow } from './daily'
import { controls, type Change } from './input'
import { Editor } from './editor'
import { canRecord, recordClip } from './clip'
import { Soundscape } from './audio'
import { btn, icon } from './icons'
import { Review, type Track } from './review'
import { reaction } from './neighbours'
import { powerNote } from './lines'
import { hint, joinsGuide, loadToy, partsGuide, sketch, updatePrice, workshop } from './workshop'
import { after } from './after'
import { inventions, trickWorked, trayLoad } from './inventions'
import { bench, boxes, dialog, el, home, panel, root, sound, speak, stars } from './views'
import { createRun, initPhysics } from './sim'
import { addPicked, keepButtons, readPicked, saveProgress } from './keepProgress'
import type { Build, Frame, Kind, Level, Run } from './types'
import type { Stage } from './stage'
import { introCaption, introMoves, startIntro, wantsIntro, type Intro } from './intro'
import { quietWanted } from './quiet'
import { bandGuide, DEMO, FirstUse } from './demo'
import { hintFocus, HINT_FOCUS, HintArm } from './hintFocus'
import { marks, previewPath } from './preview'
import { pathCue } from './pathCue'
import { PathPreview, pulseCard, showCard, verbLabel } from './teach'
import { announceJoins, helpJoins, newJoins, syncJoinsCard } from './joins'
import './design.css'
import './phone.css'
import './teach.css'
import './feel.css'
import { nearMiss, type NearMiss } from './nearMiss'
import { ActionReplay, actionBand, replayWindow, skipOnInput } from './replayWin'
import { fitTo, spotBoxes, spotShape } from './slots'
import { SLOT_HELP } from './slotPlay'
import { FREE_MISS, markFreeRuns } from './freeRuns'
import { keepOutcome, SettleBeat, SlowMo, type Outcome } from './settle'
import { decorateGoal, goalLines, machineName, mountRematch, rematchFor, syncRematch, unmountRematch, type Rematch } from './rematch'
import { befriend, rivalLine, rivalShare } from './rival'
import { hasSpare, SPARE } from './spare'
import { actOnCard, ACTS, actsAllowed } from './acts'
import { newParts } from './scenes'
import { verb } from './verbs'

const book=load()
const all=[...levels,...dailies,sandbox]
const audio=new Soundscape()
audio.muted=book.muted
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let stage:Stage, loading:Promise<Stage>|undefined
function warm(){
  // A failed load (a network blip, or a file served wrongly mid-deploy) must not stick: the next tap tries again.
  // Firefox and older Chrome still remember it until the page reloads, so the message offers a reload.
  // WebKit 26.5 can remember it even then, for a file the stage imports. Only a new tab clears that.
  return loading??=import('./stage').then(({Stage})=>new Stage().init()).catch(e=>{loading=undefined;throw e})
}
let editor:Editor, level:Level, run:Run|undefined, input:AbortController|undefined
let replay:Shared|undefined
// Round thirteen: set while a solved puzzle is open clean, with its best to beat.
let again:Rematch|undefined
// The machine Options' Restore button names. Another tab can save a better one while Options is open.
let restorable:Build|undefined
let originalFragment=''
let wind=false, key='', today=0, stamp=0
let pause=false, picking=false, showing=false, pending=false, finished=false
let bill:File|undefined, snap:HTMLCanvasElement|undefined
let recording:AbortController|undefined
let tape:Review|undefined, slow=false
let pauseAt=Infinity, resultAt=Infinity
let trick='', trickStep=0
// Round nine: the "what goes wrong" clip. It owns a throwaway run and an editor with an empty build,
// so the player's build, tries, stars and save are never touched.
let intro:Intro|undefined, introEditor:Editor|undefined
let introPending=false
const introSeen=new Set<string>()
const introAllowed=import.meta.env.MODE!=='e2e'||new URLSearchParams(location.search).get('intro')==='1'
// Round ten: a faint look ahead of the cargo while building, a first-use demo of each acting part
// and the free hint's pointer. None of them touches the build, the tries, the stars or the save
// (apart from the look ahead's own on/off setting).
const firstUse=new FirstUse()
const pathAllowed=import.meta.env.MODE!=='e2e'||new URLSearchParams(location.search).get('path')==='1'
// Round eleven: a failed run freezes on its near miss with a ghost and a chalk note; a win plays
// its last moments again under an ACTION REPLAY band. Both only draw recorded frames. The e2e
// build keeps the win replay off unless the page asks for it with ?actionreplay=1.
const actionReplayAllowed=import.meta.env.MODE!=='e2e'||new URLSearchParams(location.search).get('actionreplay')==='1'
let lastMiss:NearMiss|undefined, missShown=false
let cutaway:{play:ActionReplay,band:ReturnType<typeof actionBand>}|undefined
// Round thirteen: half speed near the goal and a settle beat after a win. Display only: the run
// takes the same steps and its outcome is the frame that ended it. The e2e build keeps both off
// unless the page asks with ?settle=1, so older specs keep their timing.
const settleAllowed=import.meta.env.MODE!=='e2e'||new URLSearchParams(location.search).get('settle')==='1'
let outcome:Outcome|undefined, settle:SettleBeat|undefined
const slowMo=new SlowMo()
const look=new PathPreview(createRun,(dots,path)=>{
  stage?.lookahead(dots)
  if(path)explainPath(pathCue(level,path,dots,editor.build.parts.map(p=>p.kind)))
})
// A small key while learning the board. Reappear only when the meaning
// changes. Keep clear of the cargo, the goal, and the editor's controls.
let lastCue=''
function explainPath(text:string){
  // Nothing worth saying: take down an older key rather than leave it describing another build.
  if(!text){document.getElementById('path-cue')?.remove();lastCue='';return}
  // Until its first run, Shuru 1 only says how to start.
  if(actsAllowed&&level.id==='shuru1'&&openingLine())return
  if(text===lastCue||!level.goal||!showing||intro||run||replay||book.pathOff)return
  const host=el('stage')
  document.getElementById('path-cue')?.remove()
  const label=document.createElement('div')
  label.id='path-cue'
  label.setAttribute('role','status')
  label.textContent=text
  host.append(label)
  if(!placeNote(label))return label.remove()
  lastCue=text
  window.setTimeout(()=>label.remove(),4500)
}
// Put a small note on the board where it hides no piece, goal or control. False if there is no such place.
function placeNote(label:HTMLElement,spots=false){
  const host=el('stage'),goal=level.goal!
  const obstacles=[...host.querySelectorAll('#handle,#goal-card,#best-note,#tip,#demo-verb,.ties,#joint-note>div,#camera,#join-new,#path-cue,#start-line')].filter(el=>el!==label).map(el=>el.getBoundingClientRect()).filter(r=>r.width)
  const s=stage.factor
  const bounds=stage.bounds
  const beside=obstacles.flatMap(r=>[r.bottom-bounds.top+10,r.top-bounds.top-label.offsetHeight-10])
  const cargo=level.fixtures.find(p=>p.id===goal.target)
  const {art,badge,gauge}=destinationLayout(level.id,goal,cargo?PARTS[cargo.kind].h:0)
  if(art){
    const corner=stage.screen({x:art.l,y:art.t})
    obstacles.push(new DOMRect(corner.x-4,corner.y-4,(art.r-art.l)*s+8,(art.b-art.t)*s+8))
  }
  for(const mark of [badge,gauge]){
    const {x,y}=stage.screen(mark)
    obstacles.push(new DOMRect(x-54*s,y-36*s,108*s,72*s))
  }
  for(const item of [...level.fixtures,...editor.build.parts,...level.platforms,goal]){
    const {x,y}=stage.screen(item)
    const {w,h}='w' in item?item:PARTS[item.kind]
    const pad=item===goal||('id' in item&&item.id===goal.target)?34:6
    obstacles.push(new DOMRect(x-w*s/2-pad,y-h*s/2-pad,w*s+2*pad,h*s+2*pad))
  }
  if(spots){
    for(const s of level.slots??[]){
      const {w,h}=spotShape(level,s),a=stage.screen({x:s.x-w/2,y:s.y-h/2}),b=stage.screen({x:s.x+w/2,y:s.y+h/2})
      obstacles.push(new DOMRect(a.x-6,a.y-6,b.x-a.x+12,b.y-a.y+12))
    }
    for(const {a,b} of slotLabels?.()??[])obstacles.push(new DOMRect(a.x-4,a.y-4,b.x-a.x+8,b.y-a.y+8))
  }
  for(const compact of [false,true]){
    label.classList.toggle('compact',compact)
    const w=label.offsetWidth,h=label.offsetHeight
    for(const top of [10,bounds.height-h-10,...beside,(bounds.height-h)/2]){
      if(top<6||top+h>bounds.height-6)continue
      for(const left of [bounds.width-w-10,10,(bounds.width-w)/2]){
        if(left<0)continue
        const r=new DOMRect(bounds.left+left,bounds.top+top,w,h)
        if(obstacles.some(o=>o.right>r.left&&o.left<r.right&&o.bottom>r.top&&o.top<r.bottom))continue
        label.style.left=left+'px';label.style.top=top+'px'
        return true
      }
    }
  }
  return false
}
// One quiet line on a puzzle never run: how to start on Shuru 1, and elsewhere the free hint's first
// sentence once the board has stayed empty for a while. Anything placed, run or asked for ends it.
let lineWait=0, lineNext=0, lineDone=false
function openingLine(){
  if(run||replay||lineDone||!level.goal||guided(level)||book.tries[key])return ''
  const placed=editor.build.parts.length>0
  if(level.id==='shuru1')return placed?'Now press Chalo!':'Tap or drag a part onto the dashed spot'
  if(placed)lineDone=true
  return placed||lineWait>0?'':opening(level)
}
function rollLine(dt:number){
  if(!actsAllowed||intro||introPending||goalUp())return
  if(!panel.open&&!editor.draft)lineWait-=dt
  const text=openingLine(), old=document.getElementById('start-line')
  if((old?.textContent??'')===text)return
  old?.remove()
  lineNext-=dt
  // One note at a time: a new join's own line goes first.
  if(!text||lineNext>0||document.getElementById('join-new'))return
  const label=document.createElement('div')
  label.id='start-line'
  label.setAttribute('role','status')
  label.textContent=text
  el('stage').append(label)
  // No free place now: the board may have one once another note goes, so look again in a moment.
  if(!placeNote(label,true)){label.remove();lineNext=500}
}
const goalUp=()=>document.getElementById('goal-card')?.hidden===false
// Each part this save hasn't met acts once, on its own tray card, while the board is idle.
let stopAct:(()=>void)|undefined, actWait=0, actsLeft=0, aimed=false, physics=false
// Where the player left the tray, while it is away showing a card that was out of sight.
let trayHome:{left:number,top:number}|undefined
const boardIdle=()=>showing&&!!level.goal&&!run&&!replay&&!intro&&!introPending&&!pending&&!panel.open&&!editor.draft&&!editor.start&&!goalUp()
  &&!root.querySelector('#demo-verb,#tray .hint-pulse,#piece-tip:not([hidden])')&&!root.querySelector('.landscape')!.getClientRects().length
function meetPart(kind:Kind){
  if(book.partsMet?.includes(kind))return
  book.partsMet=[...book.partsMet??[],kind]
  persist()
}
function rollActs(dt:number){
  if(!actsAllowed||!physics||stopAct||actWait===Infinity||!boardIdle())return
  actWait-=dt
  if(actWait>0)return
  const kind=actsLeft>0?newParts(level,book.partsMet)[0]:undefined, tray=el('tray')
  // WebKit can leave a smooth scroll stuck in the snapping tray, so a second pass finishes it outright.
  const behavior=motion.matches||aimed?'auto':'smooth'
  if(!kind){
    if(trayHome)tray.scrollTo({...trayHome,behavior})
    if(trayHome&&!aimed){aimed=true;actWait=600;return}
    aimed=false;trayHome=undefined;actWait=Infinity
    return
  }
  const card=tray.querySelector<HTMLElement>(`[data-kind="${kind}"]`)!, home={left:tray.scrollLeft,top:tray.scrollTop}
  if(showCard(tray,card,behavior)){
    trayHome??=home
    if(!aimed){aimed=true;actWait=motion.matches?0:600;return}
  }
  aimed=false
  stopAct=actOnCard(card,kind,level.world,verb[kind],motion.matches,boardIdle,played=>{
    stopAct=undefined
    actWait=played?ACTS.gapMs:ACTS.quietMs
    if(played){actsLeft--;meetPart(kind)}
  })
}
root.addEventListener('part-met',ev=>meetPart((ev as CustomEvent<Kind>).detail))
let hideVerb:(()=>void)|undefined, unpulse:(()=>void)|undefined
const hintArm=new HintArm()
function lookAhead(){
  const l=level,b=editor.build
  if(!pathAllowed||book.pathOff||!l.goal||!showing||replay||run||intro||introPending){look.clear();return}
  void initPhysics().then(()=>{
    if(showing&&level===l&&editor.build===b&&!run&&!intro&&!introPending&&!replay&&!book.pathOff)look.request(l,b,wind)
  },()=>{})
}
function quietTeach(){
  document.getElementById('path-cue')?.remove()
  stage?.quietTeach();hideVerb?.();hideVerb=undefined
  unpulse?.();unpulse=undefined
  stopAct?.();stopAct=undefined
  aimed=false;actWait=ACTS.quietMs
}
// The first time in a visit a part that acts on its own lands, show its action for a second.
function firstDemo(e:Editor,placed:boolean,breeze:boolean){
  if(intro||run||replay)return
  const demo=firstUse.forEdit(e,placed,breeze)
  if(!demo)return
  const {d}=demo
  quietTeach()
  if(demo.p){
    const p=demo.p
    stage.demo(d.d,p,level.world,0,d.still)
    const ahead=d.d==='walk'||d.d==='blow'?stage.factor*(p.flip?-85:85):0
    hideVerb=verbLabel(el('stage'),d.words,stage.screen(p),DEMO.ms+200,stage.factor*Math.max(PARTS[p.kind].w,PARTS[p.kind].h)/2,ahead)
    return
  }
  const {start:a,end:z}=demo
  const mid={x:(a.x+z.x)/2,y:(a.y+z.y)/2}
  const {angle,clearance}=bandGuide(a,z)
  stage.demo(d.d,{kind:'marble',rot:0,...mid},level.world,angle,d.still)
  hideVerb=verbLabel(el('stage'),d.words,stage.screen(mid),DEMO.ms+200,stage.factor*clearance)
}
// The free hint points at one tray card and one board area once its own dialog closes.
function pointAtHint(id:string){
  if(!id||!showing||run||replay||!level||level.id!==id)return
  const f=hintFocus(level)
  if(!f)return
  quietTeach()
  hideGoal()
  const at=stage.screen(f.at), r=f.radius*stage.factor, b=stage.bounds
  if(stage.zoom>1&&(at.x-r<b.left||at.x+r>b.right||at.y-r<b.top||at.y+r>b.bottom)){
    stage.fit();update()
  }
  unpulse=pulseCard(el('tray'),f.kind,HINT_FOCUS.ms)
  stage.ring(f.at,f.radius)
}
// Lost runs skip ahead once nothing on the board moves. The physics still runs every step to the end.
let pace:ReturnType<typeof pacer>|undefined, fast=false
let last=0,accumulator=0,nextNoise=0
const action=(name:string)=>root.querySelector<HTMLButtonElement>(`[data-do="${name}"]`)!
let toastId=0
function toast(text:string){
  const t=el('toast')
  t.innerText=text
  clearTimeout(toastId)
  toastId=window.setTimeout(()=>t.innerText='',1900)
}
// Serialize simultaneous read/merge/write cycles across current tabs. Flush
// synchronously on navigation, even if this page is still waiting for a lock.
let dirty=false
function flushSave(){
  if(!dirty)return
  dirty=false
  if(!save(book)) toast('Storage is full. Progress is in memory only.')
}
function persist(){
  if(dirty)return
  dirty=true
  if(navigator.locks)void navigator.locks.request('jugaad-save',flushSave).catch(flushSave)
  else flushSave()
}
window.addEventListener('pagehide',flushSave)
function stop(){
  recording?.abort()
  recording=undefined
  if(tape&&!replay&&level.goal&&!level.tutorial)lastTry[key]=tape.track(level.goal.target)
  run?.free()
  endCutaway(false);stage?.react();stage?.race()
  settle=outcome=undefined;slowMo.reset()
  lastMiss=undefined;missShown=false
  tape=undefined;run=undefined; finished=false; pause=false;slow=false;pauseAt=resultAt=Infinity
  snap=bill=undefined; audio.blowing(false)
  root.classList.remove('done','won','lost')
  const tweak=root.querySelector<HTMLButtonElement>('footer [data-do=reset]')
  if(tweak)relabel(tweak,'Reset')
}
function relabel(b:HTMLButtonElement,text:string){
  b.title=text;b.setAttribute('aria-label',text)
  const span=b.querySelector('span')
  if(span)span.textContent=text
}
// Once a run ends, the bottom bar keeps a clear way on even after the result card is closed.
function afterBar(ok:boolean){
  resultAt=Infinity
  stage.race()
  const plan=after(level,ok,!!today,replay,levels)
  root.classList.add('done',ok?'won':'lost')
  relabel(action('reset'),plan.tweak)
  const onward=root.querySelector<HTMLButtonElement>('.onward')!
  onward.hidden=!plan.forward
  if(plan.forward){onward.dataset.do=plan.forward.action;relabel(onward,plan.forward.label)}
}
// Closing the result card hands focus to the bar's way on, since Chalo! is hidden after a run.
panel.addEventListener('close',()=>pointAtHint(hintArm.closed(panel.open)))
panel.addEventListener('close',()=>{if(root.classList.contains('done'))(root.querySelector<HTMLElement>('footer .onward:not([hidden])')??action('reset')).focus()})
function leave(keepHash=false){
  endIntro(false)
  lastCue=''
  look.cancel();hintArm.disarm();quietTeach()
  input?.abort()
  window.clearTimeout(goalTimer)
  stop()
  stamp++;showing=false
  el('toast').textContent=''
  if(!keepHash && location.hash) history.replaceState(null,'',location.pathname+location.search)
}
function menu(select=false){
  leave();picking=select
  if(select){boxes(book,levels);void warm()}
  else home(book)
}
async function wipe(action:()=>void|Promise<void>){
  if(pending) return
  pending=true
  panel.close()
  audio.play('paper')
  const fold=el('wipe')
  if(!motion.matches){
    fold.className='move'
    await new Promise(resolve=>setTimeout(resolve,145))
  }
  try {await action()} finally {
    if(!motion.matches) window.setTimeout(()=>fold.className='',210)
    pending=false
  }
}
function label(l:Level) {
  const i=levels.indexOf(l)
  return replay?'Replay':today?`Daily #${today}`:i>=0?`${l.world} ${l.id.slice(l.world.length)}`:''
}
async function openLevel(l:Level,build?:Build,shared?:Shared,breeze?:boolean){
  leave(!!shared);picking=false
  replay=shared
  today=dailyFor(dailies,dayNumber())===l?dayNumber():0
  key=today?`day${today}`:l.id
  level=l
  wind=!l.goal && (breeze??book.wind)
  // Round thirteen: a solved puzzle whose draft is its winner (or empty) opens clean, to beat.
  again=!shared&&!build&&(levels.includes(l)||!!today)?rematchFor(book,key,l):undefined
  // Round twelve: a slot board keeps only what its slots can hold of a stored or shared build.
  editor=new Editor(l,fitTo(l,build??(again?empty():book.builds[key])??empty()),toast)
  try { stage=await warm() } catch(e) {
    loading=undefined
    // Not menu(): that drops a friend's link from the address, and Try again needs it.
    home(book)
    // Stage's own check, or Pixi when the browser refuses it later. A failed WebGLRenderer download matches neither.
    if(/WebGL required|not support WebGL/.test(String(e)))
      dialog('WebGL is unavailable','<p>Turn on hardware acceleration in your browser to play Jugaad.</p>')
    else dialog('Download failed',`<p role="status">Part of the game didn’t arrive. Check your connection, then try again. If it keeps failing, open the game in a new tab.</p>
      <div class="actions">${btn('reload','Try again','reset','yellow')}</div>`)
    return
  }
  void initPhysics().then(()=>physics=true,()=>toast('Physics could not load. Reload to try again.'))
  bench(l,label(l),book,editor.build)
  markFreeRuns(root)
  root.classList.toggle('bottom',!!book.bottomTray)
  stage.mount(el('stage'),l)
  stage.setTrace([])
  stage.setBest(l,again?.winner)
  if(!shared)refreshGoal()
  if(again)mountRematch(root.querySelector<HTMLElement>('.hud')!,el('stage'),l,again,!goalCard(l))
  stage.wind=wind
  stage.rain=!l.goal && book.rain
  showing=true
  actsLeft=ACTS.perVisit;actWait=0;trayHome=undefined
  lineWait=ACTS.lineMs;lineNext=0;lineDone=false
  input=new AbortController()
  slotLabels=controls(editor,stage,update,()=>!!run||!!replay||pending,input.signal)?.labels
  update()
  const mission=root.querySelector<HTMLElement>('.mission[aria-controls=goal-card]')
  mission?.addEventListener('click',showGoal,{signal:input.signal})
  mission?.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();ev.stopPropagation();showGoal()}},{signal:input.signal})
  for(const id of ['stage','tray']) el(id).addEventListener('pointerdown',()=>hideGoal(),{signal:input.signal})
  // Once the player moves the tray, where it stands is where they want it.
  for(const type of ['pointerdown','wheel','keydown'])el('tray').addEventListener(type,()=>trayHome=undefined,{signal:input.signal,passive:true})
  // A shared build never replays the problem, not even after "Try to beat it".
  if(shared)introSeen.add(key)
  if(replay) replayMenu()
  else if(wantsIntro(l,{replay,reduced:motion.matches,allowed:introAllowed,seen:introSeen,key})) void playIntro(stamp)
  else showGoal()
}
// Once per puzzle per visit, before any build: the board runs with the fixtures alone.
async function playIntro(id:number){
  introSeen.add(key)
  introPending=true
  try {await initPhysics()} catch {if(id===stamp)endIntro(true);return}
  if(id!==stamp||!introPending)return
  introPending=false
  if(!showing||run||replay||intro)return
  if(motion.matches){showGoal();return}
  if(!introMoves(level,createRun)){showGoal();return}
  introEditor=new Editor(level,{parts:[],joints:[]},()=>{})
  intro=startIntro(level,createRun)
  hideGoal()
  root.classList.add('intro')
  introCaption(el('stage'))
  stage.sync(introEditor,intro.frame)
}
// Rewind to the editor. A skip or the clip's end shows the goal card (or the walkthrough) as before.
function endIntro(show:boolean){
  if(introPending){
    introPending=false
    if(show&&showing)showGoal()
    return
  }
  if(!intro)return
  intro.free()
  intro=introEditor=undefined
  root.classList.remove('intro')
  document.getElementById('intro')?.remove()
  if(show&&showing){update();showGoal()}
}
// Puzzles after the two walkthroughs open with the goal for a few seconds, then get out of the way.
let goalTimer=0
function showGoal(){
  // Every way out of the opening clip (or past it) ends here, so the look ahead starts here too.
  lookAhead()
  const card=document.getElementById('goal-card')
  if(!card||!goalCard(level)){meetJoins();return}
  card.hidden=false
  placeGoalCard(card)
  window.clearTimeout(goalTimer)
  goalTimer=window.setTimeout(()=>{
    hideGoal()
    // A cramped board can make room for the key once the goal folds away.
    if(!lastCue&&look.last&&!editor.draft)explainPath(pathCue(level,look.last,look.drawn,editor.build.parts.map(p=>p.kind)))
  },GOAL_CARD_MS)
}
let slotLabels:(()=>{a:{x:number,y:number},b:{x:number,y:number}}[])|undefined
// Prefer the four edges. Try the corners too before covering a part or a marker.
function placeGoalCard(card:HTMLElement){
  const g=level.goal
  if(!g)return
  const box=(x:number,y:number,w:number,h:number)=>({a:stage.screen({x:x-w/2,y:y-h/2}),b:stage.screen({x:x+w/2,y:y+h/2})})
  const cargo=level.fixtures.find(p=>p.id===g.target)
  const goal=box(g.x,g.y,g.w,g.h)
  const {art,badge,gauge}=destinationLayout(level.id,g,cargo?PARTS[cargo.kind].h:0)
  const drawing=art&&box((art.l+art.r)/2,(art.t+art.b)/2,art.r-art.l,art.b-art.t)
  const extra=g.holdSteps?Math.max(0,gauge.y+5-badge.y-35):0
  const sign=box(badge.x,badge.y+extra/2,100,70+extra)
  const load=cargo?box(cargo.x,cargo.y,PARTS[cargo.kind].w,PARTS[cargo.kind].h):undefined
  const pointer=cargo&&cargoPointer(cargo,g,art,spotBoxes(level,cargo))
  const tab=pointer&&box(pointer.x,pointer.y,48,54)
  const ring=cargo&&pointer&&box(cargo.x,cargo.y,pointer.radius*2.3,pointer.radius*2.3)
  // Round thirteen: a slot board's spots are its puzzle, so the card keeps off them where it can.
  const slots=(level.slots??[]).map(s=>{const {w,h}=spotShape(level,s);return box(s.x,s.y,w,h)})
  const labels=slotLabels?.()??[]
  // Round fourteen: elsewhere the fixed bricks and other pieces are the clue (Chhat 5's roof peg), so
  // among equally good spots the card takes the one that hides the fewest. A fixed one counts for three.
  const pieces=slots.length?[]:level.fixtures.filter(p=>p!==cargo).map(p=>({at:box(p.x,p.y,PARTS[p.kind].w,PARTS[p.kind].h),n:p.fixed?3:1}))
  const weigh=(list:typeof pieces)=>list.reduce((n,p)=>n+p.n,0)
  const clear=(r:DOMRect,{a,b}:{a:{x:number,y:number},b:{x:number,y:number}},gap=6)=>r.right+gap<a.x||r.left-gap>b.x||r.bottom+gap<a.y||r.top-gap>b.y
  let best='low',bestEdge='',score=-1
  // Last, a slot board may lay the card flat along the bottom, under its spots' labels.
  for(const edge of ['','top','bottom',...slots.length?['flat']:[]])for(const spot of ['top','low','left','right']){
    if(edge==='flat'?spot!=='low':edge&&(spot==='top'||spot==='low'))continue
    card.dataset.edge=edge
    card.dataset.spot=spot
    const r=card.getBoundingClientRect()
    if(r.height>stage.bounds.height||!clear(r,goal))continue
    let points=(!drawing||clear(r,drawing)?4:0)+(!keepsSign(g)||clear(r,sign)?2:0)
    if((!tab||clear(r,tab))&&(!ring||clear(r,ring)))points++
    const open=slots.every(s=>clear(r,s))
    const readable=labels.every(s=>clear(r,s,2))
    const hidden=weigh(pieces.filter(p=>!clear(r,p.at,0)))
    if(points===7&&open&&readable&&!hidden){
      if(!load||clear(r,load))return
    }else if(!load||clear(r,load))points+=8
    if(open)points+=.5
    if(readable)points+=.25
    if(hidden)points-=.5*hidden/weigh(pieces)
    if(points>score){best=spot;bestEdge=edge;score=points}
  }
  card.dataset.edge=bestEdge
  card.dataset.spot=best
}
// A run that is starting folds the goal away without the "New join" line, which would sit over the
// running board and count as seen. The line waits until the board is idle again (Tweak, a tap).
function hideGoal(meet=true){
  window.clearTimeout(goalTimer)
  const card=document.getElementById('goal-card')
  if(card) card.hidden=true
  if(meet)meetJoins()
}
// Round eleven: once the goal is out of the way, a rope or band this puzzle brings in for the first
// time in this save gets one line on the board, and the tray's Joins card pulses.
function meetJoins(){
  if(!showing||run||replay||intro||introPending||panel.open||!level.goal)return
  if(editor.slotted)return
  const kinds=newJoins(level,book.joinsMet)
  if(!kinds.length)return
  book.joinsMet=[...book.joinsMet??[],...kinds]
  persist()
  announceJoins(el('stage'),el('tray'),kinds)
}
// The goal card's best, ✦ and friend lines, from the save as it is now.
function refreshGoal(){
  decorateGoal(document.getElementById('goal-card'),goalLines(level,book.best[key],!!today,book.rivals?.[key]),!!book.best[key])
}
// The best was loaded or beaten: the ghost and its button go.
function endRematch(){
  if(!again)return
  again=undefined
  stage.setBest(level)
  const focused=document.activeElement?.closest?.('#rematch')
  unmountRematch()
  if(focused)action('run').focus()
}
function replayMenu(){
  const line=replay&&replay!=='watch'?watchOnly(replay):''
  const daily=isDaily(level)
  dialog(daily?'A shared daily':'A shared jugaad',`<p>${line||(daily?`${level.title} · ${beatLine(editor.build)}`:level.title+' · ₹'+cost(editor.build))}</p>
    <div class="actions">${btn('watch','Watch it run','play','yellow')}${line?'':btn('beat',daily?'Try this daily':'Try to beat it',undefined,'green')}</div>`)
}
function showJointNote(e:Editor){
  const note=document.getElementById('joint-note')
  if(!note)return
  const cue=!run&&!replay&&!e.start&&jointAdvice(level,e.draft?{parts:e.items,joints:e.previewJoints}:e.build)
  if(!cue||e.draft&&(!e.snaps.includes(cue.joint)||e.build.joints.includes(cue.joint))){note.hidden=true;return}
  const j=cue.joint, pt=stage.screen(anchor(e.items.find(p=>p.id===j.a)!,j.ai))
  const bounds=stage.bounds, mark=note.querySelector('i')!
  mark.style.left=pt.x-bounds.left+'px'
  mark.style.top=pt.y-bounds.top+'px'
  note.classList.toggle('above',pt.y-bounds.top>bounds.height*.72)
  const status=note.querySelector('span')!, button=note.querySelector('button')!
  const message=e.draft&&cue.preview?cue.preview:cue.message
  if(status.textContent!==message)status.textContent=message
  button.hidden=!!e.draft||!cue.change
  if(!button.hidden)button.textContent=cue.action!
  note.hidden=false
}
function update(what:Change='view'){
  if(!showing) return
  const e=editor, b=e.build
  // On a slot board the last miss's flag would sit on the very spot the held part goes to.
  if(e.slotted&&e.draft&&stage.missing)stage.showMiss()
  if(what!=='view' && !replay){
    stage.showMiss()
    // “Try to beat it” starts with the shared machine. Its IDs may coincide
    // with unrelated parts in this player's saved draft.
    const before=what==='drop'?e.past.at(-1):book.builds[key]
    const joined=b.joints.findIndex((j,i)=>j!==before?.joints[i] && !before?.joints.includes(j))
    book.builds[key]=b
    persist()
    if(what==='drop'){
      stage.drop(e.selected)
      audio.play(e.part?.kind==='goat'?'bleat':e.part?.kind==='bamboo'?'clack':'thud')
    }else if(joined<0) audio.play('tap')
    if(joined>=0){
      const kind=b.joints[joined].kind
      audio.play(kind==='rope'||kind==='band'?'rope':'nail')
      stage.burst(e.points[joined],'snap')
    }
    firstDemo(e,what==='drop'&&!!e.part&&!before?.parts.some(p=>p.id===e.part!.id),wind)
  }
  stage.sync(intro&&introEditor?introEditor:e,intro?intro.frame:tape?.view??run?.frame())
  stage.hushed(quietWanted({running:!!run,replay:!!replay}))
  lookAhead()
  showJointNote(e)
  syncRematch(b.parts.length>0||!!e.draft,!!run||!!replay)
  const tip=el('tip')
  if(guided(level)) tip.textContent=run||replay||book.best[key]?'':coach(level,b)+starNote(level,b)
  // Gali 2 opens by naming the chai, so that tip sits over it, above the marker, and points down at it.
  const chai=level.id==='gali2'&&tip.textContent&&!b.parts.length?level.fixtures.find(f=>f.id==='cargo'):undefined
  tip.classList.toggle('aim',!!chai)
  if(chai){
    const at=stage.screen(chai), bounds=stage.bounds, x=at.x-bounds.left
    // On the smallest boards the tip stops at the edge, and only its arrow goes on to the chai.
    const left=Math.max(tip.offsetWidth/2+4,x)
    // Shares of the board, since the heading can still wrap and resize it after this.
    tip.style.left=left/bounds.width*100+'%'
    tip.style.setProperty('--aim',x-left+'px')
    tip.style.top=(at.y-bounds.top-stage.factor*88)/bounds.height*100+'%'
  }else tip.style.left=tip.style.top=''
  const handle=el('handle'),p=e.part
  handle.hidden=!p||!!e.draft||!!e.start||!!run||!!replay||e.slotted
  if(!handle.hidden && p){
    action('rotate').hidden=action('rotate-back').hidden=p.kind==='goat'
    handle.querySelector<HTMLButtonElement>('[data-hand=join]')!.hidden=
      guided(level)&&!book.best[key]&&b.joints.length>=level.solutions.cheap.joints.length
    const bounds=stage.bounds, pt=stage.screen(p), h=handle.offsetHeight, off=Math.max(30,stage.factor*PARTS[p.kind].h/2)+10
    const y=pt.y-bounds.top
    // Leave room for both lines of the walkthrough on short landscape boards.
    const top=tip.textContent?tip.offsetTop+tip.offsetHeight+8:0
    handle.style.left=Math.min(bounds.width-handle.offsetWidth,Math.max(0,pt.x-bounds.left-handle.offsetWidth/2))+'px'
    // Keep the upward action visible. Keep the toolbar in place when the demo ends.
    const up=['balloon','stove','cooker','mattress','charpai'].includes(p.kind)
    const above=off+(up?stage.factor*68:0)
    const below=y<top+h+off||up&&y+off+h<=bounds.height
    handle.style.top=Math.min(bounds.height-h,Math.max(0,below?y+off:y-above-h))+'px'
  }
  if(!level.goal){
    action('rain').setAttribute('aria-pressed',String(stage.rain))
    action('wind').setAttribute('aria-pressed',String(wind))
  }
  el('camera').hidden=stage.zoom===1||stage.tracking
  action('track')?.setAttribute('aria-pressed',String(stage.tracking))
  if(!level.goal && !e.draft){
    const ids=new Set(b.parts.map(p=>p.id))
    const idea=inventions.find(m=>m.build.parts.filter(p=>ids.has(p.id)).length>=m.build.parts.length*.7)
    trick=idea?.id??''
    root.querySelector('.mission div')!.textContent=idea?.name??level.title
    root.querySelector('.mission span')!.textContent=trick==='kancha-express'?'Land the tray with 4 ladoos and 3+ marbles.':
      trick==='sky-catch'?'Catch the flying ladoo in the bucket.':
      trick==='dabba-air'?'Tip the sweet into the bucket.':level.task
  }
  updatePrice(level,e.previewCost(),!replay&&sketched.has(key),priced())
  syncJoinsCard(document.getElementById('tray'),e.kinds)
  const ideas=root.querySelector<HTMLElement>('.ideas')
  if(ideas)ideas.hidden=!!replay||!!run&&run.frame().status!=='failure'
  action('undo').disabled=!e.past.length||!!replay
  action('redo').disabled=!e.future.length||!!replay
  for(const card of root.querySelectorAll<HTMLButtonElement>('[data-kind]')){
    const k=card.dataset.kind as Kind
    card.classList.toggle('chosen',p?.kind===k)
    card.setAttribute('aria-disabled',String(!!e.canAdd(k)||!!replay))
    card.querySelector('i')!.textContent=level.goal?'×'+(level.stock[k]!-b.parts.filter(p=>p.kind===k).length):''
  }
  if(motion.matches) stage.paint(0)
}
function reset(){
  if(tape && level.goal) stage.setTrace(run?.frame().status==='failure'?tape.path(level.goal.target):[])
  if(stage.tracking)stage.fit()
  el('payoff').replaceChildren()
  stop();panel.close()
  root.classList.remove('running')
  update()
  if(replay) replayMenu()
  else meetJoins()
}
function timer(f:Frame){
  if(trick==='kancha-express'&&!level.goal) {
    const {aboard,sweets,marbles}=trayLoad(f.poses)
    const line=`${aboard?'Aboard':'Tray'} · ${sweets}/4 ladoos · ${marbles<3?marbles+'/3':marbles+' ✓'} marbles`
    const status=root.querySelector('.mission span')!
    if(status.textContent!==line)status.textContent=line
  }
  const seconds=Math.max(0,(level.limit-f.step)/60)
  const label=(level.goal?`${seconds.toFixed(1)} s left`:`${(f.step/60).toFixed(1)} s`)+holdClock(level.goal,f.held)
  const display=el('timer')
  if(display.textContent!==label) display.textContent=label
  if(!tape)return
  const slider=el('scrub') as HTMLInputElement
  const end=finished?tape.latest:level.goal?level.limit:Math.max(1,tape.latest)
  if(Number(slider.max)!==end)slider.max=String(end)
  if(Number(slider.min)!==tape.earliest)slider.min=String(tape.earliest)
  slider.value=String(f.step)
  slider.setAttribute('aria-valuetext',`${(f.step/60).toFixed(1)} seconds`)
  slider.style.backgroundSize=100*(f.step-tape.earliest)/Math.max(1,end-tape.earliest)+'% 6px,100% 6px,100% 12px'
}
// Round thirteen: whether the bench shows this puzzle's star prices yet. A replay always does.
const priced=()=>!!replay||starPriceShown(level,book.tries[key])
function playState(stopped:boolean){
  pause=stopped;accumulator=0
  const name=stopped?'Resume':'Pause', b=action('pause')
  b.title=name;b.setAttribute('aria-label',name);b.innerHTML=icon(stopped?'play':'pause')
  if(tape)audio.blowing(!stopped && (level.power || (level.powerAfter!==undefined && tape.cursor>=level.powerAfter)) && editor.items.some(p=>p.kind==='fan'))
}
function seek(step:number,stopped=true) {
  if(!tape||recording)return
  pauseAt=Infinity
  const f=tape.seek(step)
  if(trickStep>f.step){trickStep=0;el('payoff').replaceChildren()}
  nextNoise=f.step;pace=run?pacer(level,editor.build):undefined;fast=false
  // Round thirteen: a seek starts the slow-motion budget over, so a review near the goal slows too.
  slowMo.reset()
  playState(stopped);stage.sync(editor,f);timer(f)
  winPose(f)
}
// Reviewing a won run: the destination waits at rest on earlier frames and shows its still
// reaction only on the winning frame, so scrubbing back to the start doesn't show the door shut.
function winPose(f:Frame){
  if(!finished||cutaway)return
  if(f.status==='success'&&f.step>=tape!.latest)stage.react(1,true)
  else stage.react()
}
root.addEventListener('input',ev=>{
  if((ev.target as HTMLElement).id==='scrub')seek(Number((ev.target as HTMLInputElement).value))
})
function rate(value:boolean){
  slow=value
  const b=action('speed')
  b.textContent=slow?'½×':'1×'
  b.title=slow?'Normal speed':'Slow motion'
  b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(slow))
}
async function chalo(){
  if(run||!showing||pending) return
  panel.close()
  const id=stamp
  try {await initPhysics()} catch {toast('Could not start physics. Please reload.');return}
  if(!showing||run||id!==stamp) return
  endIntro(false)
  editor.cancel();editor.selected=''
  hideGoal(false)
  stage.fit()
  if(!motion.matches)stage.setTrace([])
  stage.showMiss()
  run=createRun(level,editor.build,wind)
  run=outcome=keepOutcome(run)
  tape=new Review(run)
  stage.race(replay?undefined:lastTry[key])
  trickStep=0;pace=pacer(level,editor.build);fast=false
  if(level.goal)trick=''
  playState(false);rate(false)
  last=performance.now();accumulator=0;nextNoise=0
  root.classList.add('running')
  if(!replay){book.tries[key]=(book.tries[key]||0)+1;persist()}
  // The first run brings out a starsAfterRun puzzle's ★★★ price on the goal card too.
  if(priced())document.querySelector('#goal-card em.star-target[hidden]')?.removeAttribute('hidden')
  audio.play('start')
  timer(run.frame());update()
}
function payoff(f:Frame){
  if(!trick||trickStep||!trickWorked(trick,f))return
  trickStep=f.step
  const sign=document.createElement('b')
  sign.textContent=trick==='sky-catch'?'What a catch!':trick==='kancha-express'?'All aboard!':'Lunch delivered!'
  el('payoff').replaceChildren(sign)
  const catchPoint=f.poses.basket||f.poses.bowl||{x:841,y:286}
  stage.burst(catchPoint,'confetti')
  audio.play('win')
  window.setTimeout(()=>sign.remove(),1900)
}
function fpsMeter(){
  const output=document.createElement('span')
  output.className='fps-meter'
  document.body.append(output)
  let start=performance.now(), frames=0
  return (now:number)=>{
    frames++
    if(now-start<1000)return
    output.textContent=Math.round(frames*1000/(now-start))+' FPS'
    start=now
    frames=0
  }
}
const measureFPS=new URLSearchParams(location.search).get('fps')==='1'?fpsMeter():undefined
function frame(now:number){
  requestAnimationFrame(frame)
  measureFPS?.(now)
  const dt=now-last
  last=now
  if(!showing) return
  // Keep the result pending while reviewing earlier frames, even if the celebration has ended.
  if(now>=resultAt&&tape){
    const f=tape.view,ok=f.status==='success'
    if(f===run?.frame()&&!panel.open&&!recording){afterBar(ok);results(f)}
  }
  if(intro&&introEditor&&!panel.open){
    if(intro.advance(dt))stage.sync(introEditor,intro.frame)
    if(intro.done)endIntro(true)
  }
  if(recording) return
  if(run && tape && !pause && !panel.open){
    // At the slow speed setting the near-goal slow motion isn't applied, so it spends none of its budget.
    const rate=slowMo.update(level,tape.view,tape.at(tape.view.step-3),dt,settleAllowed&&!motion.matches&&!fast&&!slow)
    const quantum=(slow?1000/30:1000/60)/rate
    accumulator=Math.min(accumulator+Math.max(0,dt),quantum*4)
    if(fast)accumulator=Math.max(accumulator,quantum*30)
    let f=tape.view
    const before=f.step
    while(accumulator>=quantum-.0001 && f.status==='running' && f.step<pauseAt){
      accumulator-=quantum
      f=tape.next()
      if(trick)payoff(f)
      if(!fast && pace && f.step>=tape.latest && pace(f)){fast=true;toast('Nothing is moving. Skipping to the end.')}
      if(!fast)for(const impact of f.impacts){
        if(impact.sound==='clack'||impact.sound==='thud'){
          if(f.step<nextNoise)continue
          nextNoise=f.step+5; stage.burst(impact,'dust')
        }
        audio.impact(impact)
      }
      if(f.step===1||f.step===level.powerAfter){
        audio.blowing((level.power||f.step===level.powerAfter)&&editor.items.some(p=>p.kind==='fan'))
      }
    }
    if(f.step!==before){
      stage.sync(editor,f)
      if(Math.floor(f.step/4)!==Math.floor(before/4) || f.status!=='running')timer(f)
      if(!finished && level.goal && ((before<30 && f.step>=30) || (before<130 && f.step>=130))) snap=stage.snapshot()
      if(f.step>=pauseAt){
        pauseAt=Infinity;playState(true);timer(f)
      }else if(f.status!=='running'){
        playState(true)
        if(!finished)finish(f)
        else winPose(f)
      }
    }
  }
  rollLine(dt);rollActs(dt)
  if(settle)rollSettle(dt)
  else if(cutaway)rollCutaway(dt)
  stage.paint(dt,run?undefined:editor)
}
function rollCutaway(dt:number){
  if(!cutaway||!tape)return
  const s=cutaway.play.advance(dt)
  if(s.rolling)cutaway.band.show()
  stage.sync(editor,tape.at(s.step))
  stage.react(s.reaction)
  if(s.done)endCutaway(true)
}
// Ending the replay (its end, a skip, or leaving) puts the finished frame back. Only a real end or
// a skip brings the stamp on.
function endCutaway(reveal:boolean){
  settle=undefined
  if(!cutaway)return
  cutaway.band.remove();cutaway=undefined
  if(!reveal)return
  if(run){stage.sync(editor,run.frame());stage.react(1)}
  resultAt=performance.now()
}
skipOnInput(()=>!!cutaway,()=>endCutaway(true))
// The settle beat draws further frames of the won run (never recorded), then puts the win frame
// back for the replay, or brings the stamp on when there is no replay. A tap skips it too.
function rollSettle(dt:number){
  if(!settle)return
  const heard=settle.frames.length
  stage.sync(editor,settle.advance(dt))
  // The landing is heard as well as seen.
  for(const f of settle.frames.slice(heard))for(const impact of f.impacts)if(impact.sound==='thud'||impact.sound==='clack')audio.impact(impact)
  if(settle.done)endSettle()
}
function endSettle(){
  if(!settle)return
  settle=undefined
  if(run)stage.sync(editor,run.frame())
  if(!cutaway)resultAt=performance.now()
}
skipOnInput(()=>!!settle&&!cutaway,endSettle)
let newBest=false, worldDone=false
// Puzzles where the specific hint or the sketch was opened during this visit. Wins there count for two stars at most.
const sketched=new Set<string>()
// Misses on each puzzle during this visit: a first-steps miss card starts with the gentle hint.
const misses:Record<string,number>={}
// The closest tries on each puzzle during this visit, and what the miss card says about the last one.
const closest:Record<string,Tries>={}
let compared=''
// The cargo's path on the last try of each puzzle during this visit. The next run races it.
const lastTry:Record<string,Track>={}
// The won run proven to work with one part or joint fewer. Kept as the run itself, so no other build's card can say it.
let spared:Run|undefined
// Set when a run has just ended, so reopening the result card doesn't replay the star pop.
let celebrate=false
// Tries it took to win each daily, so a later share doesn't count runs made after the win.
const winTries:Record<string,number>={}
function finish(f:Frame){
  const ok=f.status==='success',id=stamp
  finished=true;audio.blowing(false)
  if(!ok&&!replay){misses[key]=(misses[key]||0)+1;action('hint').hidden=false}
  // Round twelve: a miss offers Tweak straight away, before the result card comes up.
  if(!ok&&!replay&&level.goal)relabel(action('reset'),'Tweak')
  timer(f)
  // Rasoi's painted bell uses switch physics. True bell goals already ring on impact.
  if(ok&&level.goal?.kind==='switch'&&level.goal.place==='bell')audio.play('bell')
  audio.play(ok?'win':'lose')
  newBest=false;worldDone=false;celebrate=true
  if(ok)el('toast').textContent=''
  if(ok&&!replay){
    endRematch()
    // The next misses are tries at a cheaper fix, so they compare with each other.
    delete closest[key]
    const hadRecord=!!book.best[key]
    const better=win(book,key,score(level,editor.build,sketched.has(key)),today,editor.build)
    newBest=better && hadRecord
    // The card's best line follows a new best on this same visit.
    if(better)refreshGoal()
    if(today&&!(key in winTries))winTries[key]=book.tries[key]||0
    worldDone=!hadRecord&&!today&&levels.filter(l=>l.world===level.world).every(l=>book.best[l.id])
    if(!book.muted)navigator.vibrate?.([30,50,70])
    persist()
    const won=run
    if(!level.tutorial)void hasSpare(level,editor.build,wind,createRun,()=>run!==won).then(found=>{
      if(!found)return
      spared=won
      const line=document.getElementById('spare')
      if(line)line.textContent=SPARE
    })
  }
  if(ok){stage.landed(f.poses[level.goal!.target].x);stage.race();stage.burst(level.goal!,'confetti')}
  const snapshot=snap||stage.snapshot()
  void import('./bill').then(m=>m.drawBill(level,editor.build,snapshot,ok)).then(file=>{
    if(stamp!==id||run?.frame()!==f)return
    bill=file
    const b=panel.querySelector<HTMLButtonElement>('[data-do=bill]')
    if(b) b.disabled=false
  }).catch(()=>toast('Could not print the bill.'))
  resultAt=performance.now()+(motion.matches?0:ok?1250:580)
  lastMiss=!ok&&tape?nearMiss(level,tape.all(),cargoName()):undefined
  // Here, not in results(): the card can be opened again, and each run counts once.
  compared=lastMiss&&!replay&&!level.tutorial?closestLine(closest,key,lastMiss.why,tape!.progress(level.goal!)):''
  if(ok&&tape&&actionReplayAllowed&&!motion.matches){
    const {from,to}=replayWindow(tape.earliest,tape.latest)
    if(to-from>=6){cutaway={play:new ActionReplay(from,to),band:actionBand(el('stage'),level.goal!.y<HEIGHT/2)};resultAt=Infinity}
  }
  if(ok&&outcome&&settleAllowed&&!motion.matches){settle=new SettleBeat(()=>outcome?.settle(),level.goal!,f);resultAt=Infinity}
  if(ok&&!cutaway)stage.react(1,true)
}
// Freeze the board on the frame nearMiss picked, with the cargo's ghost and the chalk note there.
function showMiss(m:NearMiss){
  missShown=true
  const cargo=level.fixtures.find(p=>p.id===level.goal?.target)
  if(!cargo||!tape)return
  seek(m.step)
  // The note keeps off the pieces and off the outlines that Tweak brings back.
  const outlines=guided(level)||stage.tracing?level.solutions.cheap.parts:[]
  stage.showMiss({kind:cargo.kind,pose:m.pose,flip:cargo.flip,world:level.world,note:m.note,avoid:[...editor.items.filter(p=>p!==cargo),...outlines]})
}
function popStars(n:number,animate:boolean){
  return `<span class="stars${animate?' pop':''}" role="img" aria-label="${n} of 3 stars">${[0,1,2].map(i=>`<b class="${i<n?'on':'off'}">${i<n?'★':'☆'}</b>`).join('')}</span>`
}
function cargoName(){
  const kind=level.fixtures.find(p=>p.id===level.goal?.target)?.kind
  return kind==='marble'?'marble':kind?PARTS[kind].name.toLowerCase():'cargo'
}
function progressLine(f:Frame){
  if(!level.goal||!tape||/tipped/.test(f.reason??''))return
  return missLine(tape.progress(level.goal),cargoName())
}
function results(f:Frame){
  const ok=f.status==='success', s=score(level,editor.build,!replay&&sketched.has(key))
  // Options can open the card before the celebration timer fires.
  if(!root.classList.contains('done'))afterBar(ok)
  const tries=book.tries[key]||0
  const highlight=!ok && level.goal?tape?.highlight(level.goal):undefined
  const held=highlight?.held
  // Joint advice names the fix, so the closest-try line gives way to it and the buttons stay in view.
  const cue=!ok&&!replay?jointAdvice(level,editor.build):undefined
  const miss=lastMiss?.line??(held&&level.goal?.holdSteps
    ? `Held for ${(Math.floor(held/6)/10).toFixed(1)} s. Aim for ${level.goal.holdSteps/60} s.`
    : progressLine(f)??f.reason?.replace(/^Chai tipped/,()=>PARTS[level.fixtures.find(p=>p.id===level.goal!.target)!.kind].name+' tipped'))
  // Round twelve: a first-steps miss says what happened, then the level's own hint (src/clues.ts), not a
  // generic push direction that may point away from the one answer.
  const said=level.tutorial?[lastMiss?.line.split(/(?<=[.!?])\s+/)[0],missHint(level,misses[key]||0)].filter(Boolean).join(' '):miss
  if(!ok&&lastMiss&&!missShown)showMiss(lastMiss)
  const review=highlight&&highlight.step>0?btn('miss','See miss','rewind'):btn('rewind','Review','rewind')
  const share=btn('share','Share link','link')
  const files=btn('bill','Bill PNG')+(canRecord?btn('clip','Save clip'):'')
  const tweak=btn('reset','Tweak','reset',!ok||today?'yellow':'')
  const picker=btn('levels','Levels','next',today?'':'green')
  let actions:string
  if(replay){
    actions=btn('reset','Replay','reset','yellow')+review+
      (replay==='watch'?btn('beat','Try to beat it','play','green'):'')+share+files
  }else if(!ok){
    actions=tweak+btn('retry-hint',today?'Guide':'Hint','bulb')+review
  }else if(today){
    actions=tweak+btn('daily-share','Share score','share','green')+picker
  }else{
    actions=(level===levels.at(-1)?picker:btn('next','Next','next','green'))+tweak+share
  }
  dialog('',`<div id="report">
    ${worldDone?`<p class="world-done">${level.world} complete! All ${levels.filter(l=>l.world===level.world).length} puzzles solved.</p>`:''}
    ${ok?popStars(s.stars,celebrate):''}
    <p>${newBest?'<strong>New best!</strong> ':''}₹${s.rupees} · ${s.count} ${s.count===1?'part':'parts'}</p>
    ${!ok?`<p>${said}</p>${compared&&!cue?`<p>${compared}</p>`:''}${replay?'':`<p class="free-runs">${FREE_MISS}</p>`}`:`<p>${winLine(s,bands(level).three,level.silly?PARTS[level.silly].name.toLowerCase():'',!!today,level.tutorial)}</p><p id="spare" role="status">${spared===run?SPARE:''}</p>`}
    ${cue?`<p>${cue.message}${cue.change?' Tweak → '+cue.action+'.':''}</p>`:''}
    ${ok&&today&&!replay&&book.rivals?.[key]?`<p class="rival">${rivalLine(s.rupees,book.rivals[key])}</p>`:''}
    ${ok&&today&&!replay?`<p>Daily streak · ${book.streak}</p><p class="kal">${tomorrow(dailies,today)}</p>`:''}
    </div><div class="actions">${actions}</div>
    ${replay?'':`<button class="show-more" data-do="result-more" aria-controls="extras" aria-expanded="false">More</button>
      <div class="actions" id="extras" hidden>${ok?review:''}${files}</div>`}`,'result')
  el('panel-title').innerHTML=`<span class="stamp ${ok?'won':'lost'}">${ok?'JUGAAD!':'TRY AGAIN'}</span>`
  el('report').prepend(speak(level,reaction(level,ok,tries)))
  // Enter or Space after a run should mean the next sensible step, not closing the box.
  ;(panel.querySelector<HTMLButtonElement>('[data-do=daily-share]')??panel.querySelector<HTMLButtonElement>('.actions button'))?.focus()
  if(ok&&celebrate)audio.stars(s.stars)
  celebrate=false
  panel.querySelector<HTMLButtonElement>('[data-do=bill]')!.disabled=!bill
}
function options(){
  const best=book.best[key]
  restorable=run||replay?undefined:book.winners[key]
  const power=powerNote(level)
  dialog(level.title,`<p>${level.task} ${level.goal?`${seconds(level.limit)} s${power?' · '+power:''}`:''}</p>
    ${best?`<p>Best ₹${best.rupees} · ${best.count} ${best.count===1?"part":"parts"} ${stars(best.stars)} ${best.badge?'✦ Pure Jugaad':''}</p>`:''}
    ${today?`<p>Daily streak · ${book.lastDaily>=today-1?book.streak:0}</p>`:''}
    ${level.goal&&!run&&!replay&&pathAllowed&&!book.pathOff?'<p>Dots show up to one second of cargo travel. They stop short of the goal. A short path can hide under the cargo.</p>':''}
    <div class="actions">${btn('help','How to play','help','yellow')}${!run&&!replay?btn('parts','Parts & joints'):''}${sound(book)}
    ${btn('share','Share link','share')}
    ${restorable?btn('restore',`Restore ${machineName(restorable,best)}`,'rewind','yellow'):''}
    ${matchMedia('(min-aspect-ratio:19/10) and (min-height:310px) and (max-height:540px)').matches?btn('tray-side',book.bottomTray?'Move tray right':'Move tray down'):''}
    ${level.goal&&!run&&!replay&&pathAllowed?btn('path',book.pathOff?'Show path preview':'Hide path preview','track'):''}
    ${!run&&!replay?btn('clear','Clear build','trash'):''}
    ${run && !level.goal && canRecord?btn('clip','Save clip'):''}
    ${keepButtons}
    ${btn('back','Leave level','back')}${btn('close','Resume','play','green')}</div>`)
}
function help(){
  dialog('How to play',`${level.goal?`<p><strong>${level.task}</strong> Look for the piece in the marigold ring and the green target. Tap the bulb for a first move.</p>`:''}
    <p>Hover over a part or press and hold it to learn what it does.${editor.slotted?'':' Drag it onto the stage to use it.'}</p>
    ${editor.slotted?SLOT_HELP:`${helpJoins(editor.kinds)}
    <p>Tab to a part and press Enter. Arrows move it, Shift makes small steps. R rotates, F flips, X selects the next piece. Space runs or resets.</p>
    <p>J picks an anchor. Use arrows and Enter to connect it. K cycles joints. Ctrl+Z undoes.</p>`}
    <p>${editor.part?PARTS[editor.part.kind].line:level.tutorial?'The cheapest working build earns three stars.':'The cheapest fix wins. Spend less and use fewer pieces to break ties.'}</p>
    <div class="actions">${btn('close','Got it','play','yellow')}</div>`)
}
async function shareText(daily=false) {
  const text=daily?rivalShare(dailyShare(today,editor.build,winTries[key]??book.tries[key],await encode(level,editor.build)),cost(editor.build),book.rivals?.[key])
    :site+'/'+(replay==='stale'||replay==='trimmed'?originalFragment:await encode(level,editor.build,wind))
  try {
    if(navigator.share) await navigator.share(daily?{text}:{url:text})
    else {
      await navigator.clipboard.writeText(text)
      panel.close()
      toast(daily?'Score copied':'Link copied')
    }
  } catch (err) {
    if((err as Error).name==='AbortError')return
    dialog('Copy to share','<p><textarea aria-label="Copy to share" readonly></textarea></p>')
    const input=panel.querySelector('textarea')!
    input.value=text;input.select()
  }
}
async function sendBill(){
  if(!bill)return
  const files=[bill]
  if(navigator.canShare?.({files})){
    try {await navigator.share({files});return} catch(err){if((err as Error).name==='AbortError') return}
  }
  download(bill)
}
function download(file:File){
  const a=document.createElement('a')
  a.download=file.name;a.href=URL.createObjectURL(file);a.click()
  window.setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
async function clip(){
  if(!run||recording||!canRecord)return
  const preview=createRun(level,editor.build,wind)
  const token=recording=new AbortController()
  panel.close()
  stage.fit()
  el('timer').textContent='Recording a replay…'
  try{
    const file=await recordClip(stage.canvas,steps=>{
      for(let i=0;i<steps && preview.frame().status==='running';i++)preview.step()
      const f=preview.frame()
      stage.sync(editor,f);stage.paint(0)
      return f
    },token.signal)
    if(file)download(file)
  }catch{toast('Clip recording is unavailable.')}
  finally{
    preview.free()
    if(!token.signal.aborted && run){
      recording=undefined;timer(tape?.view??run.frame());update()
      if(finished)results(run.frame())
    }
  }
}
async function handle(name:string){
  if(pending || (recording && name!=='reset' && name!=='back'))return
  audio.play('tap')
  // The specific hint and the sketch replace the free hint's pointer.
  if(name==='more-hint'||name==='sketch')hintArm.disarm()
  switch(name){
    case 'play':return wipe(()=>menu(true))
    case 'levels':return wipe(()=>menu(true))
    case 'result-more':{
      const extras=el('extras')
      extras.hidden=!extras.hidden
      panel.querySelector('.show-more')!.setAttribute('aria-expanded',String(!extras.hidden))
      if(!extras.hidden)extras.scrollIntoView({block:'nearest'})
      return
    }
    case 'daily':return wipe(()=>openLevel(dailyFor(dailies,dayNumber())))
    case 'sandbox':return wipe(()=>openLevel(sandbox))
    case 'next':return wipe(()=>{
      const next=levels[levels.indexOf(level)+1]
      if(next)return openLevel(next)
      menu(true)
    })
    case 'back':return wipe(()=>menu(!picking && showing && levels.includes(level) && !replay))
    case 'close':panel.close();return
    case 'reload':
      // Offline, a reload would swap the game for the browser's own error page.
      if(!navigator.onLine){panel.querySelector('p')!.textContent='You’re still offline. Check your connection, then try again.';return}
      // The level goes along in the history entry, which a reload keeps, so it opens by itself.
      history.replaceState(level.id,'');location.reload();return
    case 'help':help();return
    case 'about':dialog('About Jugaad',`<p>Jugaad means finding a clever fix with whatever you have to hand. It might be a bit of string, a spare wheel and an idea that makes the neighbours stop to watch.</p><p>By Kishan · made with GPT-6.3 Astra in Codex.</p><p>Paper art and sound made in code with PixiJS, Rapier 2D and Web Audio.</p><p>Progress stays in this browser. Options in any puzzle can save it to a file. Cloudflare Web Analytics measures visits without setting cookies.</p><p><a href="/licenses.txt" target="_blank" rel="noopener">Software licences</a> · <a href="https://github.com/Kishanr7/jugaad/issues" target="_blank" rel="noopener noreferrer">Leave feedback on GitHub</a></p>`);return
    case 'sound':
      book.muted=!book.muted;audio.mute(book.muted);persist()
      for(const b of document.querySelectorAll('[data-do=sound]'))b.outerHTML=sound(book)
      return
    case 'menu':if(run&&finished)results(run.frame());else options();return
    case 'result':if(run&&finished)results(run.frame());return
    case 'share':return shareText()
    case 'daily-share':return shareText(true)
    case 'bill':return sendBill()
    case 'save-progress':return saveProgress(book,download)
    case 'load-progress':{
      const input=el('progress-file') as HTMLInputElement
      // Emptied first, or choosing the same file again after Cancel would do nothing.
      input.value='';input.click();return
    }
    case 'add-progress':{
      const said=await addPicked(book)
      if(!said)return
      audio.mute(book.muted)
      // The level picker shows the new stars at once.
      return wipe(()=>{menu(true);toast(said)})
    }
    case 'clip':return clip()
    case 'fit':stage.fit();update();return
    case 'track':
      if(stage.tracking)stage.fit()
      else stage.follow(pause)
      update();return
    case 'path':
      book.pathOff=!book.pathOff;persist();panel.close()
      lastCue=''
      toast(book.pathOff?'Path preview off':'Path preview on')
      update();return
    case 'tray-side':
      book.bottomTray=!book.bottomTray
      root.classList.toggle('bottom',book.bottomTray)
      persist();panel.close();stage.resize();update();return
    case 'reset':reset();return
    case 'retry-hint':case 'hint':
      if(showing&&level.goal&&!replay&&(!run||run.frame().status==='failure')){
        if(run)reset()
        lineDone=true
        // A first-steps miss card has already given the first hint, so Hint opens on the next one.
        if(level.tutorial&&misses[key]){hint(level,'more-hint',stage.tracing);return}
        hint(level,'hint',stage.tracing)
        // Only the free first hint of a campaign puzzle points at the board. It is not the sketch: no star cap.
        if(levels.includes(level))hintArm.arm(level.id)
      }
      return
    case 'miss':{
      if(!level.goal||!tape||!finished)return
      // The near miss the board froze on, when there is one; otherwise the closest the cargo came.
      const moment=lastMiss?.step??tape.highlight(level.goal).step
      panel.close();rate(true);seek(moment-75,false)
      pauseAt=moment+30
      return
    }
    case 'rewind':panel.close();seek(0,false);return
    case 'pause':
      if(tape?.view.status!=='running')seek(0,false)
      else {playState(!pause);if(tape)timer(tape.view)}
      return
    case 'speed':rate(!slow);return
    case 'joins':joinsGuide(level);return
    case 'run':if(replay)replayMenu();else await chalo();return
    case 'watch':await chalo();return
    case 'beat':
      panel.close()
      return openLevel(level,isDaily(level)?undefined:editor.build,undefined,wind)
    case 'load-best':
      // Round thirteen: the button stays on the bar after a miss, so it puts the board back first.
      if(showing&&!replay&&run&&run.frame().status==='failure')reset()
      break
  }
  if(name.startsWith('level-')){
    const pick=levels.find(l=>l.id===name.slice(6))
    if(pick&&unlocked(book,pick.id))return wipe(()=>openLevel(pick))
    if(pick)toast(action(name).title)
    return
  }
  if(!showing||run||replay)return
  if(name.startsWith('toy-')){
    const b=loadToy(name.slice(4))
    if(b && !level.goal && editor.commit(b)){
      editor.selected='';stage.fit();panel.close()
      if(wind)toast('Wind is on. Turn it off for the original trick.')
      update('edit')
    }
    return
  }
  switch(name){
    case 'adjust-joint':{
      if(editor.draft||editor.start)return
      const cue=jointAdvice(level,editor.build)
      if(!cue?.change||!editor.commit(cue.change))return
      editor.selected=''
      stage.canvas.focus({preventScroll:true})
      toast(cue.confirmation)
      break
    }
    case 'ideas':workshop();return
    case 'more-hint':case 'sketch':
      if(level.goal&&!today)sketched.add(key)
      updatePrice(level,editor.previewCost(),sketched.has(key),priced())
      if(level.goal)hint(level,name,stage.tracing,name==='sketch'?stage.sketchBoard(editor):undefined)
      return
    case 'trace':
      if(!levels.includes(level))return
      stage.setPlan(level,stage.tracing?undefined:sketch(level))
      el('tracing').hidden=!stage.tracing
      panel.close();update();return
    case 'parts':partsGuide(level);return
    case 'wind':stage.wind=wind=book.wind=!wind;persist();update();toast(wind?'Wind blowing right':'Wind off');return
    case 'rain':stage.rain=book.rain=!stage.rain;persist();update();return
    case 'rotate':case 'rotate-back':return // handled by the drag handle
    case 'flip':case 'delete':editor.modify(name);break
    case 'undo':case 'redo':editor.undo(name==='redo');break
    case 'restore':
      if(!restorable || !editor.commit(structuredClone(restorable)))return
      editor.selected='';stage.fit();stage.setTrace([]);panel.close();endRematch();break
    case 'load-best':
      // The machine the button names and the ghost shows, even if another tab has saved a better one.
      if(!again?.winner || !editor.commit(structuredClone(again.winner)))return
      editor.selected='';stage.fit();endRematch();break
    case 'clear':editor.selected='';editor.commit(empty());panel.close();break
    default:return
  }
  update('edit')
}

window.addEventListener('pointerdown',()=>audio.unlock(),{capture:true})
// While physics loads the editor is live. Cancel the clip and let this same input reach the editor.
window.addEventListener('pointerdown',()=>{if(introPending)endIntro(true)},{capture:true})
window.addEventListener('keydown',ev=>{
  if(!introPending||ev.ctrlKey||ev.metaKey||ev.altKey||['Shift','Control','Alt','Meta'].includes(ev.key))return
  endIntro(true)
},{capture:true})
motion.addEventListener('change',ev=>{if(ev.matches)endIntro(true)})
// Any tap skips the clip. A tap on the board only skips, so it neither starts a drag nor hides the
// goal card that follows; a tap anywhere else carries on as usual, so a part can be dragged at once.
window.addEventListener('pointerdown',ev=>{
  if(!intro)return
  const board=(ev.target as Element|null)?.closest?.('#stage')
  endIntro(true)
  if(board)ev.stopPropagation()
},{capture:true})
window.addEventListener('keydown',ev=>{
  if(!intro)return
  // Browser shortcuts (reload, new tab) and bare modifier keys pass straight through.
  if(ev.ctrlKey||ev.metaKey||ev.altKey||['Shift','Control','Alt','Meta'].includes(ev.key))return
  endIntro(true)
  // Tab still moves focus. Any other key only skips, so Space doesn't also start an empty run.
  if(ev.key!=='Tab'){ev.preventDefault();ev.stopPropagation()}
},{capture:true})
window.addEventListener('wheel',()=>endIntro(true),{capture:true,passive:true})
// Any input ends the first-use demo and the hint's pointer at once. They never block the input itself.
window.addEventListener('pointerdown',()=>quietTeach(),{capture:true,passive:true})
window.addEventListener('wheel',()=>quietTeach(),{capture:true,passive:true})
window.addEventListener('keydown',ev=>{if(!['Shift','Control','Alt','Meta'].includes(ev.key))quietTeach()},{capture:true,passive:true})
window.addEventListener('keydown',ev=>{
  audio.unlock()
  if(ev.defaultPrevented||ev.target instanceof HTMLElement&&ev.target.matches('button,input,select,textarea,a[href],[contenteditable]'))return
  if(ev.code==='Space'&&showing&&!panel.open&&!ev.repeat){
    ev.preventDefault()
    void handle(run?'reset':'run')
  }
})
el('progress-file').addEventListener('change',ev=>{
  const file=(ev.target as HTMLInputElement).files?.[0]
  if(file)void readPicked(book,file)
})
document.addEventListener('click',ev=>{
  const b=(ev.target as HTMLElement).closest<HTMLElement>('[data-do]')
  if(b) void handle(b.dataset.do!)
})
window.addEventListener('resize',()=>{
  if(!showing)return
  stage.resize();update()
  document.getElementById('start-line')?.remove()
  const card=document.getElementById('goal-card')
  if(card&&!card.hidden)placeGoalCard(card)
})
async function shared(){
  if(!location.hash.startsWith('#c='))return
  try {
    const fragment=location.hash
    const data=await decode(fragment,all,sandbox)
    if(location.hash!==fragment)return
    originalFragment=fragment
    await openLevel(data.level,data.build,data.stale?'stale':data.trimmed?'trimmed':'watch',data.wind)
    // Round thirteen: a friend's link to today's daily keeps their price to beat, once it is proven to win.
    // The check runs in short idle slices while the replay plays; once kept, the goal card of the
    // same daily shows the price if the player is building on it by then.
    const day=key
    if(!data.stale&&!data.trimmed&&today)void befriend(book,key,data.level,data.build,!!data.wind,createRun,initPhysics).then(kept=>{
      if(!kept)return
      persist()
      if(key===day&&!replay&&showing)refreshGoal()
    },()=>{})
  } catch {toast('This shared build cannot be opened.')}
}
window.addEventListener('hashchange',()=>void shared())
home(book)
requestAnimationFrame(frame)
void shared()
const retry=all.find(l=>l.id===history.state)
if(retry){
  history.replaceState(null,'')
  if(!location.hash)void openLevel(retry)
}

if(import.meta.hot){
  // A live art or code update should put the player back at their workbench.
  const saved=sessionStorage.getItem('dev:bench')
  sessionStorage.removeItem('dev:bench')
  const resume=all.find(l=>l.id===saved)
  if(!location.hash && resume) void openLevel(resume)
  else if(!location.hash && saved==='levels')menu(true)
  import.meta.hot.on('vite:beforeFullReload',()=>{
    if(!replay)sessionStorage.setItem('dev:bench',showing?level.id:picking?'levels':'')
  })
}

const hashes=async()=>{await initPhysics();return (await import('./sim/golden')).checkHashes()}
if(import.meta.env.MODE==='e2e'){
  Object.assign(window,{qa:{
    hashes,
    load:async(id:string,solution?:'obvious'|'cheap')=>{
      panel.close()
      const l=all.find(l=>l.id===id)!
      await openLevel(l,solution?l.solutions[solution]:empty())
      await initPhysics()
      stage.paint(0)
    },
    at:(steps:number)=>{
      stop();pause=true
      run=createRun(level,editor.build,wind)
      for(let i=0;i<steps;i++)run.step()
      root.classList.add('running')
      timer(run.frame());update();stage.paint(0)
      return run.frame().status
    },
    current:()=>editor.build,
    // Round twelve: open a level that is not in the game's lists (a slot test board), and read the build.
    open:async(l:Level,solution?:'obvious'|'cheap')=>{
      panel.close()
      await openLevel(l,solution?l.solutions[solution]:empty())
      await initPhysics()
      stage.paint(0)
    },
    // Round ten: the look ahead as the board last drew it, and computed now for this build.
    path:()=>look.drawn,
    pathNow:async()=>{await initPhysics();const p=previewPath(level,editor.build,createRun,wind);return {...p,dots:marks(p)}},
    pointing:()=>({ring:stage.ringing,pulse:!!root.querySelector('#tray .hint-pulse')}),
    focus:()=>hintFocus(level),
    demoSeen:(kind:string)=>firstUse.has(kind),
    partsMet:()=>[...book.partsMet??[]],
    book:()=>({pathOff:!!book.pathOff,tries:book.tries[key]??0,best:book.best[key]??null}),
    intro:()=>!!intro,
    quiet:()=>stage.quiet,
    link:()=>encode(level,editor.build,wind),
    // Round eleven: the near-miss note on the board, the win replay and the destination's reaction.
    miss:()=>stage.missing,
    cutaway:()=>!!cutaway,
    // Round thirteen: the force overlay as drawn, the settle beat and the display speed.
    forces:()=>stage.forcesDrawn,
    settling:()=>!!settle,
    rate:()=>slowMo.rate,
    reacting:()=>stage.reacting??null,
    // Round thirteen: the best's ghost on a clean solved board, and the friend prices kept.
    ghost:()=>stage.ghosting,
    // The last try's cargo as the board draws it during a run.
    race:()=>stage.raced,
    labels:()=>slotLabels?.(),
    rivals:()=>structuredClone(book.rivals??{})
  }})
}else{
  Object.defineProperty(window,'qa',{value:Object.freeze({hashes})})
}
