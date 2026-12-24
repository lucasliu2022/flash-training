import assert from 'node:assert/strict'
import test from 'node:test'
import {
  BASE_SCORE,
  FREE_SPEED_RUNS_PER_DAY,
  MAX_COMBO_BONUS_STEPS,
  SPEED_DURATION_MS,
  SPELL_QUESTION_COUNT,
  pointsForCorrect,
  starsForAccuracy,
} from '@/lib/game/scoring'

test('游戏常量符合产品决策', () => {
  assert.equal(BASE_SCORE, 10)
  assert.equal(MAX_COMBO_BONUS_STEPS, 20)
  assert.equal(SPEED_DURATION_MS, 60_000)
  assert.equal(SPELL_QUESTION_COUNT, 10)
  assert.equal(FREE_SPEED_RUNS_PER_DAY, 3)
})

test('pointsForCorrect：基础 10 分，连击每级 +2，上限 +40', () => {
  assert.equal(pointsForCorrect(0), 10)
  assert.equal(pointsForCorrect(1), 10)
  assert.equal(pointsForCorrect(2), 12)
  assert.equal(pointsForCorrect(3), 14)
  assert.equal(pointsForCorrect(5), 18)
  assert.equal(pointsForCorrect(21), 50)
  assert.equal(pointsForCorrect(22), 50)
  assert.equal(pointsForCorrect(100), 50)
  assert.equal(pointsForCorrect(-3), 10)

  // 连击满 20 题的单局总分：前 21 题递增到 50，之后保持 50
  let total = 0
  for (let combo = 1; combo <= 20; combo++) total += pointsForCorrect(combo)
  assert.equal(total, 10 * 20 + 2 * (19 * 20) / 2) // 200 + 380 = 580
})

test('starsForAccuracy：>=90% 三星，>=75% 二星，其余一星', () => {
  assert.equal(starsForAccuracy(1), 3)
  assert.equal(starsForAccuracy(0.9), 3)
  assert.equal(starsForAccuracy(0.8999), 2)
  assert.equal(starsForAccuracy(0.75), 2)
  assert.equal(starsForAccuracy(0.7499), 1)
  assert.equal(starsForAccuracy(0), 1)
})
