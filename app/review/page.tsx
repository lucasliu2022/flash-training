'use client'

import { useAtomValue, useStore } from 'jotai'
import { ArrowLeft, BookOpen, CheckCircle2, Home, Play, Trophy } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useMemo, useState } from 'react'
import { ResultView } from '@/components/game/ResultView'
import { StudyRunner } from '@/components/game/StudyRunner'
import { Button } from '@/components/ui/Button'
import { LinkButton } from '@/components/ui/LinkButton'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { hydratedAtom, progressAtom, srsAtom } from '@/lib/atoms/persist'
import { WORD_MAP } from '@/lib/data'
import { evaluateAchievements, touchStreak } from '@/lib/progress'
import { countLearned, countMastered, getDueWordIds } from '@/lib/srs/sm2'
import type { SessionResult, Word } from '@/lib/types'

const MAX_REVIEW_BATCH = 40

const RULES = [
  '先闪现单词，再主动回忆，答对 1 次即完成该词本轮复习',
  '答错的词会很快再次出现，直到答对为止',
  '复习会按 SM-2 记忆曲线更新下次到期时间',
]

export default function ReviewPage() {
  const hydrated = useAtomValue(hydratedAtom)
  const progress = useAtomValue(progressAtom)
  const srs = useAtomValue(srsAtom)
  const store = useStore()
  const router = useRouter()

  const [sessionWords, setSessionWords] = useState<Word[] | null>(null)
  const [sessionKey, setSessionKey] = useState(0)
  const [result, setResult] = useState<SessionResult | null>(null)

  const dueWords = useMemo(() => {
    const ids = getDueWordIds(srs, Date.now()).slice(0, MAX_REVIEW_BATCH)
    return ids.map((id) => WORD_MAP[id]).filter((word): word is Word => Boolean(word))
  }, [srs])

  const learnedCount = useMemo(() => countLearned(srs), [srs])
  const masteredCount = useMemo(() => countMastered(srs), [srs])

  const startReview = useCallback(() => {
    const ids = getDueWordIds(store.get(srsAtom), Date.now()).slice(0, MAX_REVIEW_BATCH)
    const words = ids.map((id) => WORD_MAP[id]).filter((word): word is Word => Boolean(word))
    if (words.length === 0) return
    setResult(null)
    setSessionWords(words)
    setSessionKey((key) => key + 1)
  }, [store])

  const handleFinish = useCallback(
    (raw: SessionResult) => {
      const now = Date.now()
      let next = touchStreak(store.get(progressAtom), now)
      const evaluation = evaluateAchievements(
        next,
        store.get(srsAtom),
        {
          mode: 'review',
          stars: raw.stars,
          maxCombo: raw.maxCombo,
          correct: raw.correct,
          score: raw.score,
        },
        now,
      )
      next = evaluation.progress
      store.set(progressAtom, next)

      setResult({
        ...raw,
        newAchievements: evaluation.unlocked.map((achievement) => achievement.id),
        newBest: false,
      })
    },
    [store],
  )

  const handleExit = useCallback(() => {
    setSessionWords(null)
    setResult(null)
  }, [])

  if (!hydrated) return <LoadingScreen label="检查到期单词…" />

  if (sessionWords && !result) {
    return (
      <StudyRunner
        key={sessionKey}
        mode="review"
        title="复习巩固"
        words={sessionWords}
        masteryTarget={1}
        onFinish={handleFinish}
        onExit={handleExit}
      />
    )
  }

  if (result) {
    return (
      <ResultView
        result={result}
        confetti={result.stars >= 2 || (result.newAchievements?.length ?? 0) > 0}
        showStars
        eyebrow="复习完成"
      >
        <div className="flex flex-col gap-3">
          {dueWords.length > 0 ? (
            <Button size="lg" className="w-full" onClick={startReview}>
              <Play size={18} className="fill-current" aria-hidden />
              继续复习（剩余 {dueWords.length} 词）
            </Button>
          ) : (
            <LinkButton href="/" size="lg" className="w-full">
              <Home size={18} aria-hidden />
              返回首页
            </LinkButton>
          )}
          <div className="grid grid-cols-2 gap-3">
            <LinkButton href="/profile" variant="secondary">
              <Trophy size={16} aria-hidden />
              我的成就
            </LinkButton>
            <LinkButton href="/" variant="secondary">
              <Home size={16} aria-hidden />
              返回首页
            </LinkButton>
          </div>
        </div>
      </ResultView>
    )
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[520px] flex-col px-5 py-5">
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.push('/')}
          aria-label="返回首页"
          className="flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <ArrowLeft size={20} aria-hidden />
        </button>
        <span className="text-sm font-semibold text-muted">复习巩固</span>
        <span className="h-11 w-11" aria-hidden />
      </header>

      <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
        <span className="flex h-24 w-24 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-cyan-600 text-white shadow-lg">
          <BookOpen size={42} aria-hidden />
        </span>

        {dueWords.length === 0 ? (
          <>
            <h1 className="mt-6 text-2xl font-extrabold tracking-tight">今天没有到期单词</h1>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
              到期单词会按记忆曲线出现在这里。先去闯关学几个新词吧！
            </p>
            <div className="mt-6 grid w-full grid-cols-2 gap-3">
              <div className="rounded-lg border border-border bg-surface px-3 py-3.5 shadow-sm">
                <span className="block text-xs font-medium text-muted">已学单词</span>
                <span className="mt-1 block text-2xl font-extrabold tabular-nums">{learnedCount}</span>
              </div>
              <div className="rounded-lg border border-border bg-surface px-3 py-3.5 shadow-sm">
                <span className="block text-xs font-medium text-muted">已掌握</span>
                <span className="mt-1 block text-2xl font-extrabold tabular-nums">{masteredCount}</span>
              </div>
            </div>
            <LinkButton href="/" size="lg" className="mt-6 w-full">
              <Play size={18} className="fill-current" aria-hidden />
              去闯关学新词
            </LinkButton>
          </>
        ) : (
          <>
            <h1 className="mt-6 text-2xl font-extrabold tracking-tight">
              有 {dueWords.length} 个单词待复习
            </h1>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
              按 SM-2 记忆曲线安排，趁记忆还热乎，快速巩固一遍。
            </p>
            <div className="mt-6 grid w-full grid-cols-2 gap-3">
              <div className="rounded-lg border border-border bg-surface px-3 py-3.5 shadow-sm">
                <span className="block text-xs font-medium text-muted">待复习</span>
                <span className="mt-1 block text-2xl font-extrabold tabular-nums text-primary-600 dark:text-primary-400">
                  {dueWords.length}
                </span>
              </div>
              <div className="rounded-lg border border-border bg-surface px-3 py-3.5 shadow-sm">
                <span className="block text-xs font-medium text-muted">已掌握</span>
                <span className="mt-1 block text-2xl font-extrabold tabular-nums">{masteredCount}</span>
              </div>
            </div>
            <ul className="mt-5 w-full rounded-lg border border-border bg-surface p-4 text-left shadow-sm">
              {RULES.map((rule) => (
                <li key={rule} className="flex items-start gap-2.5 py-1.5 text-sm">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-success" aria-hidden />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
            <Button size="lg" className="mt-6 w-full" onClick={startReview}>
              <BookOpen size={18} aria-hidden />
              开始复习（{dueWords.length} 词）
            </Button>
          </>
        )}
      </div>

      <p className="pb-2 text-center text-xs text-muted">
        已学 {learnedCount} 词 · 已掌握 {masteredCount} 词 · 连胜 {progress.streakDays} 天
      </p>
    </div>
  )
}
