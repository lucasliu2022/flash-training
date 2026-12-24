/** 答对基础分 */
export const BASE_SCORE = 10
/** 连击加分上限（按次数） */
export const MAX_COMBO_BONUS_STEPS = 20

/**
 * 答对得分：基础 10 分 + 连击加成（每次连击 +2，最多 +40）。
 * comboAfter 为本次答对后的连击数（1 = 第一题答对）。
 */
export function pointsForCorrect(comboAfter: number): number {
  const bonusSteps = Math.min(Math.max(comboAfter - 1, 0), MAX_COMBO_BONUS_STEPS)
  return BASE_SCORE + bonusSteps * 2
}

/**
 * 通关评星：
 * - 正确率 >= 90% → 3 星
 * - >= 75% → 2 星
 * - 通关 → 1 星
 */
export function starsForAccuracy(accuracy: number): number {
  if (accuracy >= 0.9) return 3
  if (accuracy >= 0.75) return 2
  return 1
}

export const SPEED_DURATION_MS = 60_000
export const SPELL_QUESTION_COUNT = 10
/** 免费用户每日极速挑战次数 */
export const FREE_SPEED_RUNS_PER_DAY = 3
