import assert from 'node:assert/strict'
import test from 'node:test'
import { DAY_MS } from '@/lib/date'
import {
  comboTier,
  computeFlashDuration,
  FLASH_MAX_MS,
  FLASH_MIN_MS,
} from '@/lib/srs/rhythm'
import {
  applyReview,
  countLearned,
  countMastered,
  createCard,
  getDueWordIds,
  qualityFromAnswer,
  reviewCard,
} from '@/lib/srs/sm2'
import type { SrsMap } from '@/lib/types'

const T0 = 1_700_000_000_000

test('新卡默认状态', () => {
  const card = createCard(T0)
  assert.equal(card.repetition, 0)
  assert.equal(card.interval, 0)
  assert.equal(card.easeFactor, 2.5)
  assert.equal(card.dueAt, T0)
  assert.equal(card.lapses, 0)
  assert.equal(card.reps, 0)
  assert.equal(card.lastReviewedAt, null)
  assert.equal(card.correctStreak, 0)
  assert.equal(card.learned, false)
  assert.equal(card.mastered, false)
})

test('SM-2 答对：间隔 1 天 → 6 天 → 按难度因子增长', () => {
  let card = createCard(T0)
  card = reviewCard(card, 5, T0, 3)
  assert.equal(card.repetition, 1)
  assert.equal(card.interval, 1)
  assert.equal(card.dueAt, T0 + DAY_MS)
  assert.equal(card.correctStreak, 1)
  assert.equal(card.learned, true)
  assert.equal(card.mastered, false)
  assert.equal(card.reps, 1)
  assert.equal(card.lastReviewedAt, T0)

  const t1 = T0 + DAY_MS
  card = reviewCard(card, 5, t1, 3)
  assert.equal(card.repetition, 2)
  assert.equal(card.interval, 6)
  assert.equal(card.dueAt, t1 + 6 * DAY_MS)
  assert.equal(card.correctStreak, 2)
  assert.equal(card.mastered, false)

  // 两次 q=5 后 easeFactor = 2.5 + 0.1 + 0.1 = 2.7；第三次间隔使用更新前的 2.7
  assert.ok(Math.abs(card.easeFactor - 2.7) < 1e-9)
  const t2 = t1 + 6 * DAY_MS
  card = reviewCard(card, 5, t2, 3)
  assert.equal(card.repetition, 3)
  assert.equal(card.interval, 16) // round(6 * 2.7) = round(16.2)
  assert.equal(card.correctStreak, 3)
  assert.equal(card.mastered, true)
  assert.equal(card.dueAt, t2 + 16 * DAY_MS)
  assert.ok(Math.abs(card.easeFactor - 2.8) < 1e-9)
  assert.equal(card.reps, 3)
})

test('SM-2 难度因子：q=3 降低但下限 1.3；q=5 每次提升 0.1', () => {
  let card = createCard(T0)
  card = reviewCard(card, 3, T0, 3)
  assert.ok(Math.abs(card.easeFactor - 2.36) < 1e-9) // 2.5 + (0.1 - 2*(0.08+0.04))

  const floor = reviewCard({ ...createCard(T0), easeFactor: 1.3 }, 3, T0, 3)
  assert.equal(floor.easeFactor, 1.3)

  const top = reviewCard({ ...createCard(T0), easeFactor: 2.5 }, 5, T0, 3)
  assert.ok(Math.abs(top.easeFactor - 2.6) < 1e-9)
})

test('SM-2 答错：重置重复次数与连续答对，遗忘 +1，1 天后重试', () => {
  let card = createCard(T0)
  card = reviewCard(card, 5, T0, 2)
  card = reviewCard(card, 5, T0 + DAY_MS, 2)
  assert.equal(card.mastered, true)

  const t2 = T0 + 7 * DAY_MS
  card = reviewCard(card, 1, t2, 2)
  assert.equal(card.repetition, 0)
  assert.equal(card.interval, 1)
  assert.equal(card.lapses, 1)
  assert.equal(card.correctStreak, 0)
  assert.equal(card.dueAt, t2 + DAY_MS)
  assert.equal(card.lastReviewedAt, t2)
  assert.equal(card.reps, 3)
  // 曾经掌握过的词不会因为一次遗忘丢失掌握标记（由连续答对重新累积）
  assert.equal(card.mastered, true)
})

test('qualityFromAnswer 映射', () => {
  assert.equal(qualityFromAnswer(false, 100), 1)
  assert.equal(qualityFromAnswer(true, 1200), 5)
  assert.equal(qualityFromAnswer(true, 2500), 5)
  assert.equal(qualityFromAnswer(true, 2501), 4)
  assert.equal(qualityFromAnswer(true, 5000), 4)
  assert.equal(qualityFromAnswer(true, 8000), 3)
})

test('applyReview：连续 2 次答对在目标 2 下掌握；答错清零连对', () => {
  let srs: SrsMap = {}
  srs = applyReview(srs, 'apple', true, 1000, T0, 2)
  assert.equal(srs.apple.learned, true)
  assert.equal(srs.apple.correctStreak, 1)
  assert.equal(srs.apple.mastered, false)

  srs = applyReview(srs, 'apple', true, 1000, T0 + DAY_MS, 2)
  assert.equal(srs.apple.correctStreak, 2)
  assert.equal(srs.apple.mastered, true)

  srs = applyReview(srs, 'apple', false, 1000, T0 + 2 * DAY_MS, 2)
  assert.equal(srs.apple.correctStreak, 0)
  assert.equal(srs.apple.lapses, 1)

  // 其它词不受影响（不可变更新）
  const before = srs
  srs = applyReview(srs, 'banana', true, 500, T0, 2)
  assert.notEqual(srs, before)
  assert.equal(srs.apple, before.apple)
  assert.equal(srs.banana.correctStreak, 1)
})

test('getDueWordIds：只返回到期已学词并按到期时间升序', () => {
  const now = T0 + 10 * DAY_MS
  const srs = {
    future: { ...createCard(T0), learned: true, dueAt: now + 1000 },
    late: { ...createCard(T0), learned: true, dueAt: now - 1000 },
    early: { ...createCard(T0), learned: true, dueAt: now - 5000 },
    unlearned: { ...createCard(T0), learned: false, dueAt: now - 9000 },
  }
  assert.deepEqual(getDueWordIds(srs, now), ['early', 'late'])
  assert.deepEqual(getDueWordIds({}, now), [])

  const unknown = { ...srs, unknown: { ...createCard(T0), learned: true, dueAt: 0 } }
  assert.deepEqual(getDueWordIds(unknown, now), ['unknown', 'early', 'late'])
})

test('countLearned / countMastered', () => {
  const srs = {
    a: { ...createCard(T0), learned: true, mastered: true },
    b: { ...createCard(T0), learned: true, mastered: false },
    c: { ...createCard(T0), learned: false, mastered: false },
  }
  assert.equal(countLearned(srs), 2)
  assert.equal(countMastered(srs), 1)
})

test('自适应闪现时长：强词更快、设置倍率生效且不越界', () => {
  const freshCard = createCard(T0)
  const strongCard = {
    ...createCard(T0),
    correctStreak: 3,
    reps: 6,
    learned: true,
    mastered: true,
  }
  const freshNormal = computeFlashDuration(freshCard, 'normal')
  const strongNormal = computeFlashDuration(strongCard, 'normal')
  assert.equal(freshNormal, FLASH_MAX_MS)
  assert.ok(strongNormal < freshNormal)
  assert.ok(strongNormal >= FLASH_MIN_MS)

  // undefined 卡片按新词处理
  assert.equal(computeFlashDuration(undefined, 'normal'), FLASH_MAX_MS)

  // slow > normal > fast > turbo
  const slow = computeFlashDuration(freshCard, 'slow')
  const normal = computeFlashDuration(freshCard, 'normal')
  const fast = computeFlashDuration(freshCard, 'fast')
  const turbo = computeFlashDuration(freshCard, 'turbo')
  assert.ok(slow > normal && normal > fast && fast > turbo)
  assert.ok(turbo >= 450)
  assert.ok(slow <= 2800)
})

test('comboTier 连击等级阈值', () => {
  assert.equal(comboTier(0), 0)
  assert.equal(comboTier(4), 0)
  assert.equal(comboTier(5), 1)
  assert.equal(comboTier(9), 1)
  assert.equal(comboTier(10), 2)
  assert.equal(comboTier(19), 2)
  assert.equal(comboTier(20), 3)
  assert.equal(comboTier(99), 3)
})
