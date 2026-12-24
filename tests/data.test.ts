import assert from 'node:assert/strict'
import test from 'node:test'
import {
  LEVEL_MAP,
  LEVELS,
  THEMES,
  WORDS,
  WORD_MAP,
  getLevelName,
  getLevelWords,
  getMasteryTarget,
  getNextLevel,
  getThemeLevels,
} from '@/lib/data'
import { ACHIEVEMENTS } from '@/lib/data/achievements'
import { createDefaultProgress, recordLevelComplete } from '@/lib/progress'
import {
  ORDERED_LEVELS,
  getLevelLockReason,
  getPreviousLevel,
  getRecommendedLevel,
  isLevelUnlocked,
} from '@/lib/unlock'

test('词库规模：4 主题 × 3 难度 × 15 词 = 180 词', () => {
  assert.equal(THEMES.length, 4)
  assert.equal(LEVELS.length, 12)
  assert.equal(WORDS.length, 180)
  for (const level of LEVELS) {
    assert.equal(level.wordIds.length, 15, `${level.id} 应有 15 个词`)
    assert.equal(getLevelWords(level.id).length, 15)
  }
  assert.equal(getLevelWords('not-a-level').length, 0)
})

test('单词 id、拼写唯一且字段完整', () => {
  const ids = WORDS.map((w) => w.id)
  const spellings = WORDS.map((w) => w.word.toLowerCase())
  assert.equal(new Set(ids).size, 180)
  assert.equal(new Set(spellings).size, 180)
  for (const word of WORDS) {
    assert.match(word.id, /^[a-z]+$/)
    assert.ok(word.word.length >= 2)
    assert.ok(word.phonetic.startsWith('/') && word.phonetic.endsWith('/'))
    assert.ok(word.meaning.length > 0)
    assert.ok(word.example.length > 0)
    assert.ok(word.exampleMeaning.length > 0)
    assert.ok(word.emoji.length > 0)
    assert.ok(word.pos.length > 0)
    assert.equal(WORD_MAP[word.id], word)
    assert.ok(LEVEL_MAP[`${word.theme}-${word.level}`])
  }
})

test('主题配置：免费主题 daily/food，Pro 主题 travel/work', () => {
  const proThemes = THEMES.filter((t) => t.pro).map((t) => t.id).sort()
  assert.deepEqual(proThemes, ['travel', 'work'])
  assert.equal(THEMES.filter((t) => !t.pro).length, 2)
  for (const theme of THEMES) {
    const levels = getThemeLevels(theme.id)
    assert.equal(levels.length, 3)
    assert.deepEqual(levels.map((l) => l.order), [0, 1, 2])
  }
})

test('关卡命名与进阶顺序', () => {
  assert.equal(getLevelName('daily-beginner'), '日常交际 · 入门')
  assert.equal(getLevelName('work-advanced'), '职场办公 · 高阶')
  assert.equal(getLevelName('nope'), '')
  assert.equal(ORDERED_LEVELS.length, 12)
  assert.equal(getNextLevel('daily-beginner')?.id, 'daily-intermediate')
  assert.equal(getNextLevel('daily-advanced')?.id, 'food-beginner')
  assert.equal(getNextLevel('work-advanced'), null)
  assert.equal(getPreviousLevel(LEVEL_MAP['daily-intermediate'])?.id, 'daily-beginner')
  assert.equal(getPreviousLevel(LEVEL_MAP['daily-beginner']), null)
})

test('掌握目标：高阶 3 次，其余 2 次', () => {
  assert.equal(getMasteryTarget('advanced'), 3)
  assert.equal(getMasteryTarget('intermediate'), 2)
  assert.equal(getMasteryTarget('beginner'), 2)
})

test('解锁规则：顺序解锁 + Pro 主题锁定', () => {
  const fresh = createDefaultProgress()
  assert.equal(isLevelUnlocked(LEVEL_MAP['daily-beginner'], fresh), true)
  assert.equal(isLevelUnlocked(LEVEL_MAP['food-beginner'], fresh), true)
  assert.equal(getLevelLockReason(LEVEL_MAP['daily-intermediate'], fresh), 'previous')
  assert.equal(getLevelLockReason(LEVEL_MAP['daily-advanced'], fresh), 'previous')
  assert.equal(getLevelLockReason(LEVEL_MAP['travel-beginner'], fresh), 'pro')
  assert.equal(getLevelLockReason(LEVEL_MAP['work-advanced'], fresh), 'pro')

  const afterBeginner = recordLevelComplete(fresh, 'daily-beginner', 1, 1_700_000_000_000)
  assert.equal(getLevelLockReason(LEVEL_MAP['daily-intermediate'], afterBeginner), null)
  assert.equal(getLevelLockReason(LEVEL_MAP['daily-advanced'], afterBeginner), 'previous')
  assert.equal(getLevelLockReason(LEVEL_MAP['daily-intermediate'], { ...afterBeginner, pro: true }), null)
  assert.equal(getLevelLockReason(LEVEL_MAP['travel-beginner'], { ...fresh, pro: true }), null)
})

test('推荐关卡：优先未通关的第一关，其次上次游玩', () => {
  const fresh = createDefaultProgress()
  assert.equal(getRecommendedLevel(fresh).id, 'daily-beginner')

  const afterDailyBeginner = recordLevelComplete(fresh, 'daily-beginner', 2, 1_700_000_000_000)
  assert.equal(getRecommendedLevel(afterDailyBeginner).id, 'daily-intermediate')

  // 仅通关入门关后，优先推荐同主题下一关（即使上次玩的是别的已解锁关）
  const nextAfterBeginner = {
    ...afterDailyBeginner,
    lastPlayedLevelId: 'food-beginner',
  }
  assert.equal(getRecommendedLevel(nextAfterBeginner).id, 'daily-intermediate')

  const pro = { ...fresh, pro: true }
  const allMaxed = Object.fromEntries(ORDERED_LEVELS.map((l) => [l.id, 3]))

  // 全部 3 星且已解锁：推荐上次游玩关卡
  const cleared = { ...pro, levelStars: allMaxed, lastPlayedLevelId: 'travel-intermediate' }
  assert.equal(getRecommendedLevel(cleared).id, 'travel-intermediate')

  // 全部 3 星但没有上次游玩记录：回退到第一个已解锁关卡
  const clearedNoLast = { ...pro, levelStars: allMaxed, lastPlayedLevelId: null }
  assert.equal(getRecommendedLevel(clearedNoLast).id, 'daily-beginner')

  // 免费用户：免费关卡全部 3 星，上次游玩指向被 Pro 锁定的关卡 → 回退免费第一关
  const freeMaxed = {
    ...fresh,
    levelStars: Object.fromEntries(
      ORDERED_LEVELS.filter((l) => l.themeId === 'daily' || l.themeId === 'food').map((l) => [l.id, 3]),
    ),
    lastPlayedLevelId: 'travel-beginner',
  }
  assert.equal(getRecommendedLevel(freeMaxed).id, 'daily-beginner')

  // 已解锁但未满 3 星、且上次游玩关卡已被锁定 → 推荐未满星的已解锁关卡
  const partialStars = {
    ...pro,
    levelStars: { ...allMaxed, 'daily-beginner': 1, 'travel-intermediate': 2 },
    lastPlayedLevelId: 'travel-intermediate',
  }
  assert.equal(getRecommendedLevel(partialStars).id, 'travel-intermediate')
  const lockedLast = { ...partialStars, lastPlayedLevelId: 'no-such-level' }
  assert.equal(getRecommendedLevel(lockedLast).id, 'daily-beginner')
  // 没有上次游玩记录时，按全局顺序推荐第一个已解锁但未满 3 星的关卡
  const earlierNotMaxed = {
    ...pro,
    levelStars: { ...allMaxed, 'daily-intermediate': 2 },
    lastPlayedLevelId: null,
  }
  assert.equal(getRecommendedLevel(earlierNotMaxed).id, 'daily-intermediate')
})

test('成就定义完整且 id 唯一', () => {
  assert.equal(ACHIEVEMENTS.length, 10)
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, 10)
  for (const achievement of ACHIEVEMENTS) {
    assert.ok(achievement.name.length > 0)
    assert.ok(achievement.description.length > 0)
    assert.ok(achievement.emoji.length > 0)
  }
})
