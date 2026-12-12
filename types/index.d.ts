export type Act = 'idle' | 'think' | 'type' | 'read' | 'search' | 'done' | 'hire'
export type Desk = { id: string; no: number; job: string; act: Act; label: string; agentId?: string; isDone?: boolean }
export type Office = { boss: { act: Act; label: string }; desks: Desk[]; log: string[]; hired: number }

declare module 'claude-code' {
  interface PluginState {
    ofis: { office: Shaped<Office> }
  }
}
