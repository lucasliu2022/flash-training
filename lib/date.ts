export const DAY_MS = 86_400_000

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** 本地时区日期字符串 YYYY-MM-DD */
export function dateStr(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayStr(now: number = Date.now()): string {
  return dateStr(new Date(now))
}

export function yesterdayStr(now: number = Date.now()): string {
  const d = new Date(now)
  d.setDate(d.getDate() - 1)
  return dateStr(d)
}

/** ISO 周键：YYYY-Www（周榜用） */
export function weekKey(now: number = Date.now()): string {
  const src = new Date(now)
  const date = new Date(Date.UTC(src.getFullYear(), src.getMonth(), src.getDate()))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7)
  return `${date.getUTCFullYear()}-W${pad(weekNo)}`
}

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return m > 0 ? `${m}分${pad(s)}秒` : `${s}秒`
}
