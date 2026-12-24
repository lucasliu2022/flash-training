'use client'

import { useAtomValue, useStore } from 'jotai'
import { ArrowLeft, CheckCircle2, Crown, Home, Timer, Trophy, Zap } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useMemo, useState } from 'react'
import { ResultView } from '@/components/game/ResultView'
import { StudyRunner } from '@/components/game/StudyRunner'
import { Button } from '@/components/ui/Button'
import { LinkButton } from '@/components/ui/LinkButton'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { hydratedAtom, progressAtom, srsAtom } from '@/lib/atoms/persist'
import { THEME_MAP, WORDS } from '@/lib/data'
import { FREE_SPEED_RUNS_PER_DAY, SPEED_DURATION_MS } from '@/lib/game/scoring'
import { evaluateAchievements, recordSpeedResult } from '@/lib/progress'
import type { SessionResult } from '@/lib/types'

type Stage = 'intro' | 'playing' | 'result'

const RULES = [
  '60 秒倒计时，答对越多得分越高',
  '连击越高，单题加分越多（最高 +40）',
  '答错不扣分，立刻进入下一题',
  '免费用户每日 3 次，Pro 无限次',
]

export default function SpeedPage() {
  const hydrated = useAtomValue(hydratedAtom)
  const progress = useAtomValue(progressAtom)
  const store = useStore()
  const router = useRouter()

  const [stage, setStage] = useState<Stage>('intro')
  const [runKey, setRunKey] = useState(0)
  const [result, setResult] = useState<SessionResult | null>(null)

  const accessibleWords = useMemo(
    () => WORDS.filter((word) => !THEME_MAP[word.theme]?.pro || progress.pro),
    [progress.pro],
  )

  const runsLeft = progress.pro
    ? Infinity
    : Math.max(0, FREE_SPEED_RUNS_PER_DAY - progress.speedRunsToday)
  const canPlay = progress.pro || runsLeft > 0

  const startRun = useCallback(() => {
    setResult(null)
    setRunKey((key) => key + 1)
    setStage('playing')
  }, [])

  const handleFinish = useCallback(
    (raw: SessionResult) => {
      const now = Date.now()
      const before = store.get(progressAtom)
      const prevBest = before.bestSpeedScore
      let next = recordSpeedResult(before, raw.score, now)
      const evaluation = evaluateAchievements(
        next,
        store.get(srsAtom),
        {
          mode: 'speed',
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
        newBest: raw.score > prevBest && raw.score > 0,
      })
      setStage('result')
    },
    [store],
  )

  const handleExit = useCallback(() => {
    setStage('intro')
  }, [])

  if (!hydrated) return <LoadingScreen label="准备极速挑战…" />

  if (stage === 'playing') {
    return (
      <StudyRunner
        key={runKey}
        mode="speed"
        title="极速挑战"
        words={accessibleWords}
        masteryTarget={1}
        durationMs={SPEED_DURATION_MS}
        onFinish={handleFinish}
        onExit={handleExit}
      />
    )
  }

  if (stage === 'result' && result) {
    return (
      <ResultView
        result={result}
        showStars={false}
        confetti={Boolean(result.newBest)}
        eyebrow="极速挑战结束"
      >
        <div className="flex flex-col gap-3">
          {canPlay ? (
            <Button size="lg" className="w-full" onClick={startRun}>
              <Zap size={18} aria-hidden />
              再来一局
            </Button>
          ) : (
            <LinkButton href="/subscribe" size="lg" className="w-full">
              <Crown size={18} aria-hidden />
              开通 Pro 无限挑战
            </LinkButton>
          )}
          <div className="grid grid-cols-2 gap-3">
            <LinkButton href="/profile" variant="secondary">
              <Trophy size={16} aria-hidden />
              排行榜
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
        <span className="text-sm font-semibold text-muted">极速挑战</span>
        <span className="h-11 w-11" aria-hidden />
      </header>

      <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
        <span className="flex h-24 w-24 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
          <Zap size={48} className="fill-current" aria-hidden />
        </span>
        <h1 className="mt-6 text-3xl font-extrabold tracking-tight">60 秒极速挑战</h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
          单词闪现后立刻选出答案，连击越高得分越猛。看看 60 秒能拿多少分！
        </p>

        <div className="mt-6 grid w-full grid-cols-2 gap-3">
          <div className="rounded-lg border border-border bg-surface px-3 py-3.5 shadow-sm">
            <span className="flex items-center justify-center gap-1 text-xs font-medium text-muted">
              <Trophy size={13} aria-hidden />
              历史最佳
            </span>
            <span className="mt-1 block text-2xl font-extrabold tabular-nums">
              {progress.bestSpeedScore}
              <span className="ml-0.5 text-xs font-semibold text-muted">分</span>
            </span>
          </div>
          <div className="rounded-lg border border-border bg-surface px-3 py-3.5 shadow-sm">
            <span className="flex items-center justify-center gap-1 text-xs font-medium text-muted">
              <Timer size={13} aria-hidden />
              今日剩余次数
            </span>
            <span className="mt-1 block text-2xl font-extrabold tabular-nums">
              {progress.pro ? '无限' : `${runsLeft} / ${FREE_SPEED_RUNS_PER_DAY}`}
            </span>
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

        <div className="mt-6 w-full">
          {canPlay ? (
            <Button size="lg" className="w-full" onClick={startRun}>
              <Zap size={18} aria-hidden />
              开始挑战
            </Button>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-sm font-medium text-muted">
                今日免费次数已用完，明天再来或开通 Pro 无限挑战。
              </p>
              <LinkButton href="/subscribe" size="lg" className="w-full">
                <Crown size={18} aria-hidden />
                开通 Pro
              </LinkButton>
            </div>
          )}
        </div>
      </div>

      <p className="pb-2 text-center text-xs text-muted">
        <Link href="/spell" className="underline-offset-2 hover:underline">
          想练拼写？去拼写挑战 →
        </Link>
      </p>
    </div>
  )
}
