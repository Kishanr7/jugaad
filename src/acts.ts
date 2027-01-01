import { partArt } from './art'
import { FLOOR, PARTS, SIN } from './parts'
import { scenes, stageFor } from './scenes'
import { createRun, initPhysics } from './sim'
import type { Kind, Run, WorldName } from './types'

// The e2e build keeps the acts and the opening line off unless the page asks with ?acts=1.
export const actsAllowed = import.meta.env.MODE !== 'e2e' || new URLSearchParams(location.search).get('acts') === '1'
export const ACTS = { perVisit: 3, quietMs: 1500, gapMs: 300, stillMs: 2000, lineMs: 6000 } as const
const TICK = 1000 / 60
// The picture each scene's view was framed for.
const ASPECT = 51 / 122

function paint(canvas: HTMLCanvasElement, kind: Kind, world: WorldName, run: Run) {
  const c = canvas.getContext('2d')!, { level, build } = stageFor(kind), { poses, step } = run.frame()
  const [left, top, width] = scenes[kind].cam, { width: W, height: H } = canvas
  // The whole framed view always fits. Spare room goes above it and to both sides, so the floor stays at the bottom.
  const z = Math.min(W / width, H / (width * ASPECT))
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, W, H)
  c.setTransform(z, 0, 0, z, W / 2 - (left + width / 2) * z, H - (top + width * ASPECT) * z)
  c.fillStyle = '#8a6a43'
  c.fillRect(left - 2000, FLOOR, 4000 + width, 5)
  for (const { x, y, w, h, rot = 0 } of level.platforms) {
    c.save(); c.translate(x, y); c.transform(SIN[(rot + 6) % 24], SIN[rot], -SIN[rot], SIN[(rot + 6) % 24], 0, 0)
    c.fillStyle = '#24504c'; c.fillRect(-w / 2, -h / 2, w, h)
    c.fillStyle = '#d99a3c'; c.fillRect(-w / 2, -h / 2, w, 4)
    c.restore()
  }
  for (const p of [...level.fixtures, ...build.parts]) {
    const { x, y, angle } = poses[p.id], { w, h } = PARTS[p.kind]
    // Four of the fan's twelve frames are enough to read as a turning blade.
    c.save(); c.translate(x, y); c.rotate(angle)
    c.drawImage(partArt(p.kind, p.kind === 'fan' ? (step >> 2) % 4 * 3 : 0, false, world), -w / 2 - 10, -h / 2 - 10, w + 20, h + 20)
    c.restore()
  }
}
/**
 * Play a part's scene once on `canvas`, at the sim's speed on any screen, or hold its halfway frame
 * when `still`. `done(true)` once it has played out, `done(false)` if `ok` stops holding or physics
 * can't load. The returned function ends it without a word.
 */
export function playScene(canvas: HTMLCanvasElement, kind: Kind, world: WorldName, still: boolean, ok: () => boolean, done: (played: boolean) => void) {
  const { steps, from = 0 } = scenes[kind]
  let run: Run | undefined, id = 0, last = 0, due = 0, live = true
  const stop = () => { live = false; cancelAnimationFrame(id); run?.free(); run = undefined }
  const end = (played: boolean) => { stop(); done(played) }
  function tick(now: number) {
    if (!run) return
    if (!ok()) return end(false)
    // A hitch or a hidden tab pauses the scene instead of skipping it.
    due += Math.min(now - last, 4 * TICK); last = now
    if (still) { if (due >= ACTS.stillMs) return end(true) }
    else {
      const before = run.frame().step
      for (; due >= TICK - .0001 && run.frame().step < steps; due -= TICK) run.step()
      if (run.frame().step !== before) paint(canvas, kind, world, run)
      if (run.frame().step >= steps) return end(true)
    }
    id = requestAnimationFrame(tick)
  }
  void initPhysics().then(() => {
    if (!live) return
    const { level, build } = stageFor(kind), sharp = Math.max(2, devicePixelRatio || 1)
    run = createRun(level, build)
    while (run.frame().step < (still ? steps >> 1 : from)) run.step()
    canvas.width = Math.round(canvas.clientWidth * sharp); canvas.height = Math.round(canvas.clientHeight * sharp)
    paint(canvas, kind, world, run)
    last = performance.now(); id = requestAnimationFrame(tick)
  }, () => { if (live) end(false) })
  return stop
}
/** The scene over a tray card's own picture, name and price, with the part's word under it. Presses go to the card. */
export function actOnCard(card: HTMLElement, kind: Kind, world: WorldName, word: string, still: boolean, ok: () => boolean, done: (played: boolean) => void) {
  const box = document.createElement('div'), canvas = document.createElement('canvas'), b = document.createElement('b')
  box.className = 'act'; box.setAttribute('aria-hidden', 'true'); b.textContent = word
  box.append(canvas, b); card.append(box)
  const stop = playScene(canvas, kind, world, still, ok, played => { box.remove(); done(played) })
  return () => { stop(); box.remove() }
}
