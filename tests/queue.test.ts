import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createSessionQueue,
  currentEncounter,
  currentStreak,
  currentWordId,
  isQueueDone,
  queueProgress,
  recordQueueAnswer,
} from '@/lib/game/queue'

test('createSessionQueue：保留全部词且不重复', () => {
  const ids = ['a', 'b', 'c', 'd', 'e']
  const state = createSessionQueue(ids)
  assert.equal(state.queue.length, ids.length)
  assert.deepEqual([...state.queue].sort(), [...ids].sort())
  assert.equal(state.total, 5)
  assert.deepEqual(state.mastered, [])
  assert.deepEqual(state.streaks, {})
  assert.deepEqual(state.encounters, {})
  assert.equal(new Set(state.queue).size, ids.length)
  // 不修改入参
  assert.deepEqual(ids, ['a', 'b', 'c', 'd', 'e'])
})

test('答对达到掌握次数后移出队列并记录掌握顺序', () => {
  let state = createSessionQueue(['a'])
  assert.equal(currentWordId(state), 'a')

  state = recordQueueAnswer(state, true, 2)
  assert.equal(state.queue.length, 1)
  assert.equal(currentStreak(state), 1)
  assert.equal(currentEncounter(state), 1)
  assert.deepEqual(state.mastered, [])
  assert.equal(isQueueDone(state), false)

  state = recordQueueAnswer(state, true, 2)
  assert.deepEqual(state.queue, [])
  assert.deepEqual(state.mastered, ['a'])
  assert.equal(isQueueDone(state), true)
  assert.equal(queueProgress(state), 1)
  assert.equal(currentWordId(state), undefined)
})

test('答对未掌握：移到队尾并累计连对与出现次数', () => {
  let state = createSessionQueue(['a', 'b', 'c'])
  // 固定初始顺序，避免随机
  state = { ...state, queue: ['a', 'b', 'c'] }

  state = recordQueueAnswer(state, true, 3)
  assert.deepEqual(state.queue, ['b', 'c', 'a'])
  assert.equal(state.streaks.a, 1)
  assert.equal(state.encounters.a, 1)

  const beforeA = state
  state = recordQueueAnswer(state, true, 3) // 当前是 b
  assert.deepEqual(state.queue, ['c', 'a', 'b'])
  assert.equal(state.streaks.b, 1)
  assert.equal(state.encounters.b, 1)
  // 不可变：旧状态不被修改
  assert.deepEqual(beforeA.queue, ['b', 'c', 'a'])
  assert.equal(beforeA.streaks.b, undefined)
})

test('答错：连对归零并插入到队列靠前位置（index 1）更快回归', () => {
  let state = createSessionQueue(['a', 'b', 'c', 'd'])
  state = { ...state, queue: ['a', 'b', 'c', 'd'], streaks: { a: 1 } }

  state = recordQueueAnswer(state, false, 2)
  assert.deepEqual(state.queue, ['b', 'a', 'c', 'd'])
  assert.equal(state.streaks.a, 0)
  assert.equal(state.encounters.a, 1)
  assert.deepEqual(state.mastered, [])

  // 队列只剩当前词时答错仍留在队列
  let single = createSessionQueue(['a'])
  single = recordQueueAnswer(single, false, 2)
  assert.deepEqual(single.queue, ['a'])
  assert.equal(single.streaks.a, 0)
})

test('复习模式目标 1：答对一次即出队，答错重新插入', () => {
  let state = createSessionQueue(['a', 'b', 'c'])
  state = { ...state, queue: ['a', 'b', 'c'] }

  state = recordQueueAnswer(state, false, 1)
  assert.deepEqual(state.queue, ['b', 'a', 'c'])
  assert.equal(queueProgress(state), 0)

  state = recordQueueAnswer(state, true, 1) // b 掌握
  assert.deepEqual(state.mastered, ['b'])
  assert.deepEqual(state.queue, ['a', 'c'])
  assert.equal(queueProgress(state), 1 / 3)
})

test('queueProgress 与空队列边界', () => {
  const empty = createSessionQueue([])
  assert.equal(empty.total, 0)
  assert.equal(queueProgress(empty), 0)
  assert.equal(isQueueDone(empty), true)
  assert.equal(currentWordId(empty), undefined)
  assert.equal(currentStreak(empty), 0)
  assert.equal(currentEncounter(empty), 0)
  assert.equal(recordQueueAnswer(empty, true, 2), empty)

  let state = createSessionQueue(['a', 'b'])
  state = recordQueueAnswer(state, true, 1)
  assert.equal(state.mastered.length, 1)
  assert.equal(queueProgress(state), 0.5)
})
