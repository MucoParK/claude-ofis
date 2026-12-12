// Çizim parçaları: piksel dikdörtgenleri, karakterler ve zamana kilitli animasyonlar.
// Sahne her değişiklikte baştan çizilir; animasyonlar negatif `begin` ile kaldığı yerden sürer.
import type { Act } from '../types'

let nowSec = 0
/** Çizimden önce çağrılır: döngülü animasyonların fazı bu saate göredir. */
export const setNow = (ms: number) => {
  nowSec = ms / 1000
}

export const n = (v: number) => String(Math.round(v * 100) / 100)

export const r = (x: number, y: number, w: number, h: number, c: string, inner = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c}"${inner ? `>${inner}</rect>` : '/>'}`

export const esc = (s: string) =>
  s
    .replace(/[\u0000-\u001f]/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export const text = (x: number, y: number, s: string, c: string, size = 5) =>
  `<text x="${x}" y="${y}" font-family="Consolas,Menlo,monospace" font-size="${size}" font-weight="700" fill="${c}">${esc(s)}</text>`

/** Döngülü, adım adım değişen özellik */
export const loop = (dur: number, values: string, attr = 'opacity') =>
  `<animate attributeName="${attr}" values="${values}" dur="${dur}s" begin="${n(-(nowSec % dur))}s" repeatCount="indefinite" calcMode="discrete"/>`

export const loopMove = (dur: number, values: string) =>
  `<animateTransform attributeName="transform" type="translate" values="${values}" dur="${dur}s" begin="${n(-(nowSec % dur))}s" repeatCount="indefinite" calcMode="discrete"/>`

/** Başlangıçtan `at` saniye sonra bir kez değişen görünürlük; `elapsed` kadarı geçmiştir. */
export const turn = (to: 0 | 1, at: number, elapsed: number) => `<set attributeName="opacity" to="${to}" begin="${n(at - elapsed)}s" fill="freeze"/>`

export type Point = readonly [number, number]

/** Her noktaya yolun hangi oranında varılır */
export function stops(points: readonly Point[]) {
  const len = [0]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!
    const b = points[i]!
    len.push(len[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  const total = len[len.length - 1] || 1
  return len.map(l => l / total)
}

const places = (points: readonly Point[]) => points.map(p => p.join(' ')).join(';')

/** Noktalar boyunca sabit hızla bir kez yürür; `elapsed` kadarı geçmiştir. */
export const walk = (points: readonly Point[], dur: number, elapsed: number) =>
  `<animateTransform attributeName="transform" type="translate" values="${places(points)}" keyTimes="${stops(points).map(v => v.toFixed(3)).join(';')}" dur="${dur}s" begin="${n(-elapsed)}s" fill="freeze"/>`

/** Verilen zamanlarda noktaları gezen döngü */
export const patrol = (points: readonly Point[], times: string, dur: number, elapsed: number) =>
  `<animateTransform attributeName="transform" type="translate" values="${places(points)}" keyTimes="${times}" dur="${dur}s" begin="${n(-elapsed)}s" repeatCount="indefinite"/>`

/** Verilen zamanlarda görünüp kaybolan döngü */
export const appear = (values: string, times: string, dur: number, elapsed: number) =>
  `<animate attributeName="opacity" values="${values}" keyTimes="${times}" dur="${dur}s" begin="${n(-elapsed)}s" repeatCount="indefinite" calcMode="discrete"/>`

function sprite(rows: string[], pal: Record<string, string>) {
  let out = ''
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row.charAt(x)
      let k = x
      while (k < row.length && row[k] === ch) k++
      const c = pal[ch]
      if (c) out += r(x, y, k - x, 1, c)
      x = k
    }
  })
  return out
}

const BUST = [
  '....HHHHHH....',
  '...HHHHHHHH...',
  '..HHHIIIHHHH..',
  '..HHSSSSSSHH..',
  '..HSSSSSSSSH..',
  '..SSWESSEWSS..',
  '..SSSSSSSSSS..',
  '...SSSNNSSS...',
  '...SSSSSSSS...',
  '.....NNNN.....',
  '..TTTTCCTTTT..',
  '.TTTTTCCTTTTT.',
  'DTTTTTTTTTTTTD',
  'DTTTTTTTTTTTTD',
]

const BODY = [
  '..HHHHHH..',
  '.HHIIIHHH.',
  '.HHSSSSHH.',
  '.SSESSESS.',
  '.SSSSSSSS.',
  '..SSNNSS..',
  '...NNNN...',
  '.TTTCCTTT.',
  'TTTTCCTTTT',
  'DTTTTTTTTD',
  'DTTTTTTTTD',
  'STTTTTTTTS',
  '.PPPPPPPP.',
  '.PPPPPPPP.',
]

type Style = 'short' | 'long' | 'bun' | 'cap' | 'curly'
export type Look = {
  hair: string
  shine: string
  skin: string
  shade: string
  shirt: string
  dark: string
  collar: string
  pants: string
  style: Style
  tie?: string
  glasses?: boolean
  beard?: boolean
  phones?: boolean
}

export const BOSS: Look = { hair: '#3a2a20', shine: '#5c4534', skin: '#f6c49a', shade: '#d89d72', shirt: '#2f4fa8', dark: '#22397d', collar: '#ffffff', pants: '#22283d', style: 'short', tie: '#e2483a', glasses: true }

const LOOKS: Look[] = [
  { hair: '#e8a33c', shine: '#f7c566', skin: '#ffd2a8', shade: '#e8ad80', shirt: '#2f9e6e', dark: '#237a54', collar: '#e8f5ee', pants: '#34405e', style: 'short', phones: true },
  { hair: '#b8372b', shine: '#d8604f', skin: '#f8cfa4', shade: '#dba678', shirt: '#7a4fc9', dark: '#5d39a3', collar: '#efe6ff', pants: '#2c2c3a', style: 'long' },
  { hair: '#1b1b24', shine: '#3a3a4c', skin: '#a8704a', shade: '#875636', shirt: '#e2803a', dark: '#b86226', collar: '#ffe9d6', pants: '#3b4a3f', style: 'curly', beard: true },
  { hair: '#6b4226', shine: '#8f5f3c', skin: '#ffd9b8', shade: '#e6b48f', shirt: '#d64f8a', dark: '#ab3a6b', collar: '#ffe3ef', pants: '#40365c', style: 'bun' },
  { hair: '#274b8f', shine: '#3f6cc0', skin: '#e0a878', shade: '#bd8558', shirt: '#d9b23a', dark: '#b08d22', collar: '#fff6d6', pants: '#2f3a52', style: 'cap' },
  { hair: '#2a1c16', shine: '#4b3528', skin: '#7d4f35', shade: '#613a25', shirt: '#35a3b8', dark: '#247b8c', collar: '#dff6fa', pants: '#3a2f2a', style: 'long', glasses: true },
]
export const lookOf = (no: number) => LOOKS[(no - 1) % LOOKS.length] ?? BOSS

const INK = '#1b1020'
const palette = (l: Look) => ({ H: l.hair, I: l.shine, S: l.skin, N: l.shade, T: l.shirt, D: l.dark, C: l.collar, P: l.pants, E: INK, W: '#ffffff' })

/** Masada oturan kişi, 14x14; sol üst köşesi (0,0) */
export function bust(l: Look, act: Act, seed: number, isCheering = false) {
  let out = ''
  if (l.style === 'long') out += r(1, 3, 12, 9, l.hair)
  if (l.style === 'bun') out += r(5, -3, 4, 3, l.hair) + r(6, -3, 2, 1, l.shine)
  if (l.style === 'curly') out += r(2, -1, 3, 2, l.hair) + r(6, -1, 3, 2, l.hair) + r(10, 0, 2, 2, l.hair) + r(1, 2, 2, 4, l.hair) + r(11, 2, 2, 4, l.hair)
  out += sprite(BUST, palette(l))
  if (l.style === 'cap') out += r(2, 1, 10, 2, l.hair) + r(1, 3, 12, 1, l.shine)
  if (l.phones) out += r(1, 4, 2, 4, '#30303e') + r(11, 4, 2, 4, '#30303e') + r(3, -1, 8, 1, '#30303e')
  if (l.beard) out += r(3, 7, 8, 2, l.hair) + r(5, 9, 4, 1, l.hair)
  if (l.tie) out += r(6, 11, 2, 3, l.tie)
  if (act === 'error') {
    out += r(4, 4, 2, 3, '#fff') + r(8, 4, 2, 3, '#fff') + r(5, 5, 1, 1, INK) + r(8, 5, 1, 1, INK) + r(6, 7, 2, 2, '#6b2018')
  } else {
    out += `<g opacity="0">${loop(3.4 + seed * 0.6, '0;0;0;0;0;0;0;0;0;1')}${r(4, 5, 2, 1, l.shade)}${r(8, 5, 2, 1, l.shade)}</g>`
    out += isCheering || act === 'idle' ? r(5, 8, 4, 1, '#b04a3a') : r(6, 8, 2, 1, '#b04a3a')
  }
  if (l.glasses) out += '<path d="M3.5 4.5h3v2.5h-3zM7.5 4.5h3v2.5h-3zM6.5 5.2h1" fill="none" stroke="#20202a" stroke-width=".5"/>'
  if (isCheering) out += `<g>${loopMove(0.6, '0 0;0 -2')}${r(-2, 4, 2, 8, l.shirt)}${r(-2, 2, 2, 2, l.skin)}${r(14, 4, 2, 8, l.shirt)}${r(14, 2, 2, 2, l.skin)}</g>`
  return out
}

/** Klavyedeki eller; `bust` ile aynı köşeden */
export function hands(l: Look, act: Act, isCheering = false) {
  if (isCheering || act === 'error') return ''
  const hand = (x: number, v: string) => r(x, 13, 3, 2, l.skin, act === 'type' ? loop(0.26, v, 'y') : '')
  return hand(2, '13;12') + hand(9, '12;13')
}

/** Yürüyen kişi, 10x19 */
export function walker(l: Look) {
  const step = (a: number, b: number, v: string) =>
    `<g>${loop(0.36, v)}${r(1, 14, 3, a, l.pants)}${r(1, 14 + a, 4, 1, '#20202a')}${r(6, 14, 3, b, l.pants)}${r(6, 14 + b, 4, 1, '#20202a')}</g>`
  let out = '<ellipse cx="5" cy="19" rx="6" ry="1.4" fill="#000" opacity=".2"/>'
  if (l.style === 'long') out += r(1, 2, 8, 7, l.hair)
  if (l.style === 'bun') out += r(3, -2, 4, 2, l.hair)
  return out + sprite(BODY, palette(l)) + (l.tie ? r(4, 8, 2, 3, l.tie) : '') + step(4, 3, '1;0') + step(3, 4, '0;1')
}

/** Monitör, 15x13 */
export function screen(act: Act | 'off', isCheering = false) {
  let out = r(0, 0, 15, 10, '#2b2b38') + r(6, 10, 3, 2, '#22222d') + r(4, 12, 7, 1, '#3a3a48')
  out += r(1, 1, 13, 8, act === 'off' ? '#3a3a48' : isCheering ? '#1c5a38' : act === 'error' ? '#8d1a1a' : '#16314a')
  if (act === 'off') return out + r(2, 2, 4, 1, '#4a4a5a')
  if (isCheering) return out + '<path d="M4.5 5l2 2 4-4" fill="none" stroke="#7cf0a0" stroke-width="1.4"/>'
  if (act === 'type') {
    out += r(2, 2, 7, 1, '#7cf0a0') + r(2, 4, 10, 1, '#8fd3ff') + r(2, 6, 5, 1, '#ffb86b')
    out += r(2, 8, 1, 0.8, '#ffd84d', loop(1.6, '1;3;4;6;8;9;10;11', 'width'))
  } else if (act === 'read') {
    out += r(3, 1.5, 9, 7, '#f4f1e6')
    for (const [i, v] of ['1;.3;.3', '.3;1;.3', '.3;.3;1'].entries()) out += r(4, 2.5 + i * 2, 7 - i * 2, 1, '#7a8296', loop(1.8, v))
  } else if (act === 'search') {
    for (let i = 0; i < 3; i++) out += r(2, 2 + i * 2, 11, 1, '#31587a')
    out += `<g>${loopMove(2, '0 0;2 1;5 0;7 2;4 2;2 1')}<circle cx="4" cy="4" r="1.6" fill="none" stroke="#ffd84d" stroke-width=".8"/>${r(5, 5, 1.6, 1, '#ffd84d')}</g>`
  } else if (act === 'error') {
    out += `<g>${loop(0.8, '1;.25')}<path d="M7.5 2l4 6h-8z" fill="#ffd84d"/>${r(7, 4, 1, 2, '#7d1a1a')}${r(7, 6.6, 1, 0.8, '#7d1a1a')}</g>`
  } else {
    out += r(2, 3, 8, 1, '#4f7396') + r(2, 5, 5, 1, '#4f7396') + r(2, 7, 1, 1, '#9cc4e4', loop(1, '1;0'))
  }
  return out
}

/** Düşünce balonu, 15x11 */
export function bubble(act: Act, isCheering = false) {
  if (act === 'type' && !isCheering) return ''
  let icon = ''
  if (isCheering) icon = '<path d="M7.5 1l1 2.3 2.5.2-1.9 1.6.6 2.4-2.2-1.3-2.2 1.3.6-2.4L4 3.5l2.500-.2z" fill="#f0b020"/>'
  else if (act === 'think') for (const [i, v] of ['1;.2;.2', '.2;1;.2', '.2;.2;1'].entries()) icon += r(3 + i * 3.5, 3.5, 2, 2, '#4a4a5a', loop(1.2, v))
  else if (act === 'search') icon = `<circle cx="6.5" cy="3.8" r="2" fill="none" stroke="#2f63d6" stroke-width="1"/>${r(8, 5.5, 2.5, 1.2, '#2f63d6')}`
  else if (act === 'read') icon = r(3, 2, 4, 5, '#8fb4e8') + r(8, 2, 4, 5, '#8fb4e8') + r(7, 1.5, 1, 6, '#2f63d6')
  else if (act === 'hire') icon = r(6.5, 1.5, 2, 6, '#23a24d') + r(4.5, 3.5, 6, 2, '#23a24d')
  else if (act === 'error') icon = r(6.5, 1, 2, 4, '#e2483a') + r(6.5, 6, 2, 1.6, '#e2483a')
  else if (act === 'idle') icon = r(4, 3, 6, 4, '#b5743c') + r(10, 4, 1.5, 2, '#b5743c') + r(5, 1, 1, 1.4, '#9a9aa8', loop(1.2, '1;0')) + r(8, 1, 1, 1.4, '#9a9aa8', loop(1.2, '0;1'))
  return r(1, 0.6, 15, 9, '#0000002e') + r(0, 1, 15, 7, '#fff') + r(1, 0, 13, 9, '#fff') + r(4, 9, 3, 1, '#fff') + r(3, 10, 2, 1, '#fff') + icon
}

export function cat(isAsleep: boolean) {
  const fur = '#e0913f'
  const dark = '#b56d25'
  const rug = '<ellipse cx="7" cy="7" rx="10" ry="2.5" fill="#8c3f4d"/>'
  if (isAsleep) {
    const z = (i: number, v: string) => `<g opacity="0">${loop(3, v)}${text(13 + i * 3, -1 - i * 4, 'z', '#ffffff', 4 + i)}</g>`
    return rug + r(1, 2, 12, 5, fur) + r(2, 1, 9, 1, fur) + r(4, 1, 1, 4, dark) + r(7, 1, 1, 4, dark) + r(10, 1, 5, 5, fur) + r(10, 0, 1, 1, dark) + r(14, 0, 1, 1, dark) + r(11, 4, 1, 0.6, '#3a2010') + r(13, 4, 1, 0.6, '#3a2010') + r(0, 6, 9, 1, dark) + z(0, '1;1;1') + z(1, '0;1;1') + z(2, '0;0;1')
  }
  return rug + r(4, 1, 6, 6, fur) + r(5, 1, 1, 4, dark) + r(7, 1, 1, 4, dark) + r(8, -3, 6, 5, fur) + r(8, -4, 1, 1, dark) + r(13, -4, 1, 1, dark) + r(9, -1, 1, 1, '#20301a') + r(12, -1, 1, 1, '#20301a') + r(10.5, 0, 1, 0.6, '#c0563a') + `<g>${loopMove(1.6, '0 0;0 0;0 -1;0 -1')}${r(1, 1, 1, 4, dark)}${r(1, 5, 3, 1, dark)}</g>`
}
