import { bake, Paper } from './art/paper'
import { partArt } from './art/scrap'
import { cost, JOINTS, PARTS } from './parts'
import { site } from './progress'
import type { Build, JointKind, Kind, Level } from './types'

const ink = '#3a231c', paper = '#fff7db', gold = '#ffbd31', red = '#d44228', teal = '#087e78'
const jointNames = { nail: 'Nail', hinge: 'Hinge', rope: 'Rope', band: 'Rubber band' }
type Row = { kind?: Kind; label: string; amount: string }

function items(build: Build) {
  const rows: Row[] = []
  for (const kind of Object.keys(PARTS) as Kind[]) {
    const n = build.parts.filter(p => p.kind === kind).length
    if (n) rows.push({ kind, label: n + '× ' + PARTS[kind].name, amount: '₹' + n * PARTS[kind].price })
  }
  for (const kind of Object.keys(JOINTS) as JointKind[]) {
    const n = build.joints.filter(j => j.kind === kind).length
    if (n) rows.push({ label: n + '× ' + jointNames[kind], amount: '₹' + n * JOINTS[kind] })
  }
  return rows
}

function receipt(p: Paper, build: Build) {
  const c = p.c, rows = items(build)
  const edge = new Path2D('M0 0 H500 V535')
  for (let i = 500; i > 0; i -= 10) {
    edge.lineTo(i - 5, 540)
    edge.lineTo(i - 10, 535)
  }
  edge.closePath()
  p.shadow(() => p.path(edge, paper), 8, '#361b1da0')
  c.textAlign = 'center'
  c.fillStyle = teal
  c.font = 'italic bold 44px Georgia, serif'
  c.fillText('Kabadiwala & Co.', 250, 57)
  c.font = 'bold 18px Arial, sans-serif'
  c.fillText('S C R A P   R E C E I P T', 250, 89)
  p.line('M26 82 H123 M377 82 H474 M26 106 H474', teal, 2)

  // Up to 24 scrap types + 4 joint types. Fold long lists into two columns.
  const compact = rows.length > 11
  const count = compact ? Math.ceil(rows.length / 2) : rows.length
  const stride = Math.min(56, 272 / Math.max(1, count))
  const pictures = !compact && count <= 6
  const width = compact ? 218 : 440
  if (compact) p.line('M250 118 V386', '#477d764d', 1)
  c.font = 'italic bold ' + Math.min(compact ? 18 : 30, Math.round(stride * .8)) + 'px "Segoe Print", "Comic Sans MS", Georgia, serif'
  c.fillStyle = ink
  if (!count) c.fillText('No scrap needed!', 250, 265)
  rows.forEach(({ kind, label, amount }, i) => {
    const x = compact ? (i < count ? 21 : 261) : 30
    const y = 114 + (i % count + .7) * stride
    if (kind && pictures) {
      const art = partArt(kind)
      const s = Math.min(56 / art.width, stride / art.height)
      c.drawImage(art, x + 28 - art.width * s / 2, y - 10 - art.height * s / 2, art.width * s, art.height * s)
    }
    const start = x + (pictures ? 63 : 0)
    const end = x + width - c.measureText(amount).width
    c.textAlign = 'left'
    c.fillText(label, start, y, end - start - 9)
    c.textAlign = 'right'
    c.fillText(amount, x + width, y)
    const from = start + c.measureText(label).width + 8
    if (from < end - 6) {
      c.setLineDash([1, 6])
      p.line('M' + from + ' ' + (y - 3) + ' H' + (end - 7), '#98532d93', 2)
      c.setLineDash([])
    }
  })
  c.setLineDash([9, 6])
  p.line('M26 396 H474', ink, 2)
  c.setLineDash([])
  p.path('M23 416 L472 408 L479 473 L27 478Z', gold)
  c.fillStyle = ink
  c.textAlign = 'left'
  c.font = '900 29px Arial, sans-serif'
  c.fillText('TOTAL', 45, 456)
  c.textAlign = 'right'
  c.font = 'bold 48px Arial, sans-serif'
  c.fillText('₹' + cost(build), 454, 458)
  c.font = 'bold 21px Georgia, serif'
  c.textAlign = 'center'
  const a = build.parts.length, b = build.joints.length
  c.fillText(a + ' part' + (a === 1 ? '' : 's') + '   ·   ' + b + ' joint' + (b === 1 ? '' : 's'), 250, 510)
}

function stamp(p: Paper, success: boolean, total: number) {
  const c = p.c
  const color = success ? teal : red
  p.shadow(() => p.box(-220, -54, 440, 108, paper, 13), 4)
  p.box(-212, -46, 424, 92, '', 9, color, 6)
  p.box(-204, -38, 408, 76, '', 5, color, 2)
  c.fillStyle = color
  c.textAlign = 'center'
  c.font = '900 ' + (success ? 64 : 34) + 'px "Arial Black", Arial, sans-serif'
  if (success) {
    c.fillText('JUGAAD!', 0, 23, 325)
    for (const x of [-179, 179]) p.path('M' + x + ' -15 l5 10 11 1 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -1Z', color)
  } else {
    c.fillText('JUGAAD FAILED,', 0, -4)
    c.font = 'bold 29px Arial, sans-serif'
    c.fillText('₹' + total + ' wasted', 0, 28)
  }
  // Tiny uninked spots give the lettering the wear of a rubber stamp.
  c.fillStyle = '#fff7dba8'
  let seed = 67
  const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647
  for (let i = 0; i < 950; i++) c.fillRect(424 * rnd() - 212, 92 * rnd() - 46, 1 + rnd() * 3, 1)
}

export async function drawBill(level: Level, build: Build, snapshot: HTMLCanvasElement, success: boolean): Promise<File> {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 630
  const c = canvas.getContext('2d')!, p = new Paper(c)
  const backing = bake('bill-backing', 1200, 630, board => {
    board.box(0, 0, 1200, 630, board.grad(0, 0, 1200, 630, '#f5c879', '#dfa25f', '#cb8843'))
    for (let i = 0; i < 1200; i += 11) board.line('M' + i + ' 0 V630', '#79381410', 2)
    board.flutes(0, 0, 1200, 11)
    board.flutes(0, 619, 1200, 11)
  })
  c.drawImage(backing, 0, 0, 1200, 630)
  p.at(35, 54, () => receipt(p, build), -.028)
  p.tape(286, 48, -.08, 2)
  p.at(573, 47, () => {
    p.shadow(() => p.box(0, 0, 586, 348, '#fffbed'), 7, '#361b1d95')
    const s = Math.min(558 / snapshot.width, 279 / snapshot.height)
    const w = snapshot.width * s, h = snapshot.height * s
    c.drawImage(snapshot, 293 - w / 2, 153.5 - h / 2, w, h)
    c.fillStyle = ink
    c.textAlign = 'center'
    c.font = 'italic bold 26px Georgia, serif'
    c.fillText(level.goal ? level.world + '  /  ' + level.title : level.title, 293, 328, 548)
  }, .024)
  p.tape(600, 64, -.52, 1.9)
  p.tape(1128, 76, .58, 1.9)
  p.at(860, 477, () => stamp(p, success, cost(build)), -.067)
  c.fillStyle = ink
  c.textAlign = 'center'
  c.font = 'bold 27px Arial, sans-serif'
  c.fillText(site, 860, 586, 560)
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(new File([blob], 'jugaad-' + level.id + '.png', { type: 'image/png' }))
    else reject(new Error('Could not print the receipt.'))
  }, 'image/png'))
}
