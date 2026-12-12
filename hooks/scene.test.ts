import { expect, test } from 'claude-code/testing'

import { dayPart, sceneSvg } from './scene'
import { EMPTY, endTurn, finish, hire, seatAgent, startTurn } from './state'

const T = new Date(2026, 11, 12, 14, 0).getTime()
const full = (t = T) => {
  let o = startTurn(EMPTY, t, 'a <b> & "c"')
  for (let i = 1; i <= 7; i++) o = seatAgent(hire(o, t, { id: `t${i}`, job: '<x>', kind: 'k' }), `t${i}`, `a${i}`)
  return o
}

test('özel karakterler çizimi bozmaz', async () => {
  const svg = sceneSvg(full(), T)
  expect(svg).toContain('a &lt;b&gt; &amp; &quot;c&quot;')
  for (const bad of ['<b>', 'NaN', 'undefined']) expect(svg.includes(bad)).toBe(false)
})

test('en kalabalık sahne sınırın altında kalır', async () => {
  const night = new Date(2026, 11, 12, 23, 0).getTime()
  expect(sceneSvg(full(night), night + 1000).length < 100_000).toBe(true)
})

test('günün bölümleri', async () => {
  expect([5, 6, 12, 17, 20].map(dayPart)).toEqual(['gece', 'sabah', 'gün', 'akşam', 'gece'])
})

test('tahta bekleyeni, biten işi ve süreyi yazar', async () => {
  expect(sceneSvg(full(), T + 180_000)).toContain('Süre: 3 dk')
  expect(sceneSvg(full(), T)).toContain('Ekip: 6 +1')
  expect(sceneSvg(endTurn(full(), T, 'answer'), T)).toContain('Biten: 1')
})

test('yeniden çizim yürüyüşü kaldığı yerden sürdürür', async () => {
  const o = finish(full(), T + 10_000, 'a1', 'answer')
  expect(sceneSvg(o, T + 12_000)).toContain('dur="7s" begin="-2s" fill="freeze"')
  expect(sceneSvg(o, T + 18_000).includes('dur="7s"')).toBe(false)
})
