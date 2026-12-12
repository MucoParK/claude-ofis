// Piksel çizimli ofis sahnesi: her şey 160x96'lık bir piksel ızgarasında, SVG dikdörtgenleriyle çizilir.
// Animasyonlar SMIL ile (betik yok): klavyede yazan eller, göz kırpma, düşünce baloncuğu, kahve buharı.
import type { Act, Office } from '../types'

export const SCENE_WIDTH = 480
export const SCENE_HEIGHT = 288

const W = 160
const H = 96

const r = (x: number, y: number, w: number, h: number, c: string, inner = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"${inner ? `>${inner}</rect>` : '/>'}`

const blink = (dur: number, values: string, attr = 'opacity', begin = '0s') =>
  `<animate attributeName="${attr}" values="${values}" dur="${dur}s" begin="${begin}" repeatCount="indefinite" calcMode="discrete"/>`

const shift = (dur: number, values: string) =>
  `<animateTransform attributeName="transform" type="translate" values="${values}" dur="${dur}s" repeatCount="indefinite" calcMode="discrete"/>`

// Karakter: 12x11 piksel, harfler renk anahtarı
const PERSON = [
  '...HHHHHH...',
  '..HHHHHHHH..',
  '..HSSSSSSH..',
  '..SSESSESS..',
  '..SSSSSSSS..',
  '...SSMMSS...',
  '....SSSS....',
  '..TTTCCTTT..',
  '.TTTTCCTTTT.',
  '.TTTTTTTTTT.',
  '.TTTTTTTTTT.',
]

type Look = { hair: string; skin: string; shirt: string; collar: string; tie?: string; glasses?: boolean }

const LOOKS: Look[] = [
  { hair: '#e8a33c', skin: '#ffd2a8', shirt: '#2f9e6e', collar: '#e8f5ee' },
  { hair: '#c0392b', skin: '#f1c08f', shirt: '#7a4fc9', collar: '#efe6ff' },
  { hair: '#1b1b24', skin: '#a8704a', shirt: '#e2803a', collar: '#ffe9d6' },
  { hair: '#6b4226', skin: '#ffd9b8', shirt: '#d64f8a', collar: '#ffe3ef' },
]
const BOSS: Look = { hair: '#3a2a20', skin: '#f6c49a', shirt: '#2f63d6', collar: '#ffffff', tie: '#e2483a', glasses: true }

function sprite(rows: string[], x: number, y: number, pal: Record<string, string>) {
  let out = ''
  rows.forEach((row, j) => {
    let i = 0
    while (i < row.length) {
      const ch = row.charAt(i)
      let k = i
      while (k < row.length && row[k] === ch) k++
      if (pal[ch]) out += r(x + i, y + j, k - i, 1, pal[ch])
      i = k
    }
  })
  return out
}

function person(x: number, y: number, look: Look, act: Act, seed: number) {
  const pal = { H: look.hair, S: look.skin, E: '#1b1020', M: '#c0563a', T: look.shirt, C: look.collar }
  let out = sprite(PERSON, x, y, pal)
  // göz kırpma
  out += r(x + 4, y + 3, 1, 1, look.skin, blink(3.2 + seed * 0.7, '0;0;0;0;0;0;0;1'))
  out += r(x + 7, y + 3, 1, 1, look.skin, blink(3.2 + seed * 0.7, '0;0;0;0;0;0;0;1'))
  if (look.glasses) out += `<rect x="${x + 3}" y="${y + 2.5}" width="2.6" height="1.6" fill="none" stroke="#222" stroke-width=".4"/><rect x="${x + 6.4}" y="${y + 2.5}" width="2.6" height="1.6" fill="none" stroke="#222" stroke-width=".4"/>`
  if (look.tie) out += r(x + 5, y + 8, 2, 3, look.tie)
  if (act === 'done') {
    // kollar havada, sevinç
    const up = blink(0.6, `${y + 4};${y + 3}`, 'y')
    out += r(x - 1, y + 4, 2, 4, look.shirt, up) + r(x + 11, y + 4, 2, 4, look.shirt, up)
    out += r(x - 1, y + 3, 2, 1, look.skin, blink(0.6, `${y + 3};${y + 2}`, 'y')) + r(x + 11, y + 3, 2, 1, look.skin, blink(0.6, `${y + 3};${y + 2}`, 'y'))
  }
  return out
}

function hands(x: number, y: number, look: Look, act: Act) {
  if (act === 'done') return ''
  if (act === 'type') {
    return r(x + 2, y, 3, 1, look.skin, blink(0.24, `${y};${y - 1}`, 'y')) + r(x + 7, y, 3, 1, look.skin, blink(0.24, `${y - 1};${y}`, 'y'))
  }
  return r(x + 2, y, 3, 1, look.skin) + r(x + 7, y, 3, 1, look.skin)
}

function screen(x: number, y: number, act: Act | 'off') {
  // monitör: 11x9, ekran 9x6
  let out = r(x, y, 11, 8, '#2b2b38') + r(x + 4, y + 8, 3, 1, '#2b2b38') + r(x + 3, y + 9, 5, 1, '#3a3a48')
  if (act === 'off') return out + r(x + 1, y + 1, 9, 6, '#3a3a48')
  out += r(x + 1, y + 1, 9, 6, '#173246')
  if (act === 'type') {
    out += r(x + 2, y + 2, 6, 1, '#7cf0a0') + r(x + 2, y + 4, 4, 1, '#8fd3ff')
    out += `<rect x="${x + 2}" y="${y + 6}" height="1" fill="#ffd84d" width="1">${blink(1.2, '1;2;3;4;5;6', 'width')}</rect>`
  } else if (act === 'read') {
    for (let i = 0; i < 3; i++) out += r(x + 2, y + 2 + i * 2, 7 - i, 1, '#d8e6ff', blink(1.5, i === 0 ? '1;.4;.4' : i === 1 ? '.4;1;.4' : '.4;.4;1'))
  } else if (act === 'search') {
    out += `<g>${shift(1.6, '0 0;2 0;4 0;2 0')}<rect x="${x + 2.5}" y="${y + 2.5}" width="2.5" height="2.5" fill="none" stroke="#ffd84d" stroke-width=".8"/>${r(x + 5, y + 5, 1, 1, '#ffd84d')}</g>`
  } else {
    out += r(x + 2, y + 3, 5, 1, '#5f7f99') + r(x + 2, y + 5, 3, 1, '#5f7f99')
  }
  return out
}

function bubble(x: number, y: number, act: Act) {
  if (act === 'type') return ''
  let icon = ''
  if (act === 'think') {
    icon = [0, 1, 2].map(i => r(x + 2 + i * 3, y + 3, 2, 2, '#4a4a5a', blink(1.2, i === 0 ? '1;.2;.2' : i === 1 ? '.2;1;.2' : '.2;.2;1'))).join('')
  } else if (act === 'search') {
    icon = `<rect x="${x + 3}" y="${y + 1.5}" width="4" height="4" fill="none" stroke="#2f63d6" stroke-width="1"/>` + r(x + 7, y + 5, 2, 2, '#2f63d6')
  } else if (act === 'read') {
    icon = r(x + 3, y + 1, 6, 6, '#ffffff') + r(x + 4, y + 2, 4, 1, '#888') + r(x + 4, y + 4, 4, 1, '#888') + r(x + 4, y + 6, 3, 1, '#888')
  } else if (act === 'done') {
    icon = r(x + 3, y + 4, 1, 1, '#23a24d') + r(x + 4, y + 5, 1, 1, '#23a24d') + r(x + 5, y + 4, 1, 1, '#23a24d') + r(x + 6, y + 3, 1, 1, '#23a24d') + r(x + 7, y + 2, 1, 1, '#23a24d')
  } else if (act === 'hire') {
    icon = r(x + 5, y + 1, 2, 6, '#23a24d') + r(x + 3, y + 3, 6, 2, '#23a24d')
  } else if (act === 'idle') {
    icon = r(x + 3, y + 1, 1, 1, '#e2483a') + r(x + 5, y + 1, 1, 1, '#e2483a') + r(x + 2, y + 2, 5, 2, '#e2483a') + r(x + 3, y + 4, 3, 1, '#e2483a') + r(x + 4, y + 5, 1, 1, '#e2483a')
  }
  const box = r(x, y + 1, 12, 6, '#fff') + r(x + 1, y, 10, 8, '#fff') + r(x + 3, y + 8, 2, 1, '#fff') + r(x + 2, y + 9, 1, 1, '#fff')
  return `<g>${act === 'done' ? shift(0.8, '0 0;0 -1') : shift(4, '0 0;0 0;0 0;0 0;0 0;0 0;0 0;0 -1')}${box}${icon}</g>`
}

function mug(x: number, y: number) {
  return r(x, y, 3, 3, '#ffffff') + r(x + 3, y + 1, 1, 1, '#ffffff') + r(x + 1, y - 2, 1, 1, '#dddddd', blink(0.9, '1;0;0')) + r(x + 2, y - 3, 1, 1, '#dddddd', blink(0.9, '0;1;0')) + r(x + 1, y - 4, 1, 1, '#dddddd', blink(0.9, '0;0;1'))
}

function chair(x: number, y: number) {
  return r(x + 1, y - 13, 10, 9, '#3d4f7a') + r(x + 2, y - 12, 8, 7, '#4b6196')
}

function station(x: number, y: number, look: Look | null, act: Act, seed: number, wide = false) {
  const dw = wide ? 36 : 30
  let out = chair(x + 3, y)
  if (look) out += person(x + 3, y - 11, look, act, seed)
  out += r(x, y, dw, 3, '#9c6230') + r(x, y + 3, dw, 7, '#7a4a21') + r(x + 1, y + 4, dw - 2, 1, '#8a5a2c') + r(x, y + 10, dw, 1, '#5e3818')
  out += screen(x + dw - 13, y - 10, look ? act : 'off')
  if (look) out += hands(x + 3, y, look, act)
  if (look && act === 'idle') out += mug(x + dw - 18, y - 3)
  if (wide) out += r(x + 3, y + 5, 12, 4, '#e8c860') + r(x + 4, y + 6, 10, 2, '#b8902a')
  if (look) out += bubble(x + 4, y - 23, act)
  return out
}

function room() {
  let out = r(0, 0, W, 44, '#f3e2c0')
  for (let x = 0; x < W; x += 8) out += r(x, 0, 4, 44, '#efd9b0')
  out += r(0, 42, W, 3, '#8a5a35')
  for (let y = 45; y < H; y += 6) for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 12) out += r(x, y, 6, 6, '#c98f5a') + r(x + 6, y, 6, 6, '#bb8150')
  // pencere
  out += r(8, 5, 32, 24, '#6b4a2e') + r(10, 7, 28, 20, '#8fd3ff') + r(23, 7, 2, 20, '#6b4a2e') + r(10, 16, 28, 2, '#6b4a2e')
  out += `<g>${shift(6, '0 0;1 0;2 0;3 0;2 0;1 0')}${r(12, 9, 6, 2, '#fff')}${r(13, 8, 3, 1, '#fff')}${r(27, 19, 7, 2, '#fff')}</g>`
  out += r(31, 9, 3, 3, '#ffd23f')
  // beyaz tahta
  out += r(56, 6, 44, 22, '#8a8a96') + r(57, 7, 42, 20, '#fbfbff') + r(60, 10, 14, 1, '#e2483a') + r(60, 13, 22, 1, '#2f63d6') + r(60, 16, 18, 1, '#2f63d6') + r(60, 19, 9, 1, '#23a24d') + r(84, 10, 12, 12, '#ffd84d') + r(86, 12, 8, 1, '#a07800') + r(86, 15, 6, 1, '#a07800')
  out += r(66, 28, 24, 1, '#6b6b78')
  // saat
  out += r(132, 6, 12, 12, '#2b1d0e') + r(133, 7, 10, 10, '#fff') + r(137, 9, 1, 4, '#2b1d0e') + `<rect x="138" y="12" width="3" height="1" fill="#e2483a">${blink(2, '1;0')}</rect>`
  // dolap ve saksı
  out += r(112, 18, 14, 25, '#9c6230') + r(113, 20, 12, 10, '#7a4a21') + r(113, 32, 12, 9, '#7a4a21') + r(114, 22, 3, 7, '#e2483a') + r(117, 23, 3, 6, '#2f63d6') + r(120, 21, 3, 8, '#23a24d')
  out += r(148, 80, 8, 8, '#c0563a') + r(147, 79, 10, 2, '#a8462e') + r(146, 66, 4, 12, '#3f9a3a') + r(150, 62, 4, 16, '#5fb055') + r(154, 68, 3, 10, '#3f9a3a') + r(149, 72, 8, 6, '#4aa645')
  return out
}

const SPOTS: [number, number][] = [
  [62, 54],
  [104, 54],
  [62, 84],
  [104, 84],
]

export function officeSvg(o: Office) {
  let body = room()
  // önce arka sıradaki masalar
  body += station(10, 70, BOSS, o.boss.act, 0, true)
  const desks = o.desks.slice(0, 4)
  SPOTS.forEach(([x, y], i) => {
    const d = desks[i]
    body += station(x, y, d ? (LOOKS[(d.no - 1) % LOOKS.length] ?? BOSS) : null, d ? d.act : 'idle', i + 1)
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${SCENE_WIDTH}" height="${SCENE_HEIGHT}" shape-rendering="crispEdges" style="display:block;image-rendering:pixelated;max-width:100vw;max-height:100vh">${body}</svg>`
}
