'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { Clock, Flame, Sparkles, Target } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Confetti } from '@/components/motion/Confetti'
import { ScoreCountUp } from '@/components/motion/ScoreCountUp'
import { StarBurst } from '@/components/motion/StarBurst'
import { ACHIEVEMENT_MAP } from '@/lib/data/achievements'
import { formatDuration } from '@/lib/date'
import type { SessionResult } from '@/lib/types'

interface ResultViewProps {
  result: SessionResult
  /** 是否播放彩带庆祝 */
  confetti?: boolean
  /** 是否显示星级（关卡/复习） */
  showStars?: boolean
  eyebrow?: string
  /** 操作按钮区 */
  children?: ReactNode
}

function StatTile({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg border border-border bg-surface-2/60 px-2 py-3">
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
        {icon}
        {label}
      </span>
      <span className="text-lg font-bold tabular-nums leading-none">{value}</span>
    </div>
  )
}

/** 统一结算视图：星级/分数滚动/数据格/新成就/操作区 */
export function ResultView({
  result,
  confetti = false,
  showStars = result.mode === 'level' || result.mode === 'review',
  eyebrow = '挑战完成',
  children,
}: ResultViewProps) {
  const reduceMotion = useReducedMotion()
  const [burst, setBurst] = useState(false)

  useEffect(() => {
    if (!confetti) return
    const timer = window.setTimeout(() => setBurst(true), 200)
    return () => window.clearTimeout(timer)
  }, [confetti])

  const unlocked = (result.newAchievements ?? [])
    .map((id) => ACHIEVEMENT_MAP[id])
    .filter(Boolean)

  const accuracyPct = Math.round(result.accuracy * 100)

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col justify-center px-5 py-10">
      <Confetti active={burst} duration={2200} />

      <motion.div
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center text-center"
      >
        <p className="text-xs font-semibold tracking-[0.18em] text-muted uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-1.5 text-2xl font-bold sm:text-3xl">{result.title}</h1>

        {showStars && <StarBurst stars={result.stars} className="mt-5" />}

        <div className="mt-5 flex items-baseline justify-center gap-1.5">
          <ScoreCountUp
            value={result.score}
            className="text-[56px] font-extrabold leading-none tracking-tight tabular-nums sm:text-[64px]"
          />
          <span className="text-lg font-semibold text-muted">分</span>
        </div>

        {result.newBest && (
          <motion.span
            initial={reduceMotion ? { opacity: 0 } : { scale: 0.8, opacity: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.25, type: 'spring', stiffness: 420, damping: 18 }}
            className="mt-3 inline-flex items-center gap-1 rounded-full bg-warning/20 px-3 py-1 text-sm font-bold text-warning"
          >
            <Sparkles size={14} aria-hidden />
            新纪录！
          </motion.span>
        )}

        <div className="mt-7 grid w-full grid-cols-2 gap-2.5 sm:grid-cols-4">
          <StatTile
            icon={<Target size={12} aria-hidden />}
            label="正确率"
            value={`${accuracyPct}%`}
          />
          <StatTile
            icon={<Flame size={12} aria-hidden />}
            label="最大连击"
            value={`${result.maxCombo}`}
          />
          <StatTile
            icon={<Sparkles size={12} aria-hidden />}
            label="答对"
            value={`${result.correct}/${result.totalQuestions}`}
          />
          <StatTile
            icon={<Clock size={12} aria-hidden />}
            label="用时"
            value={formatDuration(result.durationMs)}
          />
        </div>

        {typeof result.wordCount === 'number' && result.mode === 'level' && (
          <p className="mt-3 text-sm text-muted">
            本关共 <span className="font-semibold text-ink">{result.wordCount}</span> 个单词
          </p>
        )}

        {unlocked.length > 0 && (
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.3 }}
            className="mt-7 w-full rounded-xl border border-warning/30 bg-warning/10 p-4 text-left"
          >
            <p className="text-xs font-bold tracking-wide text-warning">新成就解锁</p>
            <ul className="mt-3 flex flex-col gap-2.5">
              {unlocked.map((achievement) => (
                <li key={achievement.id} className="flex items-center gap-3">
                  <span className="text-2xl" aria-hidden>
                    {achievement.emoji}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold">{achievement.name}</span>
                    <span className="block text-xs text-muted">{achievement.description}</span>
                  </span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}

        <div className="mt-8 w-full">{children}</div>
      </motion.div>
    </div>
  )
}
