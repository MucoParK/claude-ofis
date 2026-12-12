// Ofisin durumu: hepsi saf fonksiyon, saat dışarıdan verilir.
import type { Act, Desk, Office, Worker } from '../types'

export const SEATS = 6
/** Kapıdan masaya yürüyüş */
export const ENTER_MS = 3000
/** Masadan müdüre, oradan kapıya yürüyüş */
export const EXIT_MS = 7000

export const EMPTY: Office = {
  boss: { act: 'idle', label: 'Masasında bekliyor', steps: [], calls: 0, since: 0 },
  desks: [],
  log: [],
  hired: 0,
  done: 0,
  errors: 0,
  job: '',
}

export const cut = (s: string, n = 48) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
export const clock = (now: number) => {
  const d = new Date(now)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const addLog = (o: Office, now: number, text: string): Office => ({ ...o, log: [...o.log, `${clock(now)}  ${text}`].slice(-8) })

const freeSeat = (desks: Desk[]) => {
  for (let i = 0; i < SEATS; i++) if (!desks.some(d => d.seat === i)) return i
  return -1
}

/** Kapıdan çıkanları siler, bekleyenleri boşalan masalara oturtur. */
export function tidy(o: Office, now: number): Office {
  let desks = o.desks.filter(d => d.leftAt === undefined || now - d.leftAt <= EXIT_MS)
  for (const d of desks) {
    if (d.seat >= 0 || d.leftAt !== undefined) continue
    const seat = freeSeat(desks)
    if (seat < 0) break
    desks = desks.map(x => (x.id === d.id ? { ...x, seat, enteredAt: now } : x))
  }
  return { ...o, desks }
}

function jobOf(text: string) {
  const first = text.trim().split('\n')[0]?.trim() ?? ''
  return !first || first.startsWith('<') ? 'Devam eden iş' : cut(first, 60)
}

export function startTurn(o: Office, now: number, text: string): Office {
  const job = jobOf(text)
  return addLog(
    { ...tidy(o, now), job, startedAt: now, cheerAt: undefined, boss: { act: 'think', label: 'Düşünüyor', steps: [], calls: 0, since: now } },
    now,
    'Müdür yeni bir işe başladı',
  )
}

export function endTurn(o: Office, now: number, reason: string): Office {
  const isOk = reason === 'answer'
  const text = isOk ? 'Müdür işi bitirdi' : reason === 'aborted' ? 'İş yarıda kesildi' : 'İş hatayla durdu'
  return addLog(
    {
      ...tidy(o, now),
      done: o.done + (isOk ? 1 : 0),
      cheerAt: isOk ? now : undefined,
      lastMs: o.startedAt === undefined ? o.lastMs : now - o.startedAt,
      startedAt: undefined,
      boss: { ...o.boss, act: 'idle', label: 'Kahve molası', since: now },
    },
    now,
    text,
  )
}

export function hire(o: Office, now: number, who: { id: string; job: string; kind: string }): Office {
  const t = tidy(o, now)
  const no = t.hired + 1
  const desk: Desk = {
    ...who,
    job: cut(who.job || 'Görev', 60),
    no,
    seat: freeSeat(t.desks),
    act: 'think',
    label: 'İşe başlıyor',
    steps: [],
    calls: 0,
    since: now,
    enteredAt: now,
  }
  return addLog({ ...t, hired: no, desks: [...t.desks, desk] }, now, `Çalışan ${no} geldi: ${cut(desk.job, 40)}`)
}

/** Başlayan ajanın kimliğini masasına yazar; aynı ajanın eski masasını kaldırır. */
export const seatAgent = (o: Office, id: string, agentId: string | undefined): Office => ({
  ...o,
  desks: o.desks.filter(d => d.id === id || !agentId || d.agentId !== agentId).map(d => (d.id === id ? { ...d, agentId } : d)),
})

export const refuse = (o: Office, id: string): Office => ({ ...o, desks: o.desks.filter(d => d.id !== id) })

function touch(o: Office, agentId: string | undefined, fn: <W extends Worker>(w: W) => W): Office {
  if (!agentId) return { ...o, boss: fn(o.boss) }
  return { ...o, desks: o.desks.map(d => (d.agentId === agentId && d.leftAt === undefined ? fn(d) : d)) }
}

export const setAct = (o: Office, now: number, agentId: string | undefined, act: Act, label: string): Office =>
  touch(tidy(o, now), agentId, w => ({
    ...w,
    act,
    label,
    since: now,
    calls: w.calls + 1,
    steps: [...w.steps, `${clock(now)}  ${label}`].slice(-5),
  }))

export function settle(o: Office, now: number, agentId: string | undefined, isError: boolean): Office {
  const n = touch(o, agentId, w => ({ ...w, act: isError ? 'error' : 'think', label: isError ? 'Hata çıktı, tekrar bakıyor' : 'Düşünüyor', since: now }))
  return isError ? { ...n, errors: n.errors + 1 } : n
}

export function finish(o: Office, now: number, agentId: string, reason: string): Office {
  const t = tidy(o, now)
  const who = t.desks.find(d => d.agentId === agentId && d.leftAt === undefined)
  if (!who) return t
  const text = reason === 'answer' ? 'işini teslim etti' : 'işi yarıda bıraktı'
  return addLog({ ...t, desks: t.desks.map(d => (d === who ? { ...d, leftAt: now, label: text } : d)) }, now, `Çalışan ${who.no} ${text}`)
}
