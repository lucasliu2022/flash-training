import { LEVELS, LEVEL_MAP, THEME_MAP, getThemeLevels } from '@/lib/data'
import type { Level, ProgressState, Theme } from '@/lib/types'

export type LockReason = 'pro' | 'previous' | null

/** 主题是否已解锁：Pro 主题需要订阅（演示） */
export function isThemeUnlocked(theme: Theme, progress: ProgressState): boolean {
  return !theme.pro || progress.pro
}

/** 关卡锁定原因：'pro'（主题需订阅）/ 'previous'（需先通关上一关）/ null（已解锁） */
export function getLevelLockReason(level: Level, progress: ProgressState): LockReason {
  const theme = THEME_MAP[level.themeId]
  if (theme && !isThemeUnlocked(theme, progress)) return 'pro'
  if (level.order > 0) {
    const prev = getThemeLevels(level.themeId)[level.order - 1]
    if (prev && (progress.levelStars[prev.id] ?? 0) < 1) return 'previous'
  }
  return null
}

export function isLevelUnlocked(level: Level, progress: ProgressState): boolean {
  return getLevelLockReason(level, progress) === null
}

/** 同一主题内的上一关 */
export function getPreviousLevel(level: Level): Level | null {
  if (level.order <= 0) return null
  return getThemeLevels(level.themeId)[level.order - 1] ?? null
}

/** 全局关卡顺序（主题顺序 × 主题内难度顺序） */
export const ORDERED_LEVELS: Level[] = (() => {
  const seen = new Set<string>()
  const ordered: Level[] = []
  for (const level of LEVELS) {
    if (seen.has(level.id)) continue
    seen.add(level.id)
    ordered.push(level)
  }
  return ordered
})()

/**
 * 推荐下一关：
 * 1. 优先当前已解锁且尚未通关（0 星）的最靠前关卡
 * 2. 其次上次游玩的关卡（若已解锁）
 * 3. 其次已解锁但未满 3 星的关卡
 * 4. 兜底：第一个已解锁关卡
 */
export function getRecommendedLevel(progress: ProgressState): Level {
  const firstUncleared = ORDERED_LEVELS.find(
    (level) => isLevelUnlocked(level, progress) && (progress.levelStars[level.id] ?? 0) === 0,
  )
  if (firstUncleared) return firstUncleared

  const last = progress.lastPlayedLevelId ? LEVEL_MAP[progress.lastPlayedLevelId] : null
  if (last && isLevelUnlocked(last, progress)) return last

  const notMaxed = ORDERED_LEVELS.find(
    (level) => isLevelUnlocked(level, progress) && (progress.levelStars[level.id] ?? 0) < 3,
  )
  if (notMaxed) return notMaxed

  return (
    ORDERED_LEVELS.find((level) => isLevelUnlocked(level, progress)) ??
    LEVEL_MAP['daily-beginner']
  )
}
