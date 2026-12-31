import { partArt } from './art'
import type { Editor } from './editor'
import type { Stage } from './stage'
import { inspector } from './inspect'
import { PARTS } from './parts'
import { verbFor } from './verbs'
import { drawAim } from './fx/aim'
import { accepting, empty, joinChips, labelSpots, movable, nearest, place, slotAt, slotLabel, slotOf, slotPart, spotDots, spotShape, tapKind, tapChoices, type LabelAsk, type Refusal, type SpotShape } from './slots'
import type { Build, Kind, Part, Point, Slot } from './types'
import './slots.css'

// Round twelve: how a level with slots is played. The board shows every empty slot as a dashed
// outline of its part at real size and pose, with a small label. Holding a tray part marks the
// slots that take it; letting go near one (or tapping it) snaps the part in with a short ease and
// makes its joints. Tapping a filled slot empties it. There is no free placement, turning,
// flipping or joining here: the editor refuses them in slot levels too (src/editor.ts).
// Everything goes through Editor.commit, so undo, saves, links and replays are unchanged.

export const SNAP_MS = 140
const ink = '#392315', cream = '#fff0c8', teal = '#07796f', gold = '#ffb22e', hingeTeal = '#58dbca'
const HELD = '_held'
type Change = 'edit' | 'view' | 'drop'
type Press = {
  id: number; down: Point; touch: boolean; moving: boolean
  kind?: Kind; tray?: HTMLElement; from?: string; slot?: string; fresh?: boolean
  scroll?: { vertical: boolean; from: number }
}
const coord = (ev: PointerEvent) => ({ x: ev.clientX, y: ev.clientY })
const ease = (t: number) => 1 - (1 - t) ** 3
const refusal = (r: Refusal, kind: Kind, s?: Slot) =>
  r === 'wrong part' && s ? (s.kinds.length === 1 ? `That spot takes a ${PARTS[s.kinds[0]].name.toLowerCase()}` : 'That spot takes another part') : r === 'no slot' ? 'Put parts on the dashed spots.' : r

/** What a player can do on a slot board, in the words of How to play. */
export const SLOT_HELP = `<p>Drag a part from the tray onto a dashed spot, or tap the part and then a spot. It snaps in and joins itself.</p>
    <p>Tap a part on the board to take it off. Chalo! is free: run it as often as you like.</p>
    <p>Tab to a part and press Enter. Arrows or Tab pick a spot, Enter puts it there, Esc cancels. X picks a placed part, Delete takes it off. Space runs or resets. Ctrl+Z undoes.</p>`

export function slotControls(e: Editor, stage: Stage, change: (what: Change) => void, playing: () => boolean, signal: AbortSignal) {
  const l = e.level
  const root = document.querySelector<HTMLElement>('#root')!
  const tray = document.getElementById('tray')!
  const host = document.getElementById('stage')!
  root.classList.add('slotted')
  const layer = document.createElement('div')
  layer.className = 'slot-layer'
  layer.innerHTML = '<canvas></canvas>'
  host.append(layer)
  signal.addEventListener('abort', () => { layer.remove(); root.classList.remove('slotted') })
  const cv = layer.querySelector('canvas')!, c = cv.getContext('2d')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const active = () => !playing() && !document.querySelector('dialog[open]') && !root.classList.contains('intro')
  const info = inspector(e, stage, signal, active)
  const toast = (text: string) => e.notify(text)
  let press: Press | undefined
  let choosing: { kind: Kind; list: Slot[]; index: number } | undefined
  let target: Slot | undefined
  let held: Slot[] = []
  let cursor = ''
  // The spot a tap on the tray has just filled. The help says to tap the spot next, so the next press there keeps the part.
  let fresh = ''
  let easing = 0
  // The snap under way, so Chalo! (Space or a press) can land it at once instead of losing it.
  let landing: { next: Build; id: string } | undefined
  let dirty = true
  const notify = (what: Change = 'view') => { change(what); dirty = true }
  const focus = () => stage.canvas.focus({ preventScroll: true })

  function cancel() {
    if (easing) { cancelAnimationFrame(easing); easing = 0; landing = undefined }
    press = undefined; choosing = undefined; target = undefined; held = []
    e.cancel(); notify()
  }
  // Show the held part under the pointer. Near a spot that takes it, it turns to that spot's pose
  // (so its real size, facing and arrow show) and the spot is marked; letting go eases it in.
  function float(kind: Kind, at: Point, from?: string) {
    const base = from ? empty(l, e.build, from) : e.build
    held = accepting(l, base, kind)
    target = nearest(held, at, kind, stage.factor)
    if (target && typeof place(l, base, target.id, kind) === 'string') target = undefined
    const x = Math.round(at.x), y = Math.round(at.y)
    const part: Part = target ? { ...slotPart(target, kind), x, y } : { id: from ?? HELD, kind, x, y, rot: 0 }
    // Over a filled spot the held part stands in for the one it would replace.
    const rest = empty(l, base, part.id)
    e.showPreview({ parts: [...rest.parts, part], joints: rest.joints }, part.id)
  }
  function commit(next: Build, id: string, what: Change) {
    e.cancel()
    if (!e.commit(next)) { notify(); return false }
    e.selected = what === 'drop' ? id : ''
    notify(what)
    e.selected = ''
    dirty = true
    return true
  }
  // Snap a part into a slot. The part eases from where it was let go; reduced motion places it at once.
  function settle(kind: Kind, s: Slot, base: Build, start?: Point) {
    choosing = undefined; held = []; target = undefined; cursor = ''
    const next = place(l, base, s.id, kind)
    if (typeof next === 'string') { toast(refusal(next, kind, s)); e.cancel(); notify(); return }
    const far = start && Math.hypot(start.x - s.x, start.y - s.y) > 2
    if (reduced.matches || !far) { commit(next, s.id, 'drop'); return }
    const began = performance.now()
    landing = { next, id: s.id }
    const tick = (now: number) => {
      if (signal.aborted) return
      const t = Math.min(1, (now - began) / SNAP_MS), k = ease(t)
      const pose = { x: start!.x + (s.x - start!.x) * k, y: start!.y + (s.y - start!.y) * k }
      if (t >= 1) { land(); return }
      // The joints appear with the part in place, not stretched along the way.
      e.showPreview({ parts: next.parts.map(p => p.id === s.id ? { ...p, ...pose } : p), joints: base.joints }, s.id)
      notify()
      easing = requestAnimationFrame(tick)
    }
    easing = requestAnimationFrame(tick)
  }
  // Finish a snap at once: the part lands in its slot and its joints are made.
  function land() {
    if (easing) cancelAnimationFrame(easing)
    easing = 0
    const done = landing
    landing = undefined
    if (done) commit(done.next, done.id, 'drop')
  }
  const takeOff = (id: string) => { cursor = ''; commit(empty(l, e.build, id), id, 'edit') }
  const why = (kind: Kind) => e.canAdd(kind) || `No spot here takes the ${PARTS[kind].name.toLowerCase()}`
  // The tray card's centre on the board, where a tapped part flies in from.
  const fromCard = (card?: HTMLElement | null) => {
    const r = card?.getBoundingClientRect()
    return r ? stage.point({ x: r.left + r.width / 2, y: r.top + r.height / 2 }) : undefined
  }
  const card = (kind: Kind) => tray.querySelector<HTMLElement>(`[data-kind="${kind}"]`)
  // Every one of this kind is already on the board: say how to move it, not just "Out of stock".
  function elsewhere(kind: Kind) {
    const spots = (l.slots ?? []).filter(s => movable(l, e.build, s.id, kind))
    const name = PARTS[kind].name.toLowerCase()
    return spots.length ? `The ${name} is on the board. Tap ${spots.length === 1 ? 'the other spot' : 'another spot'} to move it there.` : undefined
  }
  function choose(kind: Kind, card?: HTMLElement | null, keyboard = false) {
    const list = accepting(l, e.build, kind)
    if (!list.length) { cancel(); toast(elsewhere(kind) ?? why(kind)); return }
    if (list.length === 1 && !keyboard) { settle(kind, list[0], e.build, fromCard(card)); fresh = list[0].id; return }
    e.cancel()
    choosing = { kind, list, index: 0 }; cursor = ''
    toast(keyboard ? 'Arrows pick a spot. Enter puts it there.' : `Tap a spot for the ${PARTS[kind].name.toLowerCase()}`)
    notify()
  }
  root.addEventListener('pointerdown', ev => {
    info.hide()
    // A press during a snap (on Chalo! or anywhere) lands the part first.
    if (easing) land()
    const kept = fresh
    fresh = ''
    if (ev.button !== 0) return
    const t = ev.target as HTMLElement
    const card = t.closest<HTMLElement>('[data-kind]')
    if (!card && t !== stage.canvas) return
    if (!active()) return
    const touch = ev.pointerType === 'touch'
    press = { id: ev.pointerId, down: coord(ev), touch, moving: false }
    t.setPointerCapture(ev.pointerId)
    // A long press on a tray card or a part shows what it does, as on every board.
    if (touch) info.inspect(ev, true)
    if (card) { press.tray = card; press.kind = card.dataset.kind as Kind; return }
    focus()
    const s = slotAt(l, e.build, stage.point(coord(ev)), (touch ? 16 : 6) / Math.max(stage.factor, .1))
    if (s) {
      press.slot = s.id
      const filled = e.build.parts.find(p => p.id === s.id)
      if (filled) { press.from = s.id; press.kind = filled.kind; press.fresh = s.id === kept }
    }
  }, { signal })
  root.addEventListener('pointermove', ev => {
    if (!press || ev.pointerId !== press.id) {
      if (ev.pointerType === 'mouse' && !ev.buttons && !press) info.inspect(ev)
      return
    }
    const p = coord(ev)
    if (!press.moving && Math.hypot(p.x - press.down.x, p.y - press.down.y) < (press.touch ? 5 : 3)) return
    info.hide()
    // A swipe along the tray scrolls it, as on every other board.
    if (!press.moving && press.tray && press.touch) {
      const x = Math.abs(p.x - press.down.x), y = Math.abs(p.y - press.down.y)
      const vertical = tray.scrollHeight > tray.clientHeight + 1
      if (vertical ? y > 1.6 * x : tray.scrollWidth > tray.clientWidth && x > 2.5 * y)
        press.scroll = { vertical, from: vertical ? tray.scrollTop : tray.scrollLeft }
    }
    if (press.scroll) {
      press.moving = true
      if (press.scroll.vertical) tray.scrollTop = press.scroll.from + press.down.y - p.y
      else tray.scrollLeft = press.scroll.from + press.down.x - p.x
      return
    }
    if (!press.kind || !active()) return
    if (!press.moving && press.tray && e.canAdd(press.kind)) { toast(e.canAdd(press.kind)); press = undefined; return }
    press.moving = true; choosing = undefined; cursor = ''
    float(press.kind, stage.point(p), press.from)
    notify()
  }, { signal })
  root.addEventListener('pointerup', ev => {
    const d = press
    if (!d || ev.pointerId !== d.id) return
    press = undefined
    if (info.consumed() || d.scroll) return
    if (!active()) { cancel(); return }
    const w = stage.point(coord(ev))
    if (d.moving && d.kind) {
      const base = d.from ? empty(l, e.build, d.from) : e.build
      const to = target
      if (to && to.id !== d.from) settle(d.kind, to, base, e.draft ? { x: e.draft.x, y: e.draft.y } : w)
      else if (to) cancel()
      // Let go off every spot: a tray part goes back, a placed part comes off.
      else if (d.from) { e.cancel(); takeOff(d.from) }
      else { cancel(); toast('Drop it on a dashed spot') }
      return
    }
    if (d.tray && d.kind) { choose(d.kind, d.tray); return }
    if (d.slot) {
      const s = slotOf(l, d.slot)!
      if (choosing && choosing.list.includes(s)) { settle(choosing.kind, s, e.build, fromCard(card(choosing.kind))); return }
      if (d.fresh) { toast('It’s in place. Tap it again to take it off.'); return }
      if (d.from) { choosing = undefined; takeOff(d.from); return }
      const kind = tapKind(l, e.build, s.id)
      if (kind) { settle(kind, s, e.build, fromCard(card(kind))); return }
      if (tapChoices(l, e.build, s.id).length > 1) { toast('Pick a part in the tray, then tap this spot'); return }
      // The tray is out of what this spot takes because it sits in another spot: move it here.
      for (const k of s.kinds) {
        const from = movable(l, e.build, s.id, k)
        if (!from) continue
        const old = slotOf(l, from)!
        settle(k, s, empty(l, e.build, from), { x: old.x, y: old.y })
        return
      }
      toast(why(s.kinds[0]))
      return
    }
    if (choosing || cursor) cancel()
  }, { signal })
  root.addEventListener('pointercancel', ev => { info.hide(); if (press?.id === ev.pointerId) cancel() }, { signal })
  window.addEventListener('blur', () => { if (press) cancel() }, { signal })
  // Enter or Space on a tray card: pick a spot with the keyboard.
  root.addEventListener('click', ev => {
    if (!active() || ev.detail !== 0) return
    const card = (ev.target as HTMLElement).closest<HTMLElement>('[data-kind]')
    if (!card) return
    choose(card.dataset.kind as Kind, card, true)
    if (choosing) focus()
  }, { signal })
  // Space runs the board (src/main.ts). A snap still easing in lands first, so the run has the part.
  window.addEventListener('keydown', ev => { fresh = ''; if (easing && ev.key === ' ') land() }, { signal, capture: true })
  window.addEventListener('keydown', ev => {
    if (!active() || ev.altKey) return
    const key = ev.key
    if (ev.ctrlKey || ev.metaKey) {
      // Ctrl+Z undoes and Ctrl+Y (or Ctrl+Shift+Z) redoes, as on every board.
      const k = key.toLowerCase()
      if ((k !== 'z' && k !== 'y') || easing || ev.target instanceof HTMLElement && ev.target.matches('input,textarea,[contenteditable]')) return
      choosing = undefined; cursor = ''
      e.undo(k === 'y' || ev.shiftKey)
      ev.preventDefault(); notify('edit')
      return
    }
    if (choosing) {
      const n = choosing.list.length
      if (key === 'Escape') cancel()
      else if (key === 'Enter') settle(choosing.kind, choosing.list[choosing.index], e.build, fromCard(card(choosing.kind)))
      else if (key === 'ArrowRight' || key === 'ArrowDown' || key === 'Tab' && !ev.shiftKey) choosing.index = (choosing.index + 1) % n
      else if (key === 'ArrowLeft' || key === 'ArrowUp' || key === 'Tab') choosing.index = (choosing.index + n - 1) % n
      else return
      ev.preventDefault(); ev.stopPropagation(); dirty = true
      return
    }
    if (document.activeElement !== stage.canvas) return
    const filled = (l.slots ?? []).filter(s => e.build.parts.some(p => p.id === s.id))
    if (key === 'x' || key === 'X') {
      if (!filled.length) return
      cursor = filled[(filled.findIndex(s => s.id === cursor) + 1) % filled.length].id
    } else if ((key === 'Delete' || key === 'Backspace' || key === 'Enter') && cursor) takeOff(cursor)
    else if (key === 'Escape' && cursor) cursor = ''
    else return
    ev.preventDefault(); dirty = true
  }, { signal })

  // The overlay: dashed outlines, labels, join marks, the chosen spot and the held part's arrow.
  let seen = '', lastBuild: Build | undefined, lastDraft: Part | undefined
  function draw() {
    if (signal.aborted) return
    requestAnimationFrame(draw)
    const b = stage.bounds, show = active() || !!easing
    const state = [b.width, b.height, b.left, b.top, stage.zoom, stage.offset.x, stage.offset.y, show, devicePixelRatio].join('/')
    if (!dirty && state === seen && e.build === lastBuild && e.draft === lastDraft) return
    dirty = false; seen = state; lastBuild = e.build; lastDraft = e.draft
    const dpr = Math.min(devicePixelRatio, 2), w = Math.round(b.width * dpr), h = Math.round(b.height * dpr)
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, b.width, b.height)
    if (!show) return
    const z = stage.factor
    const pos = (p: Point) => { const s = stage.screen(p); return { x: s.x - b.left, y: s.y - b.top } }
    const holding = choosing?.kind ?? (e.draft ? e.draft.kind : undefined)
    const marked = choosing?.list ?? held
    const hot = choosing ? choosing.list[choosing.index] : target
    const labels: Label[] = []
    // The arrow goes under the spots' labels, so a balloon's never crosses "Let go to snap".
    if (e.draft) drawAim(c, e.draft, l, pos, z)
    for (const s of l.slots ?? []) {
      const filled = e.build.parts.find(p => p.id === s.id)
      if (filled && s !== hot) {
        // A filled spot that would swap its part for the held one is marked too, round the part it holds.
        if (cursor === s.id || marked.includes(s)) outline(s, spotShape(l, s, filled.kind), pos, z, 'cursor')
        // Round thirteen: the join word shows once a part sits in the spot, never on an empty one.
        for (const j of joinChips(l, e.build, s)) word(pos(j), j.word, z)
        continue
      }
      // The part a slot shows while a matching part is held is that part, at its real size. Empty,
      // a spot for one kind shows that part; a spot for several shows a neutral box (src/slots.ts).
      const shape = spotShape(l, s, holding)
      outline(s, shape, pos, z, s === hot ? 'hot' : marked.includes(s) ? 'open' : holding ? 'dim' : 'idle')
      for (const j of spotDots(l, s, holding)) mark(pos(j), j.kind === 'hinge' ? hingeTeal : gold, z)
      labels.push(label(s, pos, z, s === hot))
    }
    drawLabels(labels, pos, z)
  }
  type Look = 'idle' | 'dim' | 'open' | 'hot' | 'cursor'
  function outline(s: Slot, shape: SpotShape, pos: (p: Point) => Point, z: number, look: Look) {
    const { w, h, kind } = shape, at = pos(s)
    c.save()
    c.translate(at.x, at.y); c.rotate(s.rot * Math.PI / 12); c.scale(s.flip ? -z : z, z)
    if (look !== 'cursor') {
      c.globalAlpha = look === 'hot' ? .55 : look === 'open' ? .38 : look === 'dim' ? .12 : .24
      if (kind) c.drawImage(partArt(kind, 0, false, l.world), -w / 2 - 10, -h / 2 - 10, w + 20, h + 20)
      // A neutral box: a faint cream fill and no picture, so it reads as a spot and not as a part.
      else { c.fillStyle = cream; c.beginPath(); c.roundRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 10); c.fill() }
      c.globalAlpha = look === 'dim' ? .45 : 1
    }
    const edge = () => { c.beginPath(); c.roundRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, kind ? 7 : 10) }
    edge(); c.lineWidth = 6 / z; c.strokeStyle = cream; c.stroke()
    edge(); c.lineWidth = (look === 'hot' || look === 'cursor' ? 3.5 : look === 'open' ? 3 : 2) / z
    c.strokeStyle = look === 'open' || look === 'hot' || look === 'cursor' ? teal : ink
    if (look !== 'hot' && look !== 'cursor') c.setLineDash([9 / z, 6 / z])
    c.stroke(); c.setLineDash([])
    c.restore()
  }
  function mark(p: Point, colour: string, z: number) {
    const r = Math.max(4, 6 * Math.min(1.4, z))
    c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2)
    c.fillStyle = colour; c.fill(); c.lineWidth = 2; c.strokeStyle = ink; c.stroke()
  }
  // The tiny word beside a join mark ("turns", "tied", "fixed"), in a cream chip so it reads on any art.
  function word(p: Point, text: string, z: number) {
    const size = Math.round(Math.max(10, Math.min(12, 11 * z))), r = Math.max(4, 6 * Math.min(1.4, z))
    c.font = `800 ${size}px system-ui`
    const tw = c.measureText(text).width + 8, th = size + 4, x = p.x + r + 3, y = p.y - th / 2
    c.fillStyle = cream; c.beginPath(); c.roundRect(x, y, tw, th, 4); c.fill()
    c.lineWidth = 1; c.strokeStyle = ink; c.stroke()
    c.fillStyle = ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, x + 4, y + th / 2 + .5)
  }
  // A fixture's box on the screen, for keeping a label off it.
  const boxes = (pos: (p: Point) => Point, z: number) => l.fixtures.map(f => {
    const { w, h } = PARTS[f.kind], a = f.rot * Math.PI / 12, at = pos(f)
    const hw = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h) / 2 * z, hh = (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * h) / 2 * z
    return { l: at.x - hw, r: at.x + hw, t: at.y - hh, b: at.y + hh }
  })
  type Label = { text: string; hot: boolean; size: number; ask: LabelAsk }
  // A spot's label, measured: it clears the biggest part the spot takes, so a best's ghost or a
  // held part there never sits under it.
  function label(s: Slot, pos: (p: Point) => Point, z: number, hot: boolean): Label {
    const text = hot && !choosing ? 'Let go to snap' : slotLabel(s, k => verbFor(k, l), l.stock)
    const a = s.rot * Math.PI / 12, sin = Math.abs(Math.sin(a)), cos = Math.abs(Math.cos(a))
    const w = Math.max(...s.kinds.map(k => cos * PARTS[k].w + sin * PARTS[k].h)), h = Math.max(...s.kinds.map(k => sin * PARTS[k].w + cos * PARTS[k].h))
    const size = Math.round(Math.max(12, Math.min(15, 13 * z)))
    c.font = `800 ${size}px system-ui`
    return { text, hot, size, ask: { at: pos(s), half: { w: w / 2 * z, h: h / 2 * z }, size: { w: c.measureText(text).width + 14, h: size + 9 } } }
  }
  function drawLabels(labels: Label[], pos: (p: Point) => Point, z: number) {
    const spots = labelSpots(labels.map(t => t.ask), { w: stage.bounds.width, h: stage.bounds.height }, boxes(pos, z))
    labels.forEach(({ text, hot, size, ask }, i) => {
      const { x, y } = spots[i], { w: tw, h: th } = ask.size
      c.font = `800 ${size}px system-ui`
      c.fillStyle = hot ? teal : ink; c.beginPath(); c.roundRect(x, y, tw, th, 7); c.fill()
      c.fillStyle = cream; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x + tw / 2, y + th / 2 + 1)
    })
  }
  requestAnimationFrame(draw)
  // The editor's changes from elsewhere (undo, restore, clear, a run ending) redraw on the next frame.
  return {
    redraw: () => { dirty = true },
    /** The empty spots' labels in page px, for keeping the goal card off them. */
    labels() {
      const b = stage.bounds, z = stage.factor, pos = (p: Point) => { const s = stage.screen(p); return { x: s.x - b.left, y: s.y - b.top } }
      const asks = (l.slots ?? []).filter(s => !e.build.parts.some(p => p.id === s.id)).map(s => label(s, pos, z, false).ask)
      return labelSpots(asks, { w: b.width, h: b.height }, boxes(pos, z)).map((p, i) => ({
        a: { x: b.left + p.x, y: b.top + p.y }, b: { x: b.left + p.x + asks[i].size.w, y: b.top + p.y + asks[i].size.h }
      }))
    }
  }
}
