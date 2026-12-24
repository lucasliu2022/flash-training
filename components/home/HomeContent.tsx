'use client'

import { useAtomValue } from 'jotai'
import {
  BookOpen,
  ChevronRight,
  Crown,
  Lock,
  PenLine,
  Play,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'
import { StreakFlame } from '@/components/motion/StreakFlame'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { LinkButton } from '@/components/ui/LinkButton'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { StarRating } from '@/components/ui/StarRating'
import { hydratedAtom, progressAtom, srsAtom } from '@/lib/atoms/persist'
import { THEMES, WORDS, getLevelName, getThemeLevels } from '@/lib/data'
import { FREE_SPEED_RUNS_PER_DAY } from '@/lib/game/scoring'
import { getDailyProgress } from '@/lib/progress'
import { countLearned, countMastered, getDueWordIds } from '@/lib/srs/sm2'
import { getLevelLockReason, getRecommendedLevel } from '@/lib/unlock'

interface QuickAction {
  href: string
  label: string
  sub: string
  icon: typeof Zap
  tone: string
  badge?: boolean
}

export function HomeContent() {
  const hydrated = useAtomValue(hydratedAtom)
  const progress = useAtomValue(progressAtom)
  const srs = useAtomValue(srsAtom)

  const dueCount = useMemo(() => getDueWordIds(srs, Date.now()).length, [srs])
  const learnedCount = useMemo(() => countLearned(srs), [srs])
  const masteredCount = useMemo(() => countMastered(srs), [srs])

  if (!hydrated) return <LoadingScreen label="加载进度…" />

  const recommended = getRecommendedLevel(progress)
  const daily = getDailyProgress(progress)
  const speedLeft = progress.pro
    ? Infinity
    : Math.max(0, FREE_SPEED_RUNS_PER_DAY - progress.speedRunsToday)

  const quickActions: QuickAction[] = [
    {
      href: '/speed',
      label: '极速挑战',
      sub: progress.pro ? 'Pro 无限次' : `今日剩 ${speedLeft} 次`,
      icon: Zap,
      tone: 'bg-warning/15 text-warning',
    },
    {
      href: '/spell',
      label: '拼写挑战',
      sub: progress.bestSpellScore > 0 ? `最高 ${progress.bestSpellScore} 分` : '10 题拼写',
      icon: PenLine,
      tone: 'bg-violet-500/15 text-violet-500 dark:text-violet-400',
    },
    {
      href: '/review',
      label: '复习巩固',
      sub: dueCount > 0 ? `${dueCount} 词到期` : '暂无到期',
      icon: BookOpen,
      tone: 'bg-teal-500/15 text-teal-600 dark:text-teal-400',
      badge: dueCount > 0,
    },
  ]

  return (
    <div className="flex flex-col gap-1">
      {/* ---------- 每日目标 Hero ---------- */}
      <section className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary-500 to-amber-500 p-5 text-white shadow-md">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/15"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute -bottom-12 -left-6 h-28 w-28 rounded-full bg-white/10"
        />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium tracking-wide text-white/80">每日目标</p>
            <p className="mt-1 text-[26px] font-extrabold leading-tight tracking-tight sm:text-3xl">
              今天也来闪一下 ⚡
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-1">
            <StreakFlame streakDays={progress.streakDays} size="sm" />
          </span>
        </div>

        <div className="relative mt-4">
          <div className="mb-1.5 flex items-baseline justify-between text-sm">
            <span className="font-medium text-white/90">
              今日答对 <span className="text-xl font-extrabold tabular-nums">{daily.current}</span>
              <span className="text-white/75"> / {daily.goal} 题</span>
            </span>
            <span className="text-xs text-white/80">
              {daily.current >= daily.goal ? '目标达成 🎉' : `还差 ${daily.goal - daily.current} 题`}
            </span>
          </div>
          <ProgressBar
            value={daily.ratio}
            className="bg-white/25"
            barClassName="bg-white"
            label="每日目标进度"
          />
        </div>

        <LinkButton
          href={`/level/${recommended.id}`}
          variant="light"
          size="lg"
          className="relative mt-4 w-full"
        >
          <Play size={18} className="fill-current" aria-hidden />
          {progress.lastPlayedLevelId === recommended.id ? '继续闯关' : '开始闯关'}
          <span className="text-sm font-medium opacity-80">· {getLevelName(recommended.id)}</span>
        </LinkButton>
      </section>

      {/* ---------- 快捷入口 ---------- */}
      <section className="mt-3 grid grid-cols-3 gap-2.5" aria-label="快捷入口">
        {quickActions.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.href}
              href={action.href}
              className="relative flex flex-col items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-3.5 text-center shadow-sm transition-colors hover:bg-surface-2"
            >
              {action.badge && (
                <span
                  aria-hidden
                  className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary-500"
                />
              )}
              <span className={`flex h-10 w-10 items-center justify-center rounded-md ${action.tone}`}>
                <Icon size={20} aria-hidden />
              </span>
              <span className="text-sm font-bold leading-none">{action.label}</span>
              <span className="text-[11px] font-medium leading-none text-muted">{action.sub}</span>
            </Link>
          )
        })}
      </section>

      {/* ---------- 学习概况 ---------- */}
      <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-muted">
        <span>
          已学 <b className="text-ink">{learnedCount}</b> 词
        </span>
        <span aria-hidden>·</span>
        <span>
          已掌握 <b className="text-ink">{masteredCount}</b> 词
        </span>
        <span aria-hidden>·</span>
        <span>
          本周 <b className="text-ink">{progress.weekScore}</b> 分
        </span>
      </p>

      {/* ---------- 主题词库 ---------- */}
      <h2 className="mb-3 mt-5 flex items-baseline gap-2 text-base font-bold">
        主题词库
        <span className="text-xs font-medium text-muted">
          {THEMES.length} 主题 · {WORDS.length} 词
        </span>
      </h2>

      <div className="flex flex-col gap-4">
        {THEMES.map((theme) => {
          const levels = getThemeLevels(theme.id)
          const themeLocked = theme.pro && !progress.pro
          return (
            <section
              key={theme.id}
              className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm"
              aria-label={theme.name}
            >
              <div className={`relative flex items-center gap-3 bg-gradient-to-br ${theme.gradient} p-4 text-white`}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-white/20 text-2xl" aria-hidden>
                  {theme.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold leading-tight">{theme.name}</h3>
                  <p className="truncate text-sm text-white/85">{theme.description}</p>
                </div>
                {theme.pro ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/25 px-2.5 py-1 text-xs font-bold">
                    <Crown size={12} aria-hidden />
                    Pro
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold">
                    免费
                  </span>
                )}
                {themeLocked && (
                  <span
                    className="absolute inset-0 flex items-center justify-end bg-black/10 pr-4"
                    aria-hidden
                  >
                    <Lock size={18} />
                  </span>
                )}
              </div>

              <ul className="divide-y divide-border">
                {levels.map((level, index) => {
                  const reason = getLevelLockReason(level, progress)
                  const stars = progress.levelStars[level.id] ?? 0
                  const locked = reason !== null
                  return (
                    <li key={level.id}>
                      <Link
                        href={`/level/${level.id}`}
                        className="flex min-h-[60px] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface-2"
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm font-bold ${
                            locked
                              ? 'bg-surface-2 text-muted'
                              : 'bg-primary-500/10 text-primary-600 dark:text-primary-400'
                          }`}
                          aria-hidden
                        >
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-[15px] font-semibold leading-tight ${locked ? 'text-muted' : ''}`}>
                            {level.title}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {reason === 'pro'
                              ? '开通 Pro 解锁'
                              : reason === 'previous'
                                ? '通关上一关解锁'
                                : `${level.wordIds.length} 个单词`}
                          </span>
                        </span>
                        {locked ? (
                          <Lock size={16} className="shrink-0 text-muted" aria-label="未解锁" />
                        ) : (
                          <>
                            <StarRating value={stars} />
                            <ChevronRight size={16} className="shrink-0 text-muted" aria-hidden />
                          </>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>

      {/* ---------- Pro 推广 ---------- */}
      {!progress.pro ? (
        <section className="mt-5 flex items-center gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-warning/20 text-warning">
            <Crown size={22} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">解锁 Pro 主题</p>
            <p className="text-xs text-muted">出行旅行 + 职场办公 90 词 · 极速挑战无限次</p>
          </div>
          <LinkButton href="/subscribe" size="sm" className="shrink-0">
            去开通
          </LinkButton>
        </section>
      ) : (
        <p className="mt-5 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-center text-xs font-medium text-muted">
          <Crown size={13} className="mr-1 inline text-warning" aria-hidden />
          Pro 已开通 · 全部主题与无限极速挑战已解锁
        </p>
      )}

      <p className="mt-5 text-center text-[11px] text-muted">
        进度自动保存在本机 · 登录后可云端同步
      </p>
    </div>
  )
}
