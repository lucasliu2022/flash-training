import assert from 'node:assert/strict'
import test from 'node:test'
import { LEVEL_MAP, LEVELS, THEME_MAP, getNextLevel, getThemeLevels } from '@/lib/data'
import { createDefaultProgress, recordLevelComplete } from '@/lib/progress'
import {
  ORDERED_LEVELS,
  getLevelLockReason,
  getPreviousLevel,
  getRecommendedLevel,
  isLevelUnlocked,
  isThemeUnlocked,
} from '@/lib/unlock'

const T0 = 1_700_000_000_000

test('主题解锁：仅 Pro 主题需要订阅', () => {
  const free = createDefaultProgress(T0)
  assert.equal(isThemeUnlocked(THEME_MAP.daily, free), true)
  assert.equal(isThemeUnlocked(THEME_MAP.food, free), true)
  assert.equal(isThemeUnlocked(THEME_MAP.travel, free), false)
  assert.equal(isThemeUnlocked(THEME_MAP.work, free), false)
  const pro = { ...free, pro: true }
  assert.equal(isThemeUnlocked(THEME_MAP.travel, pro), true)
  assert.equal(isThemeUnlocked(THEME_MAP.work, pro), true)
})

test('关卡锁定原因优先级：Pro 优先于顺序锁定', () => {
  const free = createDefaultProgress(T0)
  assert.equal(getLevelLockReason(LEVEL_MAP['travel-advanced'], free), 'pro')
  assert.equal(getLevelLockReason(LEVEL_MAP['work-beginner'], free), 'pro')

  const pro = { ...free, pro: true }
  assert.equal(getLevelLockReason(LEVEL_MAP['travel-beginner'], pro), null)
  assert.equal(getLevelLockReason(LEVEL_MAP['travel-intermediate'], pro), 'previous')
  assert.equal(getLevelLockReason(LEVEL_MAP['travel-advanced'], pro), 'previous')
})

test('顺序解锁：上一关 >= 1 星才解锁下一关', () => {
  let progress = createDefaultProgress(T0)
  const beginner = LEVEL_MAP['daily-beginner']
  const intermediate = LEVEL_MAP['daily-intermediate']
  const advanced = LEVEL_MAP['daily-advanced']

  assert.equal(getLevelLockReason(beginner, progress), null)
  assert.equal(isLevelUnlocked(beginner, progress), true)
  assert.equal(isLevelUnlocked(intermediate, progress), false)
  assert.equal(isLevelUnlocked(advanced, progress), false)

  // 0 星不算通关
  progress = recordLevelComplete(progress, 'daily-beginner', 0, T0)
  assert.equal(getLevelLockReason(intermediate, progress), 'previous')

  // 1 星通关入门 → 解锁进阶
  progress = recordLevelComplete(progress, 'daily-beginner', 1, T0)
  assert.equal(getLevelLockReason(intermediate, progress), null)
  assert.equal(isLevelUnlocked(intermediate, progress), true)
  assert.equal(getLevelLockReason(advanced, progress), 'previous')

  // 通关进阶 → 解锁高阶
  progress = recordLevelComplete(progress, 'daily-intermediate', 2, T0)
  assert.equal(isLevelUnlocked(advanced, progress), true)
})

test('getPreviousLevel 与 ORDERED_LEVELS 顺序', () => {
  assert.equal(getPreviousLevel(LEVEL_MAP['daily-beginner']), null)
  assert.equal(getPreviousLevel(LEVEL_MAP['food-intermediate'])?.id, 'food-beginner')
  assert.equal(getPreviousLevel(LEVEL_MAP['work-advanced'])?.id, 'work-intermediate')
  assert.equal(ORDERED_LEVELS.length, LEVELS.length)
  assert.equal(new Set(ORDERED_LEVELS.map((l) => l.id)).size, LEVELS.length)
  assert.deepEqual(
    ORDERED_LEVELS.map((l) => l.id),
    ['daily', 'food', 'travel', 'work'].flatMap((theme) =>
      getThemeLevels(theme).map((l) => l.id),
    ),
  )
})

test('推荐关卡：已解锁且未通关优先，其次上次游玩，再其次未满星', () => {
  const fresh = createDefaultProgress(T0)
  assert.equal(getRecommendedLevel(fresh).id, 'daily-beginner')

  const afterDaily = recordLevelComplete(fresh, 'daily-beginner', 2, T0)
  assert.equal(getRecommendedLevel(afterDaily).id, 'daily-intermediate')

  // 即使上次玩的是另一个已解锁关卡，未通关的靠前关卡仍优先
  const playedFood = recordLevelComplete(afterDaily, 'food-beginner', 1, T0)
  assert.equal(getRecommendedLevel(playedFood).id, 'daily-intermediate')

  // 免费关卡全部通关：推荐上次游玩的已解锁关卡，永不指向锁定的 Pro 关卡
  const freeAllDone = {
    ...recordLevelComplete(playedFood, 'food-beginner', 3, T0),
    levelStars: {
      'daily-beginner': 2,
      'daily-intermediate': 2,
      'daily-advanced': 2,
      'food-beginner': 3,
      'food-intermediate': 3,
      'food-advanced': 3,
    },
    lastPlayedLevelId: 'food-advanced',
  }
  const rec = getRecommendedLevel(freeAllDone)
  assert.equal(THEME_MAP[rec.themeId].pro, false)
  assert.equal(rec.id, 'food-advanced')
  // 上次游玩若指向 Pro 锁定关卡 → 回退到首个已解锁关卡
  const lockedLast = { ...freeAllDone, lastPlayedLevelId: 'travel-beginner' }
  assert.equal(getRecommendedLevel(lockedLast).id, 'daily-beginner')
})

test('下一关顺序：同主题递进，通关高阶进入下一主题', () => {
  assert.equal(getNextLevel('daily-beginner')?.id, 'daily-intermediate')
  assert.equal(getNextLevel('daily-advanced')?.id, 'food-beginner')
  assert.equal(getNextLevel('food-advanced')?.id, 'travel-beginner')
  assert.equal(getNextLevel('travel-advanced')?.id, 'work-beginner')
  assert.equal(getNextLevel('work-advanced'), null)
  assert.equal(getNextLevel('missing'), null)
})
