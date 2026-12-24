'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useAtomValue, useStore } from 'jotai'
import { Home, Play, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FlashCard } from './FlashCard'
import { GameHud } from './GameHud'
import { QuizPanel, type SubmittedAnswer } from './QuizPanel'
import { Button } from '@/components/ui/Button'
import {
  comboAtom,
  markCorrectAtom,
  markWrongAtom,
  maxComboAtom,
  resetGameStatsAtom,
  scoreAtom,
} from '@/lib/atoms/game'
import { progressAtom, settingsAtom, srsAtom } from '@/lib/atoms/persist'
import { WORD_MAP } from '@/lib/data'
import {
  chooseQuestionType,
  generateQuestion,
  normalizeSpelling,
} from '@/lib/game/questions'
import {
  createSessionQueue,
  currentEncounter,
  currentStreak,
  currentWordId,
  isQueueDone,
  queueProgress,
  recordQueueAnswer,
  type SessionQueueState,
} from '@/lib/game/queue'
import { shuffle } from '@/lib/game/random'
import { pointsForCorrect } from '@/lib/game/scoring'
import { recordAnswerInProgress } from '@/lib/progress'
import { comboTier, computeFlashDuration } from '@/lib/srs/rhythm'
import { applyReview, DEFAULT_MASTERY_STREAK } from '@/lib/srs/sm2'
import { playComplete, playCorrect, playWrong } from '@/lib/sound'
import { speakWord } from '@/lib/speech'
import type {
  Question,
  QuestionType,
  SessionMode,
  SessionResult,
  Word,
} from '@/lib/types'

export interface StudyRunnerProps {
  mode: SessionMode
  title: string
  levelId?: string
  /** 关卡/复习：本次学习的词；极速/拼写：候选词池 */
  words: Word[]
  /** 队列模式（关卡/复习）的掌握判定：连续答对 N 次移出队列 */
  masteryTarget: number
  /** 拼写挑战题数（默认 10） */
  questionCount?: number
  /** 极速挑战限时（毫秒） */
  durationMs?: number
  onFinish: (result: SessionResult) => void
  onExit?: () => void
}

type Phase = 'flash' | 'quiz' | 'feedback' | 'done'

const SPEED_TYPES: QuestionType[] = ['meaning', 'word', 'image']
const FEEDBACK_CORRECT_MS = 850
const FEEDBACK_WRONG_MS = 1600
const SPEED_FLASH_CAP_MS = 800
const DEFAULT_SPELL_COUNT = 10

/**
 * 通用学习引擎：闪现 → 主动回忆 → 反馈 的核心循环。
 *
 * - level / review：队列模式（SRS 自适应闪现时长，答错插入靠前位置更快回归）
 * - speed：限时 60s，无限轮换「看词选义 / 看义选词 / 图词匹配」，不出现拼写题
 * - spell：连续 N 道拼写题
 *
 * 每次作答同步写入 SRS（SM-2）与进度统计；会话级记录（星级/最佳/成就）由父级 onFinish 负责。
 */
export function StudyRunner({
  mode,
  title,
  levelId,
  words,
  masteryTarget,
  questionCount = DEFAULT_SPELL_COUNT,
  durationMs = 60_000,
  onFinish,
  onExit,
}: StudyRunnerProps) {
  const store = useStore()
  const reduceMotion = useReducedMotion()
  const settings = useAtomValue(settingsAtom)
  const score = useAtomValue(scoreAtom)
  const combo = useAtomValue(comboAtom)

  const linear = mode === 'speed' || mode === 'spell'
  const wordMap = useMemo(
    () => Object.fromEntries(words.map((word) => [word.id, word])),
    [words],
  )

  const [runId, setRunId] = useState(0)
  const [queueState, setQueueState] = useState<SessionQueueState>(() =>
    createSessionQueue(words.map((w) => w.id)),
  )
  const [pool, setPool] = useState<Word[]>(() => shuffle(words))
  const [linearIndex, setLinearIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>(() => (mode === 'spell' ? 'quiz' : 'flash'))
  const [question, setQuestion] = useState<Question | null>(null)
  const [questionSeq, setQuestionSeq] = useState(0)
  const [answer, setAnswer] = useState<SubmittedAnswer | null>(null)
  const [stepId, setStepId] = useState(0)
  const [paused, setPaused] = useState(false)
  const [remainingMs, setRemainingMs] = useState(durationMs)

  // ---------- refs ----------
  const quizStartRef = useRef(0)
  const sessionStartRef = useRef(Date.now())
  const pausedAtRef = useRef(0)
  const pendingQueueRef = useRef<SessionQueueState | null>(null)
  const finishedRef = useRef(false)
  const correctCountRef = useRef(0)
  const totalCountRef = useRef(0)
  const speedRemainingRef = useRef(durationMs)
  const speedEndAtRef = useRef(0)

  const spellTotal = Math.min(questionCount, Math.max(1, pool.length))

  // ---------- current word ----------
  const currentWord: Word | null = useMemo(() => {
    if (linear) {
      if (pool.length === 0) return null
      return pool[linearIndex % pool.length] ?? null
    }
    const id = currentWordId(queueState)
    return id ? (wordMap[id] ?? WORD_MAP[id] ?? null) : null
  }, [linear, pool, linearIndex, queueState, wordMap])

  // ---------- mount / restart: reset stats & timers ----------
  useEffect(() => {
    finishedRef.current = false
    correctCountRef.current = 0
    totalCountRef.current = 0
    sessionStartRef.current = Date.now()
    store.set(resetGameStatsAtom)
  }, [runId, store])

  // ---------- flash timer ----------
  useEffect(() => {
    if (phase !== 'flash' || paused || !currentWord) return
    const card = store.get(srsAtom)[currentWord.id]
    const base = computeFlashDuration(card, settings.flashSpeed)
    const duration =
      mode === 'speed' ? Math.min(SPEED_FLASH_CAP_MS, Math.max(450, base * 0.6)) : base
    const timer = window.setTimeout(() => {
      setPhase('quiz')
    }, duration)
    return () => window.clearTimeout(timer)
  }, [phase, paused, currentWord, stepId, mode, settings.flashSpeed, store, runId])

  // ---------- quiz question generation (phase enters 'quiz' with no question) ----------
  useEffect(() => {
    if (phase !== 'quiz' || question || !currentWord) return
    let type: QuestionType
    if (mode === 'spell') {
      type = 'spell'
    } else if (mode === 'speed') {
      type = SPEED_TYPES[linearIndex % SPEED_TYPES.length]
    } else {
      type = chooseQuestionType(
        currentWord,
        currentEncounter(queueState),
        currentStreak(queueState),
        masteryTarget,
      )
    }
    setQuestion(generateQuestion(currentWord, type))
    setQuestionSeq((seq) => seq + 1)
    setAnswer(null)
    quizStartRef.current = Date.now()
  }, [phase, question, currentWord, mode, linearIndex, queueState, masteryTarget])

  // ---------- finish ----------
  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    const now = Date.now()
    const total = totalCountRef.current
    const correct = correctCountRef.current
    const accuracy = total > 0 ? correct / total : 0
    const result: SessionResult = {
      mode,
      levelId,
      title,
      score: store.get(scoreAtom),
      stars: accuracy >= 0.9 ? 3 : accuracy >= 0.75 ? 2 : total > 0 ? 1 : 0,
      accuracy,
      maxCombo: store.get(maxComboAtom),
      totalQuestions: total,
      correct,
      durationMs: mode === 'speed' ? durationMs : Math.max(0, now - sessionStartRef.current),
      wordCount: mode === 'level' || mode === 'review' ? words.length : undefined,
      createdAt: now,
    }
    if (store.get(settingsAtom).soundEnabled) playComplete()
    setPhase('done')
    setAnswer(null)
    onFinish(result)
  }, [store, mode, levelId, title, durationMs, words.length, onFinish])

  const finishRef = useRef(finish)
  finishRef.current = finish

  // ---------- proceed to next step after feedback ----------
  const proceed = useCallback(() => {
    if (finishedRef.current) return

    if (mode === 'speed') {
      if (speedRemainingRef.current <= 0) {
        finish()
        return
      }
      setLinearIndex((index) => index + 1)
      setAnswer(null)
      setQuestion(null)
      setStepId((id) => id + 1)
      setPhase('flash')
      return
    }

    if (mode === 'spell') {
      const next = linearIndex + 1
      if (next >= spellTotal) {
        finish()
        return
      }
      setLinearIndex(next)
      setAnswer(null)
      setQuestion(null)
      setPhase('quiz')
      return
    }

    // 队列模式（关卡 / 复习）
    const nextState = pendingQueueRef.current
    pendingQueueRef.current = null
    if (!nextState || isQueueDone(nextState)) {
      finish()
      return
    }
    setQueueState(nextState)
    setAnswer(null)
    setQuestion(null)
    setStepId((id) => id + 1)
    setPhase('flash')
  }, [mode, finish, linearIndex, spellTotal])

  const proceedRef = useRef(proceed)
  proceedRef.current = proceed

  // ---------- feedback timer ----------
  useEffect(() => {
    if (phase !== 'feedback' || paused) return
    const delay = answer?.correct ? FEEDBACK_CORRECT_MS : FEEDBACK_WRONG_MS
    const timer = window.setTimeout(() => {
      proceedRef.current()
    }, delay)
    return () => window.clearTimeout(timer)
  }, [phase, paused, answer])

  // ---------- speed countdown ----------
  useEffect(() => {
    if (mode !== 'speed' || paused || phase === 'done') return
    speedEndAtRef.current = Date.now() + speedRemainingRef.current
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, speedEndAtRef.current - Date.now())
      speedRemainingRef.current = remaining
      setRemainingMs(remaining)
      if (remaining <= 0) {
        window.clearInterval(timer)
        finishRef.current()
      }
    }, 100)
    return () => window.clearInterval(timer)
  }, [mode, paused, phase === 'done', runId])

  // ---------- answer handling ----------
  const handleAnswer = useCallback(
    (selectedId: string | null, text: string) => {
      if (phase !== 'quiz' || !question || !currentWord || answer || paused) return
      const now = Date.now()
      const elapsedMs = Math.max(0, now - (quizStartRef.current || now))
      const correct =
        question.type === 'spell'
          ? normalizeSpelling(text) === (question.answerText ?? '')
          : selectedId === question.answerId

      const prevCombo = store.get(comboAtom)
      const gained = correct ? pointsForCorrect(prevCombo + 1) : 0
      if (correct) store.set(markCorrectAtom)
      else store.set(markWrongAtom)

      // SRS（SM-2）：关卡掌握目标与队列一致；其余模式以连续 3 次答对为掌握
      const srsTarget = mode === 'level' ? masteryTarget : DEFAULT_MASTERY_STREAK
      const nextSrs = applyReview(
        store.get(srsAtom),
        currentWord.id,
        correct,
        elapsedMs,
        now,
        srsTarget,
      )
      store.set(srsAtom, nextSrs)

      // 全局进度（今日答对 / 周积分 / 总正确率）
      store.set(progressAtom, (prev) =>
        recordAnswerInProgress(prev, { correct, scoreDelta: gained, now }),
      )

      // 队列推进先暂存，等反馈结束再应用（避免反馈期间题干词切换）
      if (!linear) {
        pendingQueueRef.current = recordQueueAnswer(queueState, correct, masteryTarget)
      }

      correctCountRef.current += correct ? 1 : 0
      totalCountRef.current += 1

      setAnswer({ correct, selectedId, text, elapsedMs, gained })
      setPhase('feedback')

      if (store.get(settingsAtom).soundEnabled) {
        if (correct) playCorrect(comboTier(prevCombo + 1))
        else playWrong()
      }
    },
    [phase, question, currentWord, answer, paused, store, mode, masteryTarget, linear, queueState],
  )

  // ---------- pause / resume / restart ----------
  const pause = useCallback(() => {
    if (phase === 'done' || paused) return
    pausedAtRef.current = Date.now()
    setPaused(true)
  }, [phase, paused])

  const resume = useCallback(() => {
    if (!paused) return
    const delta = Date.now() - pausedAtRef.current
    if (phase === 'quiz') quizStartRef.current += delta
    setPaused(false)
  }, [paused, phase])

  const restart = useCallback(() => {
    store.set(resetGameStatsAtom)
    finishedRef.current = false
    correctCountRef.current = 0
    totalCountRef.current = 0
    pendingQueueRef.current = null
    sessionStartRef.current = Date.now()
    setPaused(false)
    setAnswer(null)
    setQuestion(null)
    setLinearIndex(0)
    setStepId((id) => id + 1)
    setRunId((id) => id + 1)
    setQueueState(createSessionQueue(words.map((w) => w.id)))
    setPool(shuffle(words))
    if (mode === 'speed') {
      speedRemainingRef.current = durationMs
      setRemainingMs(durationMs)
    }
    setPhase(mode === 'spell' ? 'quiz' : 'flash')
  }, [store, words, mode, durationMs])

  // ---------- HUD derived values ----------
  const hudProgress =
    mode === 'speed'
      ? 1 - remainingMs / Math.max(1, durationMs)
      : mode === 'spell'
        ? linearIndex / spellTotal
        : queueProgress(queueState)
  const counterLabel =
    mode === 'speed'
      ? `${Math.ceil(remainingMs / 1000)}s`
      : mode === 'spell'
        ? `${Math.min(linearIndex + 1, spellTotal)}/${spellTotal}`
        : undefined

  const quizVisible = (phase === 'quiz' || phase === 'feedback') && !!question && !!currentWord

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[600px] flex-col">
      <GameHud
        progress={hudProgress}
        mastered={mode === 'spell' ? linearIndex : queueState.mastered.length}
        total={mode === 'spell' ? spellTotal : queueState.total}
        score={score}
        combo={combo}
        tier={comboTier(combo)}
        title={title}
        onPause={pause}
        pauseDisabled={paused}
        counterLabel={counterLabel}
      />

      <main className="relative flex flex-1 flex-col items-center justify-center px-4 pb-10 pt-4">
        <AnimatePresence mode="wait" initial={false}>
          {phase === 'flash' && currentWord && (
            <motion.div
              key={`flash-${stepId}-${currentWord.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: -24, scale: 0.95 }
              }
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex w-full flex-col items-center"
            >
              <FlashCard word={currentWord} />
              <button
                type="button"
                onClick={() => setPhase('quiz')}
                className="absolute inset-0 z-10 cursor-pointer rounded-lg focus-visible:outline-none"
                aria-label="跳过闪现，直接答题"
              />
              <p className="mt-6 text-xs text-muted" aria-hidden>
                点击任意处跳过
              </p>
            </motion.div>
          )}

          {quizVisible && question && currentWord && (
            <motion.div
              key={`quiz-${questionSeq}`}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex w-full justify-center"
            >
              <QuizPanel
                question={question}
                word={currentWord}
                phase={phase === 'feedback' ? 'feedback' : 'quiz'}
                answer={phase === 'feedback' ? answer : null}
                onAnswer={handleAnswer}
                onReady={() => {
                  quizStartRef.current = Date.now()
                }}
                onSpeak={() => speakWord(currentWord.word)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ---------- 暂停遮罩 ---------- */}
      <AnimatePresence>
        {paused && phase !== 'done' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-bg/85 px-5 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label="游戏已暂停"
          >
            <motion.div
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 26 }}
              className="w-full max-w-xs rounded-xl border border-border bg-surface p-6 text-center shadow-lg"
            >
              <p className="text-xs font-medium tracking-wide text-muted">休息一下</p>
              <h2 className="mt-1 text-2xl font-bold">已暂停</h2>
              <div className="mt-6 flex flex-col gap-3">
                <Button size="lg" onClick={resume}>
                  <Play size={18} aria-hidden />
                  继续闯关
                </Button>
                <Button variant="secondary" onClick={restart}>
                  <RotateCcw size={16} aria-hidden />
                  重新开始
                </Button>
                {onExit && (
                  <Button variant="ghost" onClick={onExit}>
                    <Home size={16} aria-hidden />
                    退出本局
                  </Button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
