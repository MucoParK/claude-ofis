import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'ofis',
  component: 'Pane',
  requestId: 'ofis',
  props: { title: 'Ofis', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

test('müdür ve çalışan panelde görünür', async ($, on) => {
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('agent.spawn', () => ({ model: 'x', agentId: 'ag1' }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.start({ text: 'iş', turnId: 't1' })
  await $.tool.call({ tool: 'Read', file_path: '/proje/index.html' })
  await $.agent.spawn({ tool_use_id: 'tu1', prompt: 'p', description: 'Notaları ara', subagentType: 'general-purpose' } as never)

  for (const surface of ['terminal', 'desktop', 'mobile', 'vscode'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /Müdür/ }))?.text).toContain('Müdür (Claude)')
    expect((await ui.find({ type: 'Text', text: /Çalışan 1/ }))?.text).toContain('Notaları ara')
    if (surface !== 'terminal') expect((await ui.find({ type: 'Svg' }))?.props).toMatchObject({ width: 480, height: 288 })
    await ui.unmount()
  }
})
