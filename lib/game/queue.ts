import { shuffle } from './random'

export interface SessionQueueState {
  /** 剩余词 id，queue[0] 为当前词 */
  queue: string[]
  /** 关内连续答对次数（session streak） */
  streaks: Record<string, number>
  /** 该词已被测试的次数（用于题型轮换） */
  encounters: Record<string, number>
  /** 已掌握（从队列移除）的词 id，按掌握顺序 */
  mastered: string[]
  /** 本关总词数 */
  total: number
}

export function createSessionQueue(
  wordIds: readonly string[],
  rng: () => number = Math.random,
): SessionQueueState {
  return {
    queue: shuffle(wordIds, rng),
    streaks: {},
    encounters: {},
    mastered: [],
    total: wordIds.length,
  }
}

export function currentWordId(state: SessionQueueState): string | undefined {
  return state.queue[0]
}

export function currentStreak(state: SessionQueueState): number {
  const id = state.queue[0]
  return id ? state.streaks[id] ?? 0 : 0
}

export function currentEncounter(state: SessionQueueState): number {
  const id = state.queue[0]
  return id ? state.encounters[id] ?? 0 : 0
}

export function isQueueDone(state: SessionQueueState): boolean {
  return state.queue.length === 0
}

/**
 * 记录一次作答并推进队列：
 * - 答对且 session streak >= masteryTarget → 该词掌握，移出队列
 * - 答对但未掌握 → 移到队尾（与其他词间隔出现）
 * - 答错 → streak 归零，插到下一个词之后（更快回归）
 */
export function recordQueueAnswer(
  state: SessionQueueState,
  correct: boolean,
  masteryTarget: number,
): SessionQueueState {
  const id = state.queue[0]
  if (!id) return state

  const rest = state.queue.slice(1)
  const encounters = { ...state.encounters, [id]: (state.encounters[id] ?? 0) + 1 }
  const prevStreak = state.streaks[id] ?? 0

  if (correct) {
    const streak = prevStreak + 1
    const streaks = { ...state.streaks, [id]: streak }
    if (streak >= masteryTarget) {
      return {
        ...state,
        queue: rest,
        streaks,
        encounters,
        mastered: [...state.mastered, id],
      }
    }
    return {
      ...state,
      queue: [...rest, id],
      streaks,
      encounters,
    }
  }

  const insertAt = Math.min(1, rest.length)
  return {
    ...state,
    queue: [...rest.slice(0, insertAt), id, ...rest.slice(insertAt)],
    streaks: { ...state.streaks, [id]: 0 },
    encounters,
  }
}

/** 队列进度 0–1（已掌握词数 / 总词数） */
export function queueProgress(state: SessionQueueState): number {
  if (state.total === 0) return 0
  return state.mastered.length / state.total
}
