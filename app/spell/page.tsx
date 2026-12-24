'use client'

import { useAtomValue, useStore } from 'jotai'
import { ArrowLeft, CheckCircle2, Home, PenLine, RotateCcw, Trophy } from 'lucide-react'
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
import { shuffle } from '@/lib/game/random'
import { SPELL_QUESTION_COUNT } from '@/lib/game/scoring'
import { evaluateAchievements, recordSpellResult } from '@/lib/progress'
import type { SessionResult, SrsMap, Word } from '@/lib/types'

type Stage = 'intro' | 'playing' | 'result'

const RULES = [
  '共 10 题：根据中文释义 + 音标拼出单词',
  '答对得分并累计连击，答错会显示正确答案',
  '优先出你已学过的单词，单局答对 8 题解锁「拼写高手」',
]

/** 优先已学单词，其次未学单词，凑满 10 个并打乱顺序 */
function pickSpellWords(accessible: Word[], srs: SrsMap, count: number): Word[] {
  const learned: Word[] = []
  const fresh: Word[] = []
  for (const word of accessible) {
    if (srs[word.id]?.learned) learned.push(word)
    else fresh.push(word)
  }
  return [...shuffle(learned), ...shuffle(fresh)].slice(0, count)
}

export default function SpellPage() {
  const hydrated = useAtomValue(hydratedAtom)
  const progress = useAtomValue(progressAtom)
  const srs = useAtomValue(srsAtom)
  const store = useStore()
  const router = useRouter()

  const [stage, setStage] = useState<Stage>('intro')
  const [runKey, setRunKey] = useState(0)
  const [poolWords, setPoolWords] = useState<Word[]>([])
  const [result, setResult] = useState<SessionResult | null>(null)

  const accessibleWords = useMemo(
    () => WORDS.filter((word) => !THEME_MAP[word.theme]?.pro || progress.pro),
    [progress.pro],
  )
  const learnedCount = useMemo(
    () => accessibleWords.filter((word) => srs[word.id]?.learned).length,
    [accessibleWords, srs],
  )

  const startRun = useCallback(() => {
    setResult(null)
    setPoolWords(pickSpellWords(accessibleWords, store.get(srsAtom), SPELL_QUESTION_COUNT))
    setRunKey((key) => key + 1)
    setStage('playing')
  }, [accessibleWords, store])

  const handleFinish = useCallback(
    (raw: SessionResult) => {
      const now = Date.now()
      const before = store.get(progressAtom)
      const prevBest = before.bestSpellScore
      let next = recordSpellResult(before, raw.score, now)
      const evaluation = evaluateAchievements(
        next,
        store.get(srsAtom),
        {
          mode: 'spell',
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

  if (!hydrated) return <LoadingScreen label="准备拼写挑战…" />

  if (stage === 'playing') {
    return (
      <StudyRunner
        key={runKey}
        mode="spell"
        title="拼写挑战"
        words={poolWords}
        masteryTarget={3}
        questionCount={poolWords.length || SPELL_QUESTION_COUNT}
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
        confetti={Boolean(result.newBest) || result.correct >= 8}
        eyebrow="拼写挑战结束"
      >
        <div className="flex flex-col gap-3">
          <Button size="lg" className="w-full" onClick={startRun}>
            <RotateCcw size={17} aria-hidden />
            再来一组
          </Button>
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
        <span className="text-sm font-semibold text-muted">拼写挑战</span>
        <span className="h-11 w-11" aria-hidden />
      </header>

      <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
        <span className="flex h-24 w-24 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg">
          <PenLine size={44} aria-hidden />
        </span>
        <h1 className="mt-6 text-3xl font-extrabold tracking-tight">拼写挑战</h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
          10 个单词，看中文释义和音标，凭记忆拼出英文拼写。
        </p>

        <div className="mt-6 grid w-full grid-cols-2 gap-3">
          <div className="rounded-lg border border-border bg-surface px-3 py-3.5 shadow-sm">
            <span className="flex items-center justify-center gap-1 text-xs font-medium text-muted">
              <Trophy size={13} aria-hidden />
              历史最佳
            </span>
            <span className="mt-1 block text-2xl font-extrabold tabular-nums">
              {progress.bestSpellScore}
              <span className="ml-0.5 text-xs font-semibold text-muted">分</span>
            </span>
          </div>
          <div className="rounded-lg border border-border bg-surface px-3 py-3.5 shadow-sm">
            <span className="flex items-center justify-center gap-1 text-xs font-medium text-muted">
              <PenLine size={13} aria-hidden />
              已学单词
            </span>
            <span className="mt-1 block text-2xl font-extrabold tabular-nums">
              {learnedCount}
              <span className="ml-0.5 text-xs font-semibold text-muted">词优先出题</span>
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

        <Button size="lg" className="mt-6 w-full" onClick={startRun}>
          <PenLine size={18} aria-hidden />
          开始拼写
        </Button>
      </div>

      <p className="pb-2 text-center text-xs text-muted">
        <Link href="/review" className="underline-offset-2 hover:underline">
          先去复习到期单词？去复习 →
        </Link>
      </p>
    </div>
  )
}
