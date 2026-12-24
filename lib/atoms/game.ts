import { atom } from 'jotai'
import { pointsForCorrect } from '@/lib/game/scoring'
import { comboTier } from '@/lib/srs/rhythm'

/** ---------- 当前会话的实时游戏状态（不持久化） ---------- */

export const comboAtom = atom(0)
export const scoreAtom = atom(0)
export const maxComboAtom = atom(0)
export const pausedAtom = atom(false)

/** 派生原子：连击越高特效等级越高（0–3），驱动 ComboBadge / 光晕强度 */
export const comboTierAtom = atom((get) => comboTier(get(comboAtom)))

/** 写原子：答对 → 连击 +1，得分按连击加成，更新最大连击 */
export const markCorrectAtom = atom(null, (get, set) => {
  const nextCombo = get(comboAtom) + 1
  set(comboAtom, nextCombo)
  set(maxComboAtom, Math.max(get(maxComboAtom), nextCombo))
  set(scoreAtom, (s) => s + pointsForCorrect(nextCombo))
})

/** 写原子：答错 → 连击归零 */
export const markWrongAtom = atom(null, (_get, set) => {
  set(comboAtom, 0)
})

/** 写原子：重置整局统计 */
export const resetGameStatsAtom = atom(null, (_get, set) => {
  set(comboAtom, 0)
  set(scoreAtom, 0)
  set(maxComboAtom, 0)
  set(pausedAtom, false)
})
