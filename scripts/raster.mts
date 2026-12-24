// A small Canvas2D stand-in for Node, enough for the flat destination drawings in
// src/art/places.ts: paths (SVG strings or calls), fills, round-capped strokes, dashes,
// transforms and alpha. It writes PNGs with node:zlib, so no canvas package is needed.
// It is a preview tool for tuning art by eye, not a renderer the game uses.
import { deflateSync } from 'node:zlib'

type M = [number, number, number, number, number, number]
type Pt = [number, number]
const SS = 3 // samples per pixel side

const mul = (m: M, n: M): M => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]
const apply = (m: M, x: number, y: number): Pt => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]

// Path commands in local coordinates, flattened later under a transform.
type Cmd = ['M' | 'L', number, number] | ['Q', number, number, number, number] | ['C', number, number, number, number, number, number] | ['Z']
class Path {
  cmds: Cmd[] = []
  moveTo(x: number, y: number) { this.cmds.push(['M', x, y]) }
  lineTo(x: number, y: number) { this.cmds.push(['L', x, y]) }
  quadraticCurveTo(a: number, b: number, x: number, y: number) { this.cmds.push(['Q', a, b, x, y]) }
  bezierCurveTo(a: number, b: number, c: number, d: number, x: number, y: number) { this.cmds.push(['C', a, b, c, d, x, y]) }
  closePath() { this.cmds.push(['Z']) }
  rect(x: number, y: number, w: number, h: number) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath() }
  roundRect(x: number, y: number, w: number, h: number, r: number) {
    r = Math.min(r, w / 2, h / 2)
    this.moveTo(x + r, y); this.lineTo(x + w - r, y); this.quadraticCurveTo(x + w, y, x + w, y + r)
    this.lineTo(x + w, y + h - r); this.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    this.lineTo(x + r, y + h); this.quadraticCurveTo(x, y + h, x, y + h - r)
    this.lineTo(x, y + r); this.quadraticCurveTo(x, y, x + r, y); this.closePath()
  }
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw = false) {
    let span = a1 - a0
    if (ccw) span = -((a0 - a1) % (2 * Math.PI) || 2 * Math.PI)
    else if (span > 2 * Math.PI) span = 2 * Math.PI
    const steps = Math.max(12, Math.ceil(Math.abs(span) / (Math.PI / 24)))
    const c = Math.cos(rot), s = Math.sin(rot)
    for (let i = 0; i <= steps; i++) {
      const a = a0 + span * i / steps, u = rx * Math.cos(a), v = ry * Math.sin(a)
      const px = x + u * c - v * s, py = y + u * s + v * c
      if (i === 0 && (!this.cmds.length || this.cmds.at(-1)![0] === 'Z')) this.moveTo(px, py)
      else this.lineTo(px, py)
    }
  }
  arc(x: number, y: number, r: number, a0: number, a1: number, ccw = false) { this.ellipse(x, y, r, r, 0, a0, a1, ccw) }
}

// SVG path data with M L H V Q C Z, absolute or relative.
export class Path2DShim extends Path {
  constructor(d?: string) {
    super()
    if (!d) return
    const tokens = d.match(/[MmLlHhVvQqCcZz]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []
    let i = 0, cmd = 'M', x = 0, y = 0, sx = 0, sy = 0
    const num = () => Number(tokens[i++])
    while (i < tokens.length) {
      if (/[A-Za-z]/.test(tokens[i])) cmd = tokens[i++]
      const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0
      if (C === 'Z') { this.closePath(); x = sx; y = sy; continue }
      if (C === 'M') { x = ox + num(); y = oy + num(); sx = x; sy = y; this.moveTo(x, y); cmd = rel ? 'l' : 'L' }
      else if (C === 'L') { x = ox + num(); y = oy + num(); this.lineTo(x, y) }
      else if (C === 'H') { x = ox + num(); this.lineTo(x, y) }
      else if (C === 'V') { y = oy + num(); this.lineTo(x, y) }
      else if (C === 'Q') { const a = ox + num(), b = oy + num(); x = ox + num(); y = oy + num(); this.quadraticCurveTo(a, b, x, y) }
      else if (C === 'C') { const a = ox + num(), b = oy + num(), c = ox + num(), e = oy + num(); x = ox + num(); y = oy + num(); this.bezierCurveTo(a, b, c, e, x, y) }
      else throw new Error('Unsupported path command ' + cmd)
    }
  }
}

function flatten(cmds: Cmd[], m: M) {
  const subs: { pts: Pt[], closed: boolean }[] = []
  let cur: { pts: Pt[], closed: boolean } | undefined, last: Pt = [0, 0], start: Pt = [0, 0]
  const push = (x: number, y: number) => { cur!.pts.push(apply(m, x, y)); last = [x, y] }
  for (const c of cmds) {
    if (c[0] === 'M') { cur = { pts: [], closed: false }; subs.push(cur); push(c[1], c[2]); start = [c[1], c[2]] }
    else if (c[0] === 'Z') { if (cur) { cur.closed = true; last = start; cur = undefined } }
    else {
      if (!cur) { cur = { pts: [], closed: false }; subs.push(cur); push(...last) }
      if (c[0] === 'L') push(c[1], c[2])
      else if (c[0] === 'Q') { const [x0, y0] = last; for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t; push(u * u * x0 + 2 * u * t * c[1] + t * t * c[3], u * u * y0 + 2 * u * t * c[2] + t * t * c[4]) } }
      else { const [x0, y0] = last; for (let i = 1; i <= 20; i++) { const t = i / 20, u = 1 - t; push(u * u * u * x0 + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * c[5], u * u * u * y0 + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t * t * t * c[6]) } }
    }
  }
  return subs
}

function colour(s: string): [number, number, number, number] {
  if (s.startsWith('#')) {
    let h = s.slice(1)
    if (h.length <= 4) h = [...h].map(ch => ch + ch).join('')
    const v = (i: number) => parseInt(h.slice(i, i + 2), 16)
    return [v(0), v(2), v(4), h.length >= 8 ? v(6) / 255 : 1]
  }
  const m = s.match(/rgba?\(([^)]+)\)/)
  if (m) { const [r, g, b, a = '1'] = m[1].split(',').map(t => t.trim()); return [+r, +g, +b, +a] }
  throw new Error('Unsupported colour ' + s)
}

export class Raster {
  data: Float32Array
  private m: M = [1, 0, 0, 1, 0, 0]
  private stack: any[] = []
  private path = new Path()
  private dash: number[] = []
  fillStyle = '#000000'; strokeStyle = '#000000'; lineWidth = 1; globalAlpha = 1
  lineCap = 'round'; lineJoin = 'round'
  clip?: [number, number, number, number]
  constructor(public width: number, public height: number, background = '#00000000') {
    this.data = new Float32Array(width * height * 4)
    const [r, g, b, a] = colour(background)
    for (let i = 0; i < width * height; i++) this.data.set([r / 255 * a, g / 255 * a, b / 255 * a, a], i * 4)
  }
  save() { this.stack.push({ m: this.m, fillStyle: this.fillStyle, strokeStyle: this.strokeStyle, lineWidth: this.lineWidth, globalAlpha: this.globalAlpha, dash: this.dash }) }
  restore() { Object.assign(this, this.stack.pop() ?? {}) }
  translate(x: number, y: number) { this.m = mul(this.m, [1, 0, 0, 1, x, y]) }
  scale(x: number, y: number) { this.m = mul(this.m, [x, 0, 0, y, 0, 0]) }
  rotate(a: number) { const c = Math.cos(a), s = Math.sin(a); this.m = mul(this.m, [c, s, -s, c, 0, 0]) }
  setLineDash(d: number[]) { this.dash = d }
  beginPath() { this.path = new Path() }
  moveTo(x: number, y: number) { this.path.moveTo(x, y) }
  lineTo(x: number, y: number) { this.path.lineTo(x, y) }
  quadraticCurveTo(a: number, b: number, x: number, y: number) { this.path.quadraticCurveTo(a, b, x, y) }
  bezierCurveTo(a: number, b: number, c: number, d: number, x: number, y: number) { this.path.bezierCurveTo(a, b, c, d, x, y) }
  closePath() { this.path.closePath() }
  rect(x: number, y: number, w: number, h: number) { this.path.rect(x, y, w, h) }
  roundRect(x: number, y: number, w: number, h: number, r: number) { this.path.roundRect(x, y, w, h, r) }
  arc(x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean) { this.path.arc(x, y, r, a0, a1, ccw) }
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw?: boolean) { this.path.ellipse(x, y, rx, ry, rot, a0, a1, ccw) }
  fillRect(x: number, y: number, w: number, h: number) { const p = new Path(); p.rect(x, y, w, h); this.fill(p as Path2D) }
  strokeRect(x: number, y: number, w: number, h: number) { const p = new Path(); p.rect(x, y, w, h); this.stroke(p as Path2D) }
  fill(p?: Path2D) {
    const subs = flatten(((p as unknown as Path) ?? this.path).cmds, this.m)
    const W = this.width * SS, H = this.height * SS, cover = new Uint8Array(this.width * this.height)
    const edges: [number, number, number, number][] = []
    let top = Infinity, bottom = -Infinity
    for (const { pts } of subs) for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length]
      if (a[1] === b[1]) continue
      edges.push([a[0] * SS, a[1] * SS, b[0] * SS, b[1] * SS])
      top = Math.min(top, a[1] * SS, b[1] * SS); bottom = Math.max(bottom, a[1] * SS, b[1] * SS)
    }
    for (let sy = Math.max(0, Math.floor(top)); sy < Math.min(H, Math.ceil(bottom)); sy++) {
      const y = sy + .5, xs: [number, number][] = []
      for (const [x0, y0, x1, y1] of edges) {
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push([x0 + (y - y0) / (y1 - y0) * (x1 - x0), y1 > y0 ? 1 : -1])
      }
      xs.sort((a, b) => a[0] - b[0])
      let wind = 0
      for (let k = 0; k < xs.length - 1; k++) {
        wind += xs[k][1]
        if (!wind) continue
        for (let sx = Math.max(0, Math.ceil(xs[k][0] - .5)); sx < Math.min(W, Math.ceil(xs[k + 1][0] - .5)); sx++) cover[(sy / SS | 0) * this.width + (sx / SS | 0)]++
      }
    }
    this.paint(cover, this.fillStyle)
  }
  stroke(p?: Path2D) {
    const subs = flatten(((p as unknown as Path) ?? this.path).cmds, this.m)
    const hw = this.lineWidth * Math.sqrt(Math.abs(this.m[0] * this.m[3] - this.m[1] * this.m[2])) / 2 * SS
    const W = this.width * SS, H = this.height * SS
    const segs: [number, number, number, number][] = []
    for (const { pts, closed } of subs) {
      const line = closed ? [...pts, pts[0]] : pts
      if (line.length === 1) segs.push([line[0][0] * SS, line[0][1] * SS, line[0][0] * SS, line[0][1] * SS])
      for (let i = 0; i < line.length - 1; i++) segs.push([line[i][0] * SS, line[i][1] * SS, line[i + 1][0] * SS, line[i + 1][1] * SS])
    }
    const dashed = this.dash.length ? this.dashes(segs, this.dash.map(d => d * SS)) : segs
    if (!dashed.length) return
    const bx0 = Math.max(0, Math.floor(Math.min(...dashed.map(s => Math.min(s[0], s[2]))) - hw))
    const by0 = Math.max(0, Math.floor(Math.min(...dashed.map(s => Math.min(s[1], s[3]))) - hw))
    const bx1 = Math.min(W, Math.ceil(Math.max(...dashed.map(s => Math.max(s[0], s[2]))) + hw))
    const by1 = Math.min(H, Math.ceil(Math.max(...dashed.map(s => Math.max(s[1], s[3]))) + hw))
    if (bx1 <= bx0 || by1 <= by0) return
    const BW = bx1 - bx0, hit = new Uint8Array(BW * (by1 - by0))
    for (const [x0, y0, x1, y1] of dashed) {
      const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy
      for (let sy = Math.max(by0, Math.floor(Math.min(y0, y1) - hw)); sy < Math.min(by1, Math.ceil(Math.max(y0, y1) + hw)); sy++)
        for (let sx = Math.max(bx0, Math.floor(Math.min(x0, x1) - hw)); sx < Math.min(bx1, Math.ceil(Math.max(x0, x1) + hw)); sx++) {
          const px = sx + .5, py = sy + .5
          const t = len2 ? Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / len2)) : 0
          const ex = px - x0 - t * dx, ey = py - y0 - t * dy
          if (ex * ex + ey * ey <= hw * hw) hit[(sy - by0) * BW + sx - bx0] = 1
        }
    }
    const cover = new Uint8Array(this.width * this.height)
    for (let sy = by0; sy < by1; sy++) for (let sx = bx0; sx < bx1; sx++) if (hit[(sy - by0) * BW + sx - bx0]) cover[(sy / SS | 0) * this.width + (sx / SS | 0)]++
    this.paint(cover, this.strokeStyle)
  }
  private dashes(segs: [number, number, number, number][], pattern: number[]) {
    const out: [number, number, number, number][] = []
    let k = 0, left = pattern[0], on = true
    for (const [x0, y0, x1, y1] of segs) {
      const len = Math.hypot(x1 - x0, y1 - y0)
      let at = 0
      while (at < len) {
        const step = Math.min(left, len - at)
        if (on) { const a = at / len, b = (at + step) / len; out.push([x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b]) }
        at += step; left -= step
        if (left <= 1e-9) { k = (k + 1) % pattern.length; left = pattern[k]; on = !on }
      }
    }
    return out
  }
  private paint(cover: Uint8Array, style: string) {
    const [r, g, b, a] = colour(style), alpha = a * this.globalAlpha
    for (let i = 0; i < cover.length; i++) if (cover[i]) {
      if (this.clip) { const x = i % this.width, y = i / this.width | 0; if (x < this.clip[0] || y < this.clip[1] || x >= this.clip[2] || y >= this.clip[3]) continue }
      const k = cover[i] / (SS * SS) * alpha, d = this.data, j = i * 4
      d[j] = r / 255 * k + d[j] * (1 - k); d[j + 1] = g / 255 * k + d[j + 1] * (1 - k); d[j + 2] = b / 255 * k + d[j + 2] * (1 - k); d[j + 3] = k + d[j + 3] * (1 - k)
    }
  }
  png() {
    const { width, height } = this, raw = Buffer.alloc((width * 4 + 1) * height)
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const j = (y * width + x) * 4, a = this.data[j + 3], o = y * (width * 4 + 1) + 1 + x * 4
      for (let ch = 0; ch < 3; ch++) raw[o + ch] = Math.round(a ? this.data[j + ch] / a * 255 : 0)
      raw[o + 3] = Math.round(a * 255)
    }
    const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
    const crc = (buf: Buffer) => { let c = 0xffffffff; for (const byte of buf) c = crcTable[(c ^ byte) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
    const chunk = (type: string, body: Buffer) => {
      const len = Buffer.alloc(4); len.writeUInt32BE(body.length)
      const tb = Buffer.concat([Buffer.from(type), body]), c = Buffer.alloc(4); c.writeUInt32BE(crc(tb))
      return Buffer.concat([len, tb, c])
    }
    const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 6
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
  }
}
