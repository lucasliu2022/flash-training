import { ACHIEVEMENT_MAP } from '@/lib/data/achievements'
import { todayStr, weekKey, yesterdayStr } from '@/lib/date'
import { countLearned, countMastered } from '@/lib/srs/sm2'
import type {
  Achievement,
  FlashSpeed,
  ProgressState,
  SessionMode,
  SettingsState,
  SrsMap,
} from '@/lib/types'

export const PROGRESS_VERSION = 1
export const SETTINGS_VERSION = 1
export const DEFAULT_DAILY_GOAL = 20

export function createDefaultProgress(now: number = Date.now()): ProgressState {
  return {
    version: PROGRESS_VERSION,
    levelStars: {},
    lastPlayedLevelId: null,
    streakDays: 0,
    lastActiveDate: null,
    totalCorrect: 0,
    totalAnswered: 0,
    todayDate: todayStr(now),
    todayCorrect: 0,
    dailyGoal: DEFAULT_DAILY_GOAL,
    weekKey: weekKey(now),
    weekScore: 0,
    bestSpeedScore: 0,
    bestSpellScore: 0,
    speedRunsDate: todayStr(now),
    speedRunsToday: 0,
    achievements: [],
    pro: false,
    updatedAt: now,
  }
}

export function createDefaultSettings(now: number = Date.now()): SettingsState {
  return {
    version: SETTINGS_VERSION,
    flashSpeed: 'normal',
    soundEnabled: true,
    darkMode: false,
    updatedAt: now,
  }
}

/** 归一化进度：补齐历史字段 + 跨天/跨周重置（todayCorrect / weekScore / speedRuns） */
export function normalizeProgress(
  input: Partial<ProgressState> | null | undefined,
  now: number = Date.now(),
): ProgressState {
  const base = createDefaultProgress(now)
  const merged: ProgressState = { ...base, ...(input ?? {}) }

  if (!merged.levelStars || typeof merged.levelStars !== 'object') merged.levelStars = {}
  if (!Array.isArray(merged.achievements)) merged.achievements = []
  merged.version = PROGRESS_VERSION
  merged.streakDays = Number.isFinite(merged.streakDays) ? Math.max(0, merged.streakDays) : 0
  merged.totalCorrect = Number.isFinite(merged.totalCorrect) ? Math.max(0, merged.totalCorrect) : 0
  merged.totalAnswered = Number.isFinite(merged.totalAnswered) ? Math.max(0, merged.totalAnswered) : 0
  merged.bestSpeedScore = Number.isFinite(merged.bestSpeedScore) ? Math.max(0, merged.bestSpeedScore) : 0
  merged.bestSpellScore = Number.isFinite(merged.bestSpellScore) ? Math.max(0, merged.bestSpellScore) : 0
  merged.pro = Boolean(merged.pro)
  merged.dailyGoal =
    Number.isFinite(merged.dailyGoal) && merged.dailyGoal > 0 ? merged.dailyGoal : DEFAULT_DAILY_GOAL

  const today = todayStr(now)
  if (merged.todayDate !== today) {
    merged.todayDate = today
    merged.todayCorrect = 0
  }
  if (merged.speedRunsDate !== today) {
    merged.speedRunsDate = today
    merged.speedRunsToday = 0
  }
  const wk = weekKey(now)
  if (merged.weekKey !== wk) {
    merged.weekKey = wk
    merged.weekScore = 0
  }
  return merged
}

const FLASH_SPEEDS: FlashSpeed[] = ['slow', 'normal', 'fast', 'turbo']

export function normalizeSettings(
  input: Partial<SettingsState> | null | undefined,
  now: number = Date.now(),
): SettingsState {
  const base = createDefaultSettings(now)
  const merged: SettingsState = { ...base, ...(input ?? {}) }
  if (!FLASH_SPEEDS.includes(merged.flashSpeed)) merged.flashSpeed = 'normal'
  merged.soundEnabled = Boolean(merged.soundEnabled)
  merged.darkMode = Boolean(merged.darkMode)
  merged.version = SETTINGS_VERSION
  if (!Number.isFinite(merged.updatedAt)) merged.updatedAt = now
  return merged
}

/** 记录一次答题：累计正确率、今日答对、周积分 */
export function recordAnswerInProgress(
  progress: ProgressState,
  opts: { correct: boolean; scoreDelta: number; now?: number },
): ProgressState {
  const now = opts.now ?? Date.now()
  const p = normalizeProgress(progress, now)
  if (!opts.correct && opts.scoreDelta === 0) {
    return {
      ...p,
      totalAnswered: p.totalAnswered + 1,
      updatedAt: now,
    }
  }
  return {
    ...p,
    totalAnswered: p.totalAnswered + 1,
    totalCorrect: p.totalCorrect + (opts.correct ? 1 : 0),
    todayCorrect: p.todayCorrect + (opts.correct ? 1 : 0),
    weekScore: p.weekScore + Math.max(0, opts.scoreDelta),
    updatedAt: now,
  }
}

/** 打卡连胜：今天已打卡不变；昨天打过 → +1；否则重置为 1 */
export function touchStreak(progress: ProgressState, now: number = Date.now()): ProgressState {
  const p = normalizeProgress(progress, now)
  const today = todayStr(now)
  if (p.lastActiveDate === today) {
    return { ...p, updatedAt: now }
  }
  const nextStreak = p.lastActiveDate === yesterdayStr(now) ? p.streakDays + 1 : 1
  return {
    ...p,
    streakDays: nextStreak,
    lastActiveDate: today,
    updatedAt: now,
  }
}

/** 关卡通关：更新最高星级、上次关卡、连胜 */
export function recordLevelComplete(
  progress: ProgressState,
  levelId: string,
  stars: number,
  now: number = Date.now(),
): ProgressState {
  const p = touchStreak(progress, now)
  const prev = p.levelStars[levelId] ?? 0
  return {
    ...p,
    levelStars: { ...p.levelStars, [levelId]: Math.max(prev, stars) },
    lastPlayedLevelId: levelId,
    updatedAt: now,
  }
}

/** 极速挑战结束：更新最佳分数 + 今日次数 + 连胜 */
export function recordSpeedResult(
  progress: ProgressState,
  score: number,
  now: number = Date.now(),
): ProgressState {
  const p = touchStreak(progress, now)
  return {
    ...p,
    bestSpeedScore: Math.max(p.bestSpeedScore, score),
    speedRunsToday: p.speedRunsToday + 1,
    speedRunsDate: todayStr(now),
    updatedAt: now,
  }
}

/** 拼写挑战结束：更新最佳分数 + 连胜 */
export function recordSpellResult(
  progress: ProgressState,
  score: number,
  now: number = Date.now(),
): ProgressState {
  const p = touchStreak(progress, now)
  return {
    ...p,
    bestSpellScore: Math.max(p.bestSpellScore, score),
    updatedAt: now,
  }
}

export interface AchievementContext {
  mode: SessionMode
  stars?: number
  maxCombo?: number
  correct?: number
  score?: number
}

/** 根据当前进度/SRS 与本次会话数据评估新解锁的成就 */
export function evaluateAchievements(
  progress: ProgressState,
  srs: SrsMap,
  ctx: AchievementContext,
  now: number = Date.now(),
): { progress: ProgressState; unlocked: Achievement[] } {
  const owned = new Set(progress.achievements)
  const unlocked: Achievement[] = []

  const tryUnlock = (id: string, condition: boolean) => {
    if (condition && !owned.has(id)) {
      owned.add(id)
      const achievement = ACHIEVEMENT_MAP[id]
      if (achievement) unlocked.push(achievement)
    }
  }

  tryUnlock('first_clear', ctx.mode === 'level' && (ctx.stars ?? 0) >= 1)
  tryUnlock('three_stars', ctx.mode === 'level' && (ctx.stars ?? 0) >= 3)
  tryUnlock('combo_10', (ctx.maxCombo ?? 0) >= 10)
  tryUnlock('combo_20', (ctx.maxCombo ?? 0) >= 20)
  tryUnlock('streak_3', progress.streakDays >= 3)
  tryUnlock('streak_7', progress.streakDays >= 7)
  tryUnlock('words_50', countLearned(srs) >= 50)
  tryUnlock('master_50', countMastered(srs) >= 50)
  tryUnlock(
    'speed_200',
    progress.bestSpeedScore >= 200 || (ctx.mode === 'speed' && (ctx.score ?? 0) >= 200),
  )
  tryUnlock('spell_8', ctx.mode === 'spell' && (ctx.correct ?? 0) >= 8)

  if (unlocked.length === 0) return { progress, unlocked }
  return {
    progress: { ...progress, achievements: Array.from(owned), updatedAt: now },
    unlocked,
  }
}

export function getOverallAccuracy(progress: ProgressState): number {
  if (progress.totalAnswered <= 0) return 0
  return progress.totalCorrect / progress.totalAnswered
}

export function getDailyProgress(progress: ProgressState): { current: number; goal: number; ratio: number } {
  const goal = Math.max(1, progress.dailyGoal)
  const current = Math.min(progress.todayCorrect, goal)
  return { current, goal, ratio: current / goal }
}
