import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Act, Office, Worker } from '../types'
import { describe } from './describe'
import { SCENE_HEIGHT, SCENE_WIDTH, sceneSvg } from './scene'
import { EMPTY, clock, endTurn, finish, hire, refuse, seatAgent, setAct, settle, startTurn } from './state'

const PANE = 'ofis'
const office = atom({ plugin: 'ofis', key: 'office' } as const, EMPTY, { shape: 'office-2' })
/** Ayrıntısı açık olan kişi: 'boss', bir masanın kimliği ya da '' */
const open = atom({ plugin: 'ofis', key: 'open' } as const, '')
/** Dakikada bir artar; tahtadaki süre ve duvar saati böyle ilerler. */
const minute = atom({ plugin: 'ofis', key: 'minute' } as const, 0)

const ACT_ICON: Record<Act, string> = {
  idle: '☕',
  think: '💭',
  type: '⌨️',
  read: '📖',
  search: '🔎',
  hire: '🤝',
  error: '❗',
}

type Row = { key: string; name: string; who: Worker; summary: string; facts: string[] }

function rowsOf(o: Office): Row[] {
  const boss: Row = { key: 'boss', name: 'Müdür (Claude)', who: o.boss, summary: o.boss.label, facts: [`İş: ${o.job || 'henüz yok'}`] }
  if (o.startedAt !== undefined) boss.facts.push(`Başladı: ${clock(o.startedAt)}`)
  const crew = o.desks
    .filter(d => d.leftAt === undefined)
    .map(d => ({
      key: d.id,
      name: `Çalışan ${d.no}`,
      who: d,
      summary: `${d.label} · ${d.job}`,
      facts: [`Görev: ${d.job}`, `Uzmanlık: ${d.kind}`, d.seat < 0 ? 'Boş masa bekliyor' : `Masa: ${d.seat + 1}`],
    }))
  return [boss, ...crew]
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'ofis', description: 'Claude’un çalışmasını ofis sahnesi olarak gösteren paneli açar' })
    void $.ui.open({ id: PANE, title: 'Ofis' })
    $.clock.every(60_000, () => update($, minute, m => m + 1))
    return next(e)
  })

  on('command.run', { command: 'ofis' }, async $ => {
    const res = await $.ui.open({ id: PANE, title: 'Ofis' })
    return { text: res.isPlaced ? 'Ofis paneli açıldı.' : `Ofis paneli bu ekranda yerleştirilemedi. Uygulamanın cevabı: ${res.reason}` }
  })

  on('turn.start', async ($, e, next) => {
    if (!e.agentId) await update($, office, o => startTurn(o, Date.now(), e.text))
    return next(e)
  })

  // Yan ajanın bitişi de bu olayla gelir: kendi turu tamamlanır.
  on('turn.complete', async ($, e, next) => {
    const { agentId, reason } = e
    await update($, office, o => (agentId ? finish(o, Date.now(), agentId, reason) : endTurn(o, Date.now(), reason)))
    return next(e)
  })

  // `next`, ajan bitince değil başlayınca döner.
  on('agent.spawn', async ($, e, next) => {
    const now = Date.now()
    const id = `${e.tool_use_id}:${now}:${Math.random().toString(36).slice(2, 7)}`
    await update($, office, o => hire(o, now, { id, job: e.description, kind: e.subagentType }))
    const res = await next(e)
    await update($, office, o => (res.deny === undefined ? seatAgent(o, id, res.agentId) : refuse(o, id)))
    return res
  }).catch(async ($, e, next) => next(e))

  on('tool.call', async ($, e, next) => {
    const [act, label] = describe(e.tool, e as unknown as Record<string, unknown>)
    const { agentId } = e
    await update($, office, o => setAct(o, Date.now(), agentId, act, label))
    const ran = await next(e)
    const isError = ran.deny !== undefined || ran.isError === true
    await update($, office, o => settle(o, Date.now(), agentId, isError))
    return ran
  }).catch(async ($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const o = await read($, office)
    const shown = await read($, open)
    await read($, minute)
    const rows = rowsOf(o)
    const { Box, Text, Button } = $.ui.resolve(e)

    const list = (
      <Box flexDirection="column">
        {rows.map(row => (
          <Box flexDirection="column">
            <Button key={row.key} plain onPress={() => update($, open, k => (k === row.key ? '' : row.key))}>
              {`${shown === row.key ? '▾' : '▸'} ${ACT_ICON[row.who.act]} ${row.name}: ${row.summary}`}
            </Button>
            {shown === row.key && (
              <Box flexDirection="column" paddingLeft={3}>
                {[...row.facts, `Adım sayısı: ${row.who.calls}`].map(t => (
                  <Text>{t}</Text>
                ))}
                {row.who.steps.length > 0 && <Text bold>Son adımlar</Text>}
                {[...row.who.steps].reverse().map(t => (
                  <Text dimColor>{t}</Text>
                ))}
              </Box>
            )}
          </Box>
        ))}
      </Box>
    )
    const log = (
      <Box flexDirection="column">
        {o.log.length === 0 && <Text dimColor>Ofis yeni açıldı. Bir iş verin, müdür masasına geçsin.</Text>}
        {o.log
          .slice(-5)
          .reverse()
          .map(t => (
            <Text dimColor>{t}</Text>
          ))}
      </Box>
    )
    if (e.surface === 'terminal') {
      return (
        <Box flexDirection="column">
          {list}
          {log}
        </Box>
      )
    }
    const { Svg } = $.ui.resolve(e)
    return (
      <Box flexDirection="column" gap={1}>
        <Svg source={sceneSvg(o, Date.now())} width={SCENE_WIDTH} height={SCENE_HEIGHT} alt={rows.map(row => `${row.name}: ${row.summary}`).join('. ')} isInteractive />
        {list}
        {log}
      </Box>
    )
  })
}
