import type { FlashSpeed, SrsCardState } from '@/lib/types'

export const FLASH_MIN_MS = 800
export const FLASH_MAX_MS = 2000

/** 设置页"闪现速度"对应的时长倍率（越小越快） */
export const FLASH_SPEED_MULTIPLIER: Record<FlashSpeed, number> = {
  slow: 1.4,
  normal: 1,
  fast: 0.72,
  turbo: 0.5,
}

export const FLASH_SPEED_LABEL: Record<FlashSpeed, string> = {
  slow: '慢',
  normal: '标准',
  fast: '快',
  turbo: '极速',
}

/**
 * 自适应闪现时长：
 * - 新词 / 错词 → 接近 MAX_MS（给足识别时间）
 * - 强词（连续答对 + 复习次数多）→ 接近 MIN_MS（制造"秒懂"爽感）
 * - 再乘以用户设置的速度倍率
 */
export function computeFlashDuration(
  card: SrsCardState | undefined,
  speed: FlashSpeed = 'normal',
): number {
  const strength = card
    ? Math.min(1, (card.correctStreak + Math.min(card.reps, 6) * 0.5) / 6)
    : 0
  const base = FLASH_MAX_MS - (FLASH_MAX_MS - FLASH_MIN_MS) * strength
  const scaled = base * FLASH_SPEED_MULTIPLIER[speed]
  return Math.round(Math.max(450, Math.min(2800, scaled)))
}

/** 连击等级：驱动特效强度（0–3） */
export function comboTier(combo: number): number {
  if (combo >= 20) return 3
  if (combo >= 10) return 2
  if (combo >= 5) return 1
  return 0
}
