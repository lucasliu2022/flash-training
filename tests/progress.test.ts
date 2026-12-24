import assert from 'node:assert/strict'
import test from 'node:test'
import { weekKey } from '@/lib/date'
import {
  DEFAULT_DAILY_GOAL,
  PROGRESS_VERSION,
  SETTINGS_VERSION,
  createDefaultProgress,
  createDefaultSettings,
  evaluateAchievements,
  getDailyProgress,
  getOverallAccuracy,
  normalizeProgress,
  normalizeSettings,
  recordAnswerInProgress,
  recordLevelComplete,
  recordSpeedResult,
  recordSpellResult,
  touchStreak,
} from '@/lib/progress'
import { createCard } from '@/lib/srs/sm2'
import type { SrsMap } from '@/lib/types'

function localTime(y: number, m: number, d: number, h = 10): number {
  return new Date(y, m - 1, d, h, 0, 0, 0).getTime()
}

const T0 = localTime(2026, 3, 10)
const T1 = localTime(2026, 3, 11)
const T2 = localTime(2026, 3, 12)
const T_MISS = localTime(2026, 3, 15)

function cards(count: number, patch: Partial<ReturnType<typeof createCard>> = {}): SrsMap {
  const out: SrsMap = {}
  for (let i = 0; i < count; i++) out[`w${i}`] = { ...createCard(T0), learned: true, ...patch }
  return out
}

test('默认进度与设置', () => {
  const p = createDefaultProgress(T0)
  assert.equal(p.version, PROGRESS_VERSION)
  assert.deepEqual(p.levelStars, {})
  assert.equal(p.lastPlayedLevelId, null)
  assert.equal(p.streakDays, 0)
  assert.equal(p.lastActiveDate, null)
  assert.equal(p.totalCorrect, 0)
  assert.equal(p.totalAnswered, 0)
  assert.equal(p.todayCorrect, 0)
  assert.equal(p.dailyGoal, DEFAULT_DAILY_GOAL)
  assert.equal(p.weekKey, weekKey(T0))
  assert.equal(p.weekScore, 0)
  assert.equal(p.bestSpeedScore, 0)
  assert.equal(p.bestSpellScore, 0)
  assert.equal(p.speedRunsToday, 0)
  assert.deepEqual(p.achievements, [])
  assert.equal(p.pro, false)
  assert.equal(p.updatedAt, T0)

  const s = createDefaultSettings(T0)
  assert.equal(s.version, SETTINGS_VERSION)
  assert.equal(s.flashSpeed, 'normal')
  assert.equal(s.soundEnabled, true)
  assert.equal(s.darkMode, false)
  assert.equal(s.updatedAt, T0)
})

test('normalizeProgress：空输入补齐默认值', () => {
  const p = normalizeProgress(null, T0)
  assert.deepEqual(p, createDefaultProgress(T0))
  const p2 = normalizeProgress({ totalCorrect: 7 }, T0)
  assert.equal(p2.totalCorrect, 7)
  assert.equal(p2.dailyGoal, DEFAULT_DAILY_GOAL)
})

test('normalizeProgress：非法字段被纠正', () => {
  const p = normalizeProgress(
    {
      levelStars: 'bad' as unknown as Record<string, number>,
      achievements: 'bad' as unknown as string[],
      streakDays: -5,
      totalCorrect: Number.NaN,
      totalAnswered: -1,
      bestSpeedScore: Number.POSITIVE_INFINITY,
      bestSpellScore: -30,
      dailyGoal: 0,
      pro: 1 as unknown as boolean,
    },
    T0,
  )
  assert.deepEqual(p.levelStars, {})
  assert.deepEqual(p.achievements, [])
  assert.equal(p.streakDays, 0)
  assert.equal(p.totalCorrect, 0)
  assert.equal(p.totalAnswered, 0)
  assert.equal(p.bestSpeedScore, 0)
  assert.equal(p.bestSpellScore, 0)
  assert.equal(p.dailyGoal, DEFAULT_DAILY_GOAL)
  assert.equal(p.pro, true)
  assert.equal(p.version, PROGRESS_VERSION)
})

test('normalizeProgress：同一天/同一周保留计数', () => {
  const raw = {
    ...createDefaultProgress(T0),
    todayCorrect: 8,
    speedRunsToday: 2,
    weekScore: 120,
    streakDays: 4,
  }
  const p = normalizeProgress(raw, localTime(2026, 3, 10, 23))
  assert.equal(p.todayCorrect, 8)
  assert.equal(p.speedRunsToday, 2)
  assert.equal(p.weekScore, 120)
  assert.equal(p.streakDays, 4)
})

test('normalizeProgress：跨天重置今日答对与极速次数，跨周重置周分', () => {
  const raw = {
    ...createDefaultProgress(T0),
    todayCorrect: 8,
    speedRunsToday: 3,
    weekScore: 120,
    bestSpeedScore: 300,
  }
  // 次日（2026-03-11 周三，同一 ISO 周）
  const nextDay = normalizeProgress(raw, T1)
  assert.equal(nextDay.todayCorrect, 0)
  assert.equal(nextDay.speedRunsToday, 0)
  assert.equal(nextDay.todayDate, '2026-03-11')
  assert.equal(nextDay.speedRunsDate, '2026-03-11')
  assert.equal(nextDay.weekScore, 120)
  assert.equal(nextDay.weekKey, weekKey(T0))
  assert.equal(nextDay.bestSpeedScore, 300)

  // 下一周（2026-03-16 周一）
  const nextWeek = normalizeProgress(raw, localTime(2026, 3, 16))
  assert.equal(nextWeek.weekScore, 0)
  assert.equal(nextWeek.weekKey, weekKey(localTime(2026, 3, 16)))
  assert.equal(nextWeek.bestSpeedScore, 300)
})

test('normalizeSettings：默认值、非法速度回退、布尔归一', () => {
  assert.deepEqual(normalizeSettings(null, T0), createDefaultSettings(T0))
  const s = normalizeSettings(
    {
      flashSpeed: 'warp' as never,
      soundEnabled: 0 as unknown as boolean,
      darkMode: 1 as unknown as boolean,
    },
    T0,
  )
  assert.equal(s.flashSpeed, 'normal')
  assert.equal(s.soundEnabled, false)
  assert.equal(s.darkMode, true)
  assert.equal(s.version, SETTINGS_VERSION)
  assert.equal(s.updatedAt, T0)

  for (const speed of ['slow', 'normal', 'fast', 'turbo'] as const) {
    assert.equal(normalizeSettings({ flashSpeed: speed, updatedAt: T1 }, T0).flashSpeed, speed)
  }
})

test('recordAnswerInProgress：累计正确率、今日答对与周分', () => {
  let p = createDefaultProgress(T0)
  p = recordAnswerInProgress(p, { correct: true, scoreDelta: 14, now: T0 })
  assert.equal(p.totalAnswered, 1)
  assert.equal(p.totalCorrect, 1)
  assert.equal(p.todayCorrect, 1)
  assert.equal(p.weekScore, 14)
  assert.equal(p.updatedAt, T0)

  p = recordAnswerInProgress(p, { correct: false, scoreDelta: 0, now: T0 })
  assert.equal(p.totalAnswered, 2)
  assert.equal(p.totalCorrect, 1)
  assert.equal(p.todayCorrect, 1)
  assert.equal(p.weekScore, 14)

  // 负分不计入周分
  p = recordAnswerInProgress(p, { correct: true, scoreDelta: -99, now: T0 })
  assert.equal(p.weekScore, 14)
  assert.equal(p.todayCorrect, 2)
  assert.equal(p.totalCorrect, 2)
  assert.equal(getOverallAccuracy(p), 2 / 3)
})

test('recordAnswerInProgress：跨天自动重置今日答对后再累计', () => {
  const day1 = recordAnswerInProgress(createDefaultProgress(T0), {
    correct: true,
    scoreDelta: 20,
    now: T0,
  })
  const day2 = recordAnswerInProgress(day1, {
    correct: true,
    scoreDelta: 10,
    now: T1,
  })
  assert.equal(day2.todayCorrect, 1)
  assert.equal(day2.totalCorrect, 2)
  assert.equal(day2.totalAnswered, 2)
  assert.equal(day2.weekScore, 30)
})

test('touchStreak：首日 1 天、同日不变、连续 +1、断签重置为 1', () => {
  const p0 = createDefaultProgress(T0)
  const d1 = touchStreak(p0, T0)
  assert.equal(d1.streakDays, 1)
  assert.equal(d1.lastActiveDate, '2026-03-10')
  assert.equal(d1.updatedAt, T0)

  const sameDay = touchStreak(d1, localTime(2026, 3, 10, 22))
  assert.equal(sameDay.streakDays, 1)
  assert.equal(sameDay.lastActiveDate, '2026-03-10')

  const d2 = touchStreak(d1, T1)
  assert.equal(d2.streakDays, 2)
  assert.equal(d2.lastActiveDate, '2026-03-11')

  const d3 = touchStreak(d2, T2)
  assert.equal(d3.streakDays, 3)

  const afterMiss = touchStreak(d3, T_MISS)
  assert.equal(afterMiss.streakDays, 1)
  assert.equal(afterMiss.lastActiveDate, '2026-03-15')
})

test('recordLevelComplete：保留最高星级 + 记录上次关卡 + 打卡', () => {
  const p0 = createDefaultProgress(T0)
  const p1 = recordLevelComplete(p0, 'daily-beginner', 2, T0)
  assert.equal(p1.levelStars['daily-beginner'], 2)
  assert.equal(p1.lastPlayedLevelId, 'daily-beginner')
  assert.equal(p1.streakDays, 1)

  const p2 = recordLevelComplete(p1, 'daily-beginner', 1, T0)
  assert.equal(p2.levelStars['daily-beginner'], 2)
  const p3 = recordLevelComplete(p2, 'daily-beginner', 3, T1)
  assert.equal(p3.levelStars['daily-beginner'], 3)
  assert.equal(p3.streakDays, 2)
  assert.equal(p0.levelStars['daily-beginner'], undefined)

  const p4 = recordLevelComplete(p3, 'daily-intermediate', 1, T1)
  assert.equal(p4.lastPlayedLevelId, 'daily-intermediate')
  assert.equal(p4.levelStars['daily-beginner'], 3)
})

test('recordSpeedResult：保留最佳分、累计次数、跨天重置次数', () => {
  let p = createDefaultProgress(T0)
  p = recordSpeedResult(p, 150, T0)
  assert.equal(p.bestSpeedScore, 150)
  assert.equal(p.speedRunsToday, 1)
  assert.equal(p.speedRunsDate, '2026-03-10')
  assert.equal(p.streakDays, 1)

  p = recordSpeedResult(p, 90, T0)
  assert.equal(p.bestSpeedScore, 150)
  assert.equal(p.speedRunsToday, 2)

  p = recordSpeedResult(p, 260, T1)
  assert.equal(p.bestSpeedScore, 260)
  assert.equal(p.speedRunsToday, 1)
  assert.equal(p.speedRunsDate, '2026-03-11')
  assert.equal(p.streakDays, 2)
})

test('recordSpellResult：保留最佳拼写分并打卡', () => {
  let p = createDefaultProgress(T0)
  p = recordSpellResult(p, 120, T0)
  assert.equal(p.bestSpellScore, 120)
  assert.equal(p.streakDays, 1)
  p = recordSpellResult(p, 80, T1)
  assert.equal(p.bestSpellScore, 120)
  assert.equal(p.streakDays, 2)
})

test('evaluateAchievements：关卡星级与连击成就', () => {
  const base = createDefaultProgress(T0)
  const r1 = evaluateAchievements(base, {}, { mode: 'level', stars: 1, maxCombo: 9 }, T0)
  assert.deepEqual(r1.unlocked.map((a) => a.id), ['first_clear'])
  assert.deepEqual(r1.progress.achievements, ['first_clear'])

  // 再次评估不会重复解锁，但会解锁新条件
  const r2 = evaluateAchievements(
    r1.progress,
    {},
    { mode: 'level', stars: 3, maxCombo: 20 },
    T0,
  )
  assert.deepEqual(r2.unlocked.map((a) => a.id), ['three_stars', 'combo_10', 'combo_20'])
  assert.equal(new Set(r2.progress.achievements).size, 4)

  // 复习/极速模式不触发关卡星级成就；连击成就不限模式
  const r3 = evaluateAchievements(base, {}, { mode: 'review', stars: 3, maxCombo: 10 }, T0)
  assert.deepEqual(r3.unlocked.map((a) => a.id), ['combo_10'])
  const r4 = evaluateAchievements(base, {}, { mode: 'speed', maxCombo: 5 }, T0)
  assert.equal(r4.unlocked.length, 0)
  assert.equal(r4.progress, base)
})

test('evaluateAchievements：连胜、词汇量与模式专属成就', () => {
  const base = createDefaultProgress(T0)

  const streak = evaluateAchievements({ ...base, streakDays: 3 }, {}, { mode: 'level', stars: 1 }, T0)
  assert.deepEqual(streak.unlocked.map((a) => a.id), ['first_clear', 'streak_3'])
  const streak7 = evaluateAchievements({ ...base, streakDays: 7 }, {}, { mode: 'level', stars: 1 }, T0)
  assert.ok(streak7.unlocked.some((a) => a.id === 'streak_7'))

  const learned50 = evaluateAchievements(base, cards(50), { mode: 'level', stars: 1 }, T0)
  assert.ok(learned50.unlocked.some((a) => a.id === 'words_50'))
  assert.ok(!learned50.unlocked.some((a) => a.id === 'master_50'))

  const mastered50 = evaluateAchievements(
    base,
    cards(50, { mastered: true }),
    { mode: 'level', stars: 1 },
    T0,
  )
  assert.ok(mastered50.unlocked.some((a) => a.id === 'words_50'))
  assert.ok(mastered50.unlocked.some((a) => a.id === 'master_50'))

  const speed = evaluateAchievements(base, {}, { mode: 'speed', score: 200, maxCombo: 12 }, T0)
  assert.deepEqual(speed.unlocked.map((a) => a.id), ['combo_10', 'speed_200'])
  const speedLow = evaluateAchievements(base, {}, { mode: 'speed', score: 199 }, T0)
  assert.equal(speedLow.unlocked.length, 0)
  const speedBest = evaluateAchievements({ ...base, bestSpeedScore: 200 }, {}, { mode: 'review' }, T0)
  assert.deepEqual(speedBest.unlocked.map((a) => a.id), ['speed_200'])

  const spell = evaluateAchievements(base, {}, { mode: 'spell', correct: 8 }, T0)
  assert.deepEqual(spell.unlocked.map((a) => a.id), ['spell_8'])
  const spellLow = evaluateAchievements(base, {}, { mode: 'spell', correct: 7 }, T0)
  assert.equal(spellLow.unlocked.length, 0)
  // 非拼写模式即使 correct=10 也不解锁拼写成就
  const spellWrongMode = evaluateAchievements(base, {}, { mode: 'speed', correct: 10 }, T0)
  assert.equal(spellWrongMode.unlocked.length, 0)
})

test('getOverallAccuracy 与 getDailyProgress', () => {
  const base = createDefaultProgress(T0)
  assert.equal(getOverallAccuracy(base), 0)
  assert.equal(getOverallAccuracy({ ...base, totalCorrect: 3, totalAnswered: 4 }), 0.75)

  assert.deepEqual(getDailyProgress({ ...base, todayCorrect: 5, dailyGoal: 20 }), {
    current: 5,
    goal: 20,
    ratio: 0.25,
  })
  // 今日答对超过目标时按目标封顶
  assert.deepEqual(getDailyProgress({ ...base, todayCorrect: 30, dailyGoal: 20 }), {
    current: 20,
    goal: 20,
    ratio: 1,
  })
  // 非法目标按至少 1 处理
  assert.deepEqual(getDailyProgress({ ...base, todayCorrect: 2, dailyGoal: 0 }), {
    current: 1,
    goal: 1,
    ratio: 1,
  })
})
