// Ofis sahnesi: 240x150 piksellik ızgara, 480x300 çizilir. Aynı durum ve saat aynı çizimi verir.
import type { Desk, Office } from '../types'
import { BOSS, appear, bubble, bust, cat, hands, lookOf, loop, loopMove, n, patrol, r, screen, setNow, stops, text, turn, walk, walker } from './art'
import type { Point } from './art'
import { ENTER_MS, EXIT_MS, cut } from './state'

const W = 240
const H = 150
export const SCENE_WIDTH = 480
export const SCENE_HEIGHT = 300
export const CHEER_MS = 4000

export type DayPart = 'sabah' | 'gün' | 'akşam' | 'gece'
export const dayPart = (hour: number): DayPart => (hour < 6 || hour >= 20 ? 'gece' : hour < 10 ? 'sabah' : hour < 17 ? 'gün' : 'akşam')

const g = (x: number, y: number, inner: string) => `<g transform="translate(${x} ${y})">${inner}</g>`

const DOOR: Point = [219, 42]
const seatAt = (seat: number) => ({ x: 78 + (seat % 3) * 47, y: seat < 3 ? 92 : 134 })

const SKY: Record<DayPart, [string, string, string]> = {
  sabah: ['#ffd3a1', '#ffe9c9', '#8fb58a'],
  gün: ['#7cc8fa', '#bfe6ff', '#6fae62'],
  akşam: ['#e8735a', '#f7b267', '#5f6f58'],
  gece: ['#131a3f', '#26305f', '#1d2b38'],
}

function windowView(part: DayPart) {
  const [top, low, hill] = SKY[part]
  const frame = '#5e4028'
  let out = r(8, 8, 46, 34, frame) + r(10, 10, 42, 30, top) + r(10, 25, 42, 15, low)
  if (part === 'gece') {
    out += r(40, 13, 6, 6, '#f4f0d0') + r(39, 13, 4, 4, top)
    const stars: Point[] = [[14, 14], [21, 19], [28, 13], [34, 21], [17, 24], [46, 24]]
    for (const [i, [x, y]] of stars.entries()) out += r(x, y, 1, 1, '#fff', loop(2 + i * 0.5, '1;1;.3'))
  } else {
    const [x, y] = part === 'sabah' ? [14, 22] : part === 'gün' ? [43, 12] : [42, 26]
    out += r(x, y, 6, 6, '#ffe14d')
    out += `<g>${loopMove(12, '0 0;1 0;2 0;3 0;4 0;5 0;4 0;3 0;2 0;1 0')}${r(16, 15, 10, 3, '#ffffffd9')}${r(18, 13, 5, 2, '#ffffffd9')}${r(33, 19, 8, 2, '#ffffffb3')}</g>`
  }
  const houses: Point[] = [[11, 8], [19, 12], [27, 6], [34, 10], [43, 7]]
  for (const [x, h] of houses) {
    out += r(x, 40 - h, 6, h, hill)
    if (part === 'gece' || part === 'akşam') out += r(x + 1, 42 - h, 1, 1, '#ffd84d') + r(x + 4, 44 - h, 1, 1, '#ffd84d')
  }
  out += r(30, 10, 2, 30, frame) + r(10, 24, 42, 2, frame) + r(6, 42, 50, 2, '#7d5636')
  return out + r(4, 6, 5, 37, '#b8495a') + r(53, 6, 5, 37, '#b8495a') + r(3, 5, 56, 2, '#8c3343')
}

const span = (ms: number) => {
  const m = Math.floor(ms / 60_000)
  return m < 1 ? '1 dk altı' : m < 60 ? `${m} dk` : `${Math.floor(m / 60)} sa ${m % 60} dk`
}

function board(o: Office, now: number) {
  const isOn = o.startedAt !== undefined
  const crew = o.desks.filter(d => d.leftAt === undefined)
  const waiting = crew.filter(d => d.seat < 0).length
  const time = o.startedAt !== undefined ? `Süre: ${span(now - o.startedAt)}` : o.lastMs === undefined ? 'Süre: -' : `Son: ${span(o.lastMs)}`
  let out = r(66, 7, 92, 40, '#0000002e') + r(65, 5, 92, 40, '#8a8a96') + r(67, 7, 88, 36, '#fbfbff')
  out += r(67, 7, 88, 8, isOn ? '#2f63d6' : '#8d93a6') + text(69, 13, isOn ? 'ŞU ANKİ İŞ' : 'BEKLEMEDE', '#fff')
  out += text(69, 21, cut(o.job || 'Yeni iş bekleniyor', 30), '#22283d') + r(69, 24, 84, 0.6, '#c9cddb')
  out += text(69, 31, time, '#4a5168') + text(69, 39, `Biten: ${o.done}`, '#1d8a42')
  out += text(120, 31, `Ekip: ${crew.length - waiting}${waiting ? ` +${waiting}` : ''}`, '#4a5168') + text(120, 39, `Hata: ${o.errors}`, o.errors ? '#d03a2b' : '#4a5168')
  return out + r(100, 45, 22, 2, '#6b6b78') + r(102, 44, 5, 1, '#e2483a') + r(109, 44, 5, 1, '#2f63d6')
}

function wallClock(now: number) {
  const d = new Date(now)
  const hand = (turns: number, len: number, w: number) => {
    const a = turns * 2 * Math.PI
    return `<line x1="168" y1="16" x2="${n(168 + Math.sin(a) * len)}" y2="${n(16 - Math.cos(a) * len)}" stroke="#2b1d0e" stroke-width="${w}"/>`
  }
  const ticks = r(167.5, 10, 1, 1, '#888') + r(167.5, 21, 1, 1, '#888') + r(162, 15.5, 1, 1, '#888') + r(173, 15.5, 1, 1, '#888')
  return `<circle cx="168" cy="16" r="8" fill="#2b1d0e"/><circle cx="168" cy="16" r="6.6" fill="#fff"/>${ticks}${hand(((d.getHours() % 12) + d.getMinutes() / 60) / 12, 3.4, 1.2)}${hand(d.getMinutes() / 60, 5.2, 0.8)}`
}

const BOOKS = ['#e2483a', '#2f63d6', '#23a24d', '#f0b020', '#7a4fc9', '#35a3b8', '#f4ead2']

function room(now: number, part: DayPart) {
  let out = r(0, 0, W, 62, '#efdcb8')
  for (let x = 0; x < W; x += 12) out += r(x, 0, 6, 62, '#e9d2a6')
  out += r(0, 50, W, 12, '#c9a877') + r(0, 49, W, 1, '#a9834f') + r(0, 61, W, 2, '#7a4f2e')
  out += r(0, 63, W, H - 63, '#bd8352')
  for (let k = 0; k < 11; k++) {
    const y = 63 + k * 8
    out += r(0, y, W, 1, '#a56f42')
    for (let x = (k % 2) * 20 + 10; x < W; x += 40) out += r(x, y, 1, 8, '#a56f42') + r(x + 3, y + 3, 9, 1, '#c99162')
  }
  if (part !== 'gece') out += `<path d="M14 63h38l22 34h-42z" fill="${part === 'akşam' ? '#ffb05c' : '#fff3c4'}" opacity=".22"/>`
  out += windowView(part) + wallClock(now)
  // kitaplık
  out += r(180, 14, 28, 49, '#7a4a21') + r(182, 16, 24, 45, '#5e3818')
  for (let s = 0; s < 3; s++) {
    for (let i = 0; i < 7; i++) if ((i + s * 3) % 6 !== 5) out += r(183 + i * 3.2, 18 + s * 15 + (i % 3), 2.6, 11 - (i % 3), BOOKS[(i * 2 + s) % 7] ?? '#fff')
    out += r(182, 29 + s * 15, 24, 2, '#9c6230')
  }
  // kapı
  out += r(211, 18, 26, 45, '#6b4226') + r(214, 21, 20, 42, '#2d2430') + r(214, 21, 20, 14, '#3a2f3e')
  out += r(215, 10, 18, 6, '#23a24d') + text(217, 14.6, 'GİRİŞ', '#fff', 4.4) + r(212, 63, 24, 5, '#7d3040') + r(213, 64, 22, 1, '#a84a5c')
  // kahve köşesi
  out += r(8, 52, 34, 14, '#8a5a35') + r(7, 50, 36, 3, '#d8d2c4') + r(10, 55, 14, 9, '#75492a') + r(26, 55, 14, 9, '#75492a')
  out += r(12, 38, 12, 12, '#3a3f4e') + r(14, 40, 8, 3, '#7c8498') + r(15, 45, 6, 5, '#1d2029') + r(16, 47, 4, 3, '#fff') + r(21, 41, 1, 1, '#e2483a', loop(2, '1;.2'))
  return out + r(28, 46, 3, 4, '#e2803a') + r(32, 46, 3, 4, '#35a3b8') + r(36, 46, 3, 4, '#f4ead2')
}

function desk(x: number, y: number, w: number, isBoss = false) {
  const [top, edge, front, low] = isBoss ? ['#8f4f2b', '#b06a3e', '#6b3519', '#4c230e'] : ['#b57a42', '#d09a5e', '#8f5a2b', '#6b401c']
  let out = r(x + 2, y + 11, w, 3, '#00000030') + r(x - 1, y, w + 2, 3, top) + r(x - 1, y, w + 2, 1, edge) + r(x, y + 3, w, 9, front) + r(x, y + 11, w, 1, low)
  out += r(x + w - 13, y + 4, 11, 3, low) + r(x + w - 13, y + 8, 11, 3, low) + r(x + w - 9, y + 5, 3, 1, '#e8c860') + r(x + w - 9, y + 9, 3, 1, '#e8c860')
  if (isBoss) out += r(x + 5, y + 4, 22, 6, '#e8c860') + text(x + 7.5, y + 8.6, 'CLAUDE', '#5e3818', 4.8)
  return out
}

const chair = (x: number, y: number, c: string, hi: string) => r(x, y - 15, 16, 15, c) + r(x + 1, y - 14, 14, 12, hi)
const mug = (x: number, y: number) => r(x, y - 3, 3, 3, '#fff') + r(x + 3, y - 2, 1, 1, '#fff') + r(x + 1, y - 5, 1, 1, '#eee', loop(1.2, '.8;0;0')) + r(x + 1.6, y - 6, 1, 1, '#eee', loop(1.2, '0;.8;0'))
const lamp = (x: number, y: number) => r(x, y - 8, 1, 8, '#4a4a5a') + r(x - 1, y - 1, 3, 1, '#4a4a5a') + r(x - 2, y - 10, 5, 2, '#e2b33a')
function papers(x: number, y: number, count: number) {
  let out = ''
  for (let i = 0; i < Math.min(count, 5); i++) out += r(x + (i % 2), y - 1 - i, 5, 1, i % 2 ? '#d4d4e2' : '#ffffff')
  return out
}

/** Masa ve oturuyorsa çalışanı. Kişi daha yürürken masa boş görünür. */
function station(seat: number, d: Desk | undefined, now: number) {
  const { x, y } = seatAt(seat)
  const here = d && d.leftAt === undefined ? d : undefined
  const look = lookOf(here?.no ?? 1)
  const wait = here ? (ENTER_MS - (now - here.enteredAt)) / 1000 : 0
  const seated = (inner: string) => (wait > 0 ? `<g opacity="0">${turn(1, wait, 0)}${inner}</g>` : inner)
  let out = chair(x + 3, y, '#3d4f7a', '#4b6196')
  if (here) out += seated(g(x + 4, y - 14, bust(look, here.act, here.no % 5)))
  out += desk(x, y, 40) + lamp(x + 21, y) + g(x + 24, y - 13, screen('off'))
  if (here) {
    out += papers(x - 1, y, Math.floor(here.calls / 4))
    out += seated(g(x + 24, y - 13, screen(here.act)) + g(x + 4, y - 14, hands(look, here.act)) + g(x + 5, y - 26, bubble(here.act)))
  }
  return out
}

/** Kapıdan giren ya da çıkan kişi; yürüyüş bitince görünmez olur. */
function passing(seat: number, d: Desk | undefined, now: number) {
  if (!d) return ''
  const { x, y } = seatAt(seat)
  const aisle = y - 21
  const body = walker(lookOf(d.no))
  if (d.leftAt === undefined) {
    const dur = ENTER_MS / 1000
    const el = Math.max(0, now - d.enteredAt) / 1000
    if (el >= dur) return ''
    return `<g>${walk([DOOR, [DOOR[0], aisle], [x + 6, aisle]], dur, el)}${turn(0, dur, el)}${body}</g>`
  }
  const dur = EXIT_MS / 1000
  const el = Math.max(0, now - d.leftAt) / 1000
  if (el >= dur) return ''
  const path: Point[] = [[x + 6, aisle], [63, aisle], [60, 92], [63, aisle], [DOOR[0], aisle], DOOR]
  const drop = (stops(path)[2] ?? 0) * dur
  const file = el < drop ? `<g>${turn(0, drop, el)}${r(-3, 8, 6, 7, '#f0c040')}${r(-2, 9, 4, 1, '#fff')}${r(-2, 11, 4, 1, '#fff')}</g>` : ''
  return `<g>${walk(path, dur, el)}${turn(0, dur, el)}${body}${file}</g>`
}

/** Kahve molası döngüsünün süresi (saniye) */
const BREAK = 40

function bossDesk(o: Office, now: number, isCheering: boolean) {
  const [x, y] = [10, 110]
  const { act } = o.boss
  let person = g(x + 4, y - 14, bust(BOSS, act, 0, isCheering))
  let front = g(x + 4, y - 14, hands(BOSS, act, isCheering)) + g(x + 5, y - 27, bubble(act, isCheering))
  if (act === 'idle' && !isCheering) {
    const el = (Math.max(0, now - o.boss.since - CHEER_MS) / 1000) % BREAK
    const away = '0;.15;.47'
    const route: Point[] = [[17, 88], [17, 88], [46, 72], [40, 56], [40, 56], [46, 72], [17, 88], [17, 88]]
    const trip = `<g opacity="0">${appear('0;1;0', away, BREAK, el)}<g>${patrol(route, '0;.15;.2;.24;.38;.42;.47;1', BREAK, el)}${walker(BOSS)}</g></g>`
    person = `<g>${appear('1;0;1', away, BREAK, el)}${person}</g>${trip}`
    front = `<g>${appear('1;0;1', away, BREAK, el)}${front}</g>${mug(x + 20, y)}`
  }
  return chair(x + 3, y, '#6b2230', '#8c3343') + person + desk(x, y, 46, true) + lamp(x + 26, y) + papers(x - 1, y, o.done) + g(x + 30, y - 13, screen(act, isCheering)) + front
}

const tint = (c: string, a: number) => `<rect width="${W}" height="${H}" fill="${c}" opacity="${a}"/>`

/** Odanın üstüne, kişilerin altına düşen ışık; gece dolu masaların lambası yanar. */
function light(o: Office, part: DayPart) {
  if (part === 'akşam') return tint('#ff7a3d', 0.1)
  if (part !== 'gece') return ''
  const glow = (x: number, y: number, rx: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${n(rx * 0.6)}" fill="#ffc861" opacity=".2"/><ellipse cx="${x}" cy="${y}" rx="${n(rx * 0.6)}" ry="${n(rx * 0.36)}" fill="#ffe09a" opacity=".28"/>`
  let out = tint('#0d1440', 0.55) + glow(36, 106, 36)
  for (const d of o.desks) {
    if (d.seat < 0 || d.leftAt !== undefined) continue
    const { x, y } = seatAt(d.seat)
    out += glow(x + 21, y - 3, 33)
  }
  return out
}

function confetti(el: number) {
  let out = ''
  for (let i = 0; i < 34; i++) {
    const dur = 2 + ((i * 37) % 20) / 10
    if (el < dur) out += r((i * 71) % W, -6, 2, 3, BOOKS[i % 6] ?? '#fff', `<animate attributeName="y" values="-6;${H + 4}" dur="${dur}s" begin="${n(-el)}s" fill="freeze"/>`)
  }
  return out
}

const plant = () =>
  r(222, 128, 12, 12, '#c0563a') + r(221, 126, 14, 3, '#a8462e') + r(227, 106, 2, 20, '#3f7a3a') + r(220, 108, 7, 5, '#4aa645') + r(229, 103, 8, 6, '#5fb055') + r(222, 98, 6, 7, '#5fb055') + r(219, 117, 8, 4, '#3f9a3a') + r(229, 114, 8, 5, '#4aa645')

export function sceneSvg(o: Office, now: number) {
  setNow(now)
  const part = dayPart(new Date(now).getHours())
  const cheer = o.cheerAt === undefined ? CHEER_MS : Math.max(0, now - o.cheerAt)
  const isCheering = cheer < CHEER_MS
  const at = (seat: number) => o.desks.find(d => d.seat === seat)
  let body = room(now, part) + light(o, part) + board(o, now)
  for (const seats of [[0, 1, 2], [3, 4, 5]]) {
    body += seats.map(s => passing(s, at(s), now)).join('') + seats.map(s => station(s, at(s), now)).join('')
  }
  body += bossDesk(o, now, isCheering) + g(57, 139, cat(o.startedAt === undefined && !isCheering)) + plant()
  body += (part === 'gece' ? tint('#0d1440', 0.14) : '') + (isCheering ? confetti(cheer / 1000) : '')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${SCENE_WIDTH}" height="${SCENE_HEIGHT}" shape-rendering="crispEdges" style="display:block;max-width:100vw;max-height:100vh">${body}</svg>`
}
