// Bir araç çağrısının ofisteki karşılığı.
import type { Act } from '../types'
import { cut } from './state'

const base = (p: unknown) => (typeof p === 'string' ? p.split(/[\\/]/).pop() || p : '')

export function describe(tool: string, input: Record<string, unknown>): [Act, string] {
  const f = cut(base(input.file_path ?? input.path ?? input.notebook_path), 32)
  switch (tool) {
    case 'Read':
      return ['read', f ? `Okuyor: ${f}` : 'Dosya okuyor']
    case 'Write':
      return ['type', f ? `Yazıyor: ${f}` : 'Dosya yazıyor']
    case 'Edit':
    case 'NotebookEdit':
      return ['type', f ? `Düzeltiyor: ${f}` : 'Dosya düzeltiyor']
    case 'Bash':
    case 'PowerShell':
      return ['type', typeof input.description === 'string' ? `Komut: ${cut(input.description, 34)}` : 'Komut çalıştırıyor']
    case 'Grep':
    case 'Glob':
      return ['search', typeof input.pattern === 'string' ? `Dosyalarda arıyor: ${cut(input.pattern, 24)}` : 'Dosyalarda arıyor']
    case 'WebSearch':
      return ['search', typeof input.query === 'string' ? `İnternette arıyor: ${cut(input.query, 30)}` : 'İnternette arıyor']
    case 'WebFetch':
      return ['read', 'Web sayfası okuyor']
    case 'Agent':
      return ['hire', 'Yeni çalışan çağırıyor']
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
  if (/update_plan|wrap_up/.test(tool)) return ['type', 'Planı güncelliyor']
  if (tool.startsWith('mcp__')) return ['type', 'Bağlı bir uygulamayı kullanıyor']
  return ['type', `Çalışıyor: ${cut(tool, 30)}`]
}
