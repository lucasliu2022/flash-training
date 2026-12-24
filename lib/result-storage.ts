import type { SessionResult } from '@/lib/types'

const LAST_RESULT_KEY = 'ft:last-result:v1'

/** 结算数据经 sessionStorage 从游戏页传到结算页（刷新即失效） */
export function saveLastResult(result: SessionResult): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(LAST_RESULT_KEY, JSON.stringify(result))
  } catch {
    // 忽略存储错误
  }
}

export function readLastResult(): SessionResult | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(LAST_RESULT_KEY)
    if (!raw) return null
    return JSON.parse(raw) as SessionResult
  } catch {
    return null
  }
}
