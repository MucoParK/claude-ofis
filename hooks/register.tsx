import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Act, Desk, Office } from '../types'
import { officeSvg, SCENE_HEIGHT, SCENE_WIDTH } from './office'

const PANE = 'ofis'
const EMPTY: Office = { boss: { act: 'idle', label: 'Masasında bekliyor' }, desks: [], log: [], hired: 0 }
const office = atom({ plugin: 'ofis', key: 'office' } as const, EMPTY, { shape: 'office-1' })

const base = (p: unknown) => (typeof p === 'string' ? p.split('/').pop() || p : '')
const cut = (s: string, n = 48) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
const clock = () => {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function describe(tool: string, input: Record<string, unknown>): [Act, string] {
  const f = base(input.file_path ?? input.path ?? input.notebook_path)
  switch (tool) {
    case 'Read':
      return ['read', f ? `Okuyor: ${f}` : 'Dosya okuyor']
    case 'Write':
      return ['type', f ? `Yazıyor: ${f}` : 'Dosya yazıyor']
    case 'Edit':
    case 'NotebookEdit':
      return ['type', f ? `Düzeltiyor: ${f}` : 'Dosya düzeltiyor']
    case 'Bash':
      return ['type', 'Komut çalıştırıyor']
    case 'Grep':
    case 'Glob':
      return ['search', 'Dosyalarda arıyor']
    case 'WebSearch':
      return ['search', typeof input.query === 'string' ? `İnternette arıyor: ${cut(input.query, 30)}` : 'İnternette arıyor']
    case 'WebFetch':
      return ['read', 'Web sayfası okuyor']
    case 'Agent':
      return ['hire', 'Yeni çalışan işe alıyor']
    case 'Skill':
      return ['read', 'Beceri kitabını açıyor']
    case 'ToolSearch':
      return ['search', 'Alet çantasını karıştırıyor']
    case 'AskUserQuestion':
      return ['think', 'Size soru soruyor']
    case 'TaskCreate':
    case 'TaskUpdate':
      return ['type', 'Yapılacaklar listesini yazıyor']
    case 'SendUserFile':
      return ['type', 'Size dosya gönderiyor']
  }
  if (/publish|edit_version|declare_capabilities/.test(tool)) return ['type', 'Sayfayı yayınlıyor']
  if (tool.startsWith('mcp__')) return ['type', 'Bağlı bir uygulamayı kullanıyor']
  return ['type', `Çalışıyor: ${tool}`]
}

const addLog = (o: Office, text: string): Office => ({ ...o, log: [...o.log, `${clock()}  ${text}`].slice(-8) })

const ACT_ICON: Record<Act, string> = {
  idle: '☕',
  think: '💭',
  type: '⌨️',
  read: '📖',
  search: '🔎',
  done: '✅',
  hire: '🤝',
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'ofis', description: 'Claude’un çalışmasını ofis sahnesi olarak gösteren paneli açar' })
    void $.ui.open({ id: PANE, title: 'Ofis' })
    return next(e)
  })

  on('command.run', { command: 'ofis' }, async $ => {
    const r = await $.ui.open({ id: PANE, title: 'Ofis' })
    return { text: r.isPlaced ? 'Ofis paneli açıldı.' : `Ofis paneli bu ekranda yerleştirilemedi. Uygulamanın cevabı: ${r.reason}` }
  })

  // Müdürün yeni turu: masası dolar, işini bitiren çalışanlar ofisten ayrılır
  on('turn.start', async ($, e, next) => {
    if (!e.agentId) {
      await update($, office, o => {
        const gone = o.desks.filter(d => d.isDone)
        let n: Office = { ...o, boss: { act: 'think', label: 'Düşünüyor' }, desks: o.desks.filter(d => !d.isDone) }
        if (gone.length) n = addLog(n, `${gone.map(d => `Çalışan ${d.no}`).join(', ')} işini teslim edip ayrıldı`)
        return addLog(n, 'Müdür yeni bir işe başladı')
      })
    }
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (!e.agentId) await update($, office, o => addLog({ ...o, boss: { act: 'idle', label: 'Kahve molası' } }, 'Müdür işi bitirdi'))
    return next(e)
  })

  // Yeni çalışan: yan ajan başladığında masaya oturur, bitince sevinir
  on('agent.spawn', async ($, e, next) => {
    const id = e.tool_use_id
    let no = 0
    await update($, office, o => {
      no = o.hired + 1
      const d: Desk = { id, no, job: cut(e.description || 'Görev', 40), act: 'think', label: 'İşe başlıyor' }
      return addLog({ ...o, hired: no, desks: [...o.desks, d] }, `Çalışan ${no} işe alındı: ${d.job}`)
    })
    const res = await next(e)
    await update($, office, o =>
      addLog(
        {
          ...o,
          desks: o.desks.map(d => (d.id === id ? { ...d, act: 'done' as Act, label: 'İşi teslim etti', isDone: true, agentId: d.agentId ?? res.agentId } : d)),
        },
        `Çalışan ${no} işini bitirdi`,
      ),
    )
    return res
  }).catch(async ($, e, next) => next(e))

  on('tool.call', async ($, e, next) => {
    const input = ((e as { input?: unknown }).input ?? {}) as Record<string, unknown>
    const [act, label] = describe(e.tool, input)
    const agentId = e.agentId
    const set = (o: Office, a: Act, l: string): Office => {
      if (!agentId) return { ...o, boss: { act: a, label: l } }
      let desks = o.desks
      if (!desks.some(d => d.agentId === agentId)) {
        const free = desks.find(d => !d.agentId && !d.isDone)
        if (free) desks = desks.map(d => (d === free ? { ...d, agentId } : d))
        else return o
      }
      return { ...o, desks: desks.map(d => (d.agentId === agentId && !d.isDone ? { ...d, act: a, label: l } : d)) }
    }
    await update($, office, o => set(o, act, label))
    const ran = await next(e)
    await update($, office, o => set(o, 'think', 'Düşünüyor'))
    return ran
  }).catch(async ($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const o = await read($, office)
    const line = (who: string, act: Act, text: string) => `${ACT_ICON[act]} ${who}: ${text}`
    const rows = [line('Müdür (Claude)', o.boss.act, o.boss.label), ...o.desks.map(d => line(`Çalışan ${d.no}`, d.act, `${d.label} · ${d.job}`))]
    if (e.surface === 'terminal') {
      const { Box, Text } = $.ui.resolve(e)
      return (
        <Box flexDirection="column">
          {rows.map(t => (
            <Text>{t}</Text>
          ))}
          {o.log.slice(-5).map(t => (
            <Text dimColor>{t}</Text>
          ))}
        </Box>
      )
    }
    const { Box, Text, Svg } = $.ui.resolve(e)
    return (
      <Box flexDirection="column" gap={1}>
        <Svg source={officeSvg(o)} width={SCENE_WIDTH} height={SCENE_HEIGHT} alt={rows.join('. ')} isInteractive />
        <Box flexDirection="column">
          {rows.map(t => (
            <Text bold={t.startsWith(ACT_ICON[o.boss.act] + ' Müdür')}>{t}</Text>
          ))}
        </Box>
        <Box flexDirection="column">
          {o.log.length === 0 && <Text dimColor>Ofis yeni açıldı. Bir iş verin, müdür masasına geçsin.</Text>}
          {o.log
            .slice(-5)
            .reverse()
            .map(t => (
              <Text dimColor>{t}</Text>
            ))}
        </Box>
      </Box>
    )
  })
}
