import { expect, mock, test } from 'claude-code/testing'

const PANE = {
  plugin: 'ofis',
  component: 'Pane',
  requestId: 'ofis',
  props: { title: 'Ofis', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

const SURFACES = ['terminal', 'desktop', 'mobile', 'vscode'] as const

test('çalışan bitene kadar listede kalır, tıklanınca ayrıntısı açılır', async ($, on) => {
  mock.clock(on)
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.spawn', () => ({ model: 'x', agentId: 'ag1' }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.start({ text: 'iş', turnId: 't1' })
  await $.agent.spawn({ tool_use_id: 'tu1', prompt: 'p', description: 'Notaları ara', subagentType: 'Explore' } as never)
  await $.tool.call({ tool: 'Read', file_path: '/proje/index.html', agentId: 'ag1' } as never)

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface })
    const row = await ui.find({ type: 'Button', text: /Çalışan 1/ })
    expect(row?.text).toContain('Notaları ara')
    expect(await ui.find({ type: 'Text', text: /Uzmanlık/ })).toBeFalsy()
    const key = (row?.props as { key?: string } | undefined)?.key ?? row?.key
    await ui.press({ key: key as string })
    expect((await ui.find({ type: 'Text', text: /Uzmanlık/ }))?.text).toBe('Uzmanlık: Explore')
    expect((await ui.find({ type: 'Text', text: /Okuyor/ }))?.text).toContain('index.html')
    await ui.press({ key: key as string })
    if (surface !== 'terminal') expect((await ui.find({ type: 'Svg' }))?.props).toMatchObject({ width: 480, height: 300 })
    await ui.unmount()
  }

  await $.turn.complete({ answer: 'tamam', durationMs: 1, isAborted: false, turnId: 't2', agentId: 'ag1', reason: 'answer' } as never)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Button', text: /Çalışan 1/ })).toBeFalsy()
  expect((await ui.find({ type: 'Text', text: /teslim etti/ }))?.text).toContain('Çalışan 1')
  await ui.unmount()
})

test('hata veren adım panelde görünür', async ($, on) => {
  on('tool.call', () => ({ deny: 'olmaz' }))
  await $.tool.call({ tool: 'Bash', command: 'x' })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Button', text: /Müdür/ }))?.text).toContain('Hata çıktı')
  await ui.unmount()
})

test('eski sürümün sakladığı durum paneli bozmaz', async ($, on) => {
  on('state.get', () => ({ value: { value: { boss: { act: 'done' }, desks: [{}] }, version: 1 } }))
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Button', text: /Müdür/ }))?.text).toContain('Masasında bekliyor')
  await ui.unmount()
})
