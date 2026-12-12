export type Act = 'idle' | 'think' | 'type' | 'read' | 'search' | 'hire' | 'error'
export type Worker = { act: Act; label: string; steps: string[]; calls: number; since: number }
export type Desk = Worker & {
  id: string
  no: number
  /** 0-5 arası masa; boş masa yoksa -1 */
  seat: number
  job: string
  kind: string
  agentId?: string
  /** Kapıdan girdiği an (ms) */
  enteredAt: number
  /** İşini bitirip masadan kalktığı an (ms) */
  leftAt?: number
}
export type Office = {
  boss: Worker
  desks: Desk[]
  log: string[]
  hired: number
  done: number
  errors: number
  job: string
  /** Müdürün sürmekte olan turunun başlangıcı */
  startedAt?: number
  /** Son turun süresi (ms) */
  lastMs?: number
  cheerAt?: number
}

declare module 'claude-code' {
  interface PluginState {
    ofis: { office: Shaped<Office>; open: string; minute: number }
  }
}
