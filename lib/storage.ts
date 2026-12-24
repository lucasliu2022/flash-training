import { createCard } from '@/lib/srs/sm2'
import type { SrsCardState, SrsMap } from '@/lib/types'

export function safeGetItem(key: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function safeSetItem(key: string, value: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // 隐私模式或配额不足：静默失败，应用仍可在内存中运行
  }
}

export function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

/** 清除指定的 localStorage 键（重置本地数据用） */
export function clearLocalStorageKeys(keys: readonly string[]): void {
  if (typeof window === 'undefined') return
  try {
    for (const key of keys) window.localStorage.removeItem(key)
  } catch {
    // 忽略隐私模式下的存储访问错误
  }
}

function num(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

/** 防御式清洗 localStorage 中的 SRS 数据（兼容旧版本 / 损坏数据） */
export function sanitizeSrs(raw: unknown): SrsMap {
  const out: SrsMap = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [wordId, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue
    const c = value as Partial<SrsCardState>
    const base = createCard(0)
    out[wordId] = {
      repetition: Math.max(0, Math.floor(num(c.repetition, base.repetition))),
      interval: Math.max(0, num(c.interval, base.interval)),
      easeFactor: Math.max(1.3, num(c.easeFactor, base.easeFactor)),
      dueAt: num(c.dueAt, base.dueAt),
      lapses: Math.max(0, Math.floor(num(c.lapses, base.lapses))),
      reps: Math.max(0, Math.floor(num(c.reps, base.reps))),
      lastReviewedAt: typeof c.lastReviewedAt === 'number' ? c.lastReviewedAt : null,
      correctStreak: Math.max(0, Math.floor(num(c.correctStreak, base.correctStreak))),
      learned: Boolean(c.learned),
      mastered: Boolean(c.mastered),
    }
  }
  return out
}
