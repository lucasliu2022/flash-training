import { DAY_MS } from '@/lib/date'
import type { SrsCardState, SrsMap } from '@/lib/types'

export type Quality = 0 | 1 | 2 | 3 | 4 | 5

/** 掌握判定默认连续答对次数 */
export const DEFAULT_MASTERY_STREAK = 3

/** 新词的初始 SRS 状态 */
export function createCard(now: number = Date.now()): SrsCardState {
  return {
    repetition: 0,
    interval: 0,
    easeFactor: 2.5,
    dueAt: now,
    lapses: 0,
    reps: 0,
    lastReviewedAt: null,
    correctStreak: 0,
    learned: false,
    mastered: false,
  }
}

/**
 * 简化 SM-2：
 * - quality < 3：记住失败，重置连续次数，间隔 1 天，遗忘次数 +1
 * - quality >= 3：间隔 1 天 → 6 天 → interval * easeFactor
 * - easeFactor 按 SM-2 公式更新，下限 1.3
 */
export function reviewCard(
  card: SrsCardState,
  quality: Quality,
  now: number = Date.now(),
  masteryTarget: number = DEFAULT_MASTERY_STREAK,
): SrsCardState {
  const q = quality

  if (q < 3) {
    return {
      ...card,
      repetition: 0,
      interval: 1,
      lapses: card.lapses + 1,
      reps: card.reps + 1,
      dueAt: now + DAY_MS,
      lastReviewedAt: now,
      correctStreak: 0,
    }
  }

  let interval: number
  if (card.repetition === 0) interval = 1
  else if (card.repetition === 1) interval = 6
  else interval = Math.round(card.interval * card.easeFactor)

  const easeFactor = Math.max(
    1.3,
    card.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)),
  )

  const correctStreak = card.correctStreak + 1

  return {
    ...card,
    repetition: card.repetition + 1,
    interval: Math.max(1, interval),
    easeFactor,
    reps: card.reps + 1,
    dueAt: now + Math.max(1, interval) * DAY_MS,
    lastReviewedAt: now,
    correctStreak,
    learned: true,
    mastered: card.mastered || correctStreak >= masteryTarget,
  }
}

/** 答案 + 用时 → SM-2 质量分（0–5） */
export function qualityFromAnswer(correct: boolean, elapsedMs: number): Quality {
  if (!correct) return 1
  if (elapsedMs <= 2500) return 5
  if (elapsedMs <= 5000) return 4
  return 3
}

/** 在 SRS 映射上对某个词执行一次复习（纯函数） */
export function applyReview(
  srs: SrsMap,
  wordId: string,
  correct: boolean,
  elapsedMs: number,
  now: number = Date.now(),
  masteryTarget: number = DEFAULT_MASTERY_STREAK,
): SrsMap {
  const card = srs[wordId] ?? createCard(now)
  const quality = qualityFromAnswer(correct, elapsedMs)
  const next = reviewCard(card, quality, now, masteryTarget)
  // 答对时保证 learned 为 true；即使 masteryTarget 未达到也记为已学
  return { ...srs, [wordId]: next }
}

/** 到期词（已学过且 dueAt <= now），按到期时间升序 */
export function getDueWordIds(srs: SrsMap, now: number = Date.now()): string[] {
  return Object.entries(srs)
    .filter(([, card]) => card.learned && card.dueAt <= now)
    .sort((a, b) => a[1].dueAt - b[1].dueAt)
    .map(([id]) => id)
}

export function countLearned(srs: SrsMap): number {
  return Object.values(srs).filter((c) => c.learned).length
}

export function countMastered(srs: SrsMap): number {
  return Object.values(srs).filter((c) => c.mastered).length
}
