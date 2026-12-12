import { expect, test } from 'claude-code/testing'

import { describe } from './describe'
import { EMPTY, EXIT_MS, endTurn, finish, hire, refuse, seatAgent, setAct, settle, startTurn } from './state'

const T = 1_800_000_000_000
const crew = (n: number) => {
  let o = startTurn(EMPTY, T, 'iş')
  for (let i = 1; i <= n; i++) o = seatAgent(hire(o, T, { id: `t${i}`, job: `görev ${i}`, kind: 'Explore' }), `t${i}`, `a${i}`)
  return o
}

test('çalışan kendi turu bitene kadar masada kalır', async () => {
  const o = crew(1)
  expect(o.desks[0]?.leftAt).toBe(undefined)
  const f = finish(o, T + 5000, 'a1', 'answer')
  expect(f.desks[0]?.leftAt).toBe(T + 5000)
  expect(startTurn(f, T + 5000 + EXIT_MS + 1, 'x').desks.length).toBe(0)
})

test('yedinci çalışan bekler, boşalan masaya geçer', async () => {
  const o = crew(7)
  expect(o.desks.map(d => d.seat)).toEqual([0, 1, 2, 3, 4, 5, -1])
  const f = setAct(finish(o, T, 'a3', 'answer'), T + EXIT_MS + 1, 'a7', 'read', 'Okuyor')
  expect(f.desks.find(d => d.agentId === 'a7')?.seat).toBe(2)
})

test('reddedilen çalışan kalmaz, yeniden başlayan ajan iki kez görünmez', async () => {
  expect(refuse(hire(EMPTY, T, { id: 'x', job: 'j', kind: 'k' }), 'x').desks.length).toBe(0)
  const again = seatAgent(hire(crew(1), T, { id: 't9', job: 'j', kind: 'k' }), 't9', 'a1')
  expect(again.desks.map(d => d.id)).toEqual(['t9'])
})

test('kesilen tur kutlanmaz, biten tur sayılır', async () => {
  const o = startTurn(EMPTY, T, 'Rapor yaz\nikinci satır')
  expect(o.job).toBe('Rapor yaz')
  const cut = endTurn(o, T + 1000, 'aborted')
  expect([cut.done, cut.cheerAt]).toEqual([0, undefined])
  const ok = endTurn(o, T + 1000, 'answer')
  expect([ok.done, ok.cheerAt, ok.lastMs]).toEqual([1, T + 1000, 1000])
})

test('sistem bildirimi tahtaya iş adı olarak yazılmaz', async () => {
  expect(startTurn(EMPTY, T, '<task-notification>x</task-notification>').job).toBe('Devam eden iş')
})

test('hata sayılır ve sonraki adımda düzelir', async () => {
  const o = settle(setAct(startTurn(EMPTY, T, 'i'), T, undefined, 'type', 'Komut'), T, undefined, true)
  expect([o.boss.act, o.errors, o.boss.calls]).toEqual(['error', 1, 1])
  expect(setAct(o, T, undefined, 'read', 'Okuyor').boss.act).toBe('read')
})

test('dosya adı iki yol biçiminde de okunur', async () => {
  expect(describe('Read', { file_path: '/a/b/c.ts' })).toEqual(['read', 'Okuyor: c.ts'])
  expect(describe('Edit', { file_path: 'C:\\a\\d.ts' })).toEqual(['type', 'Düzeltiyor: d.ts'])
})
