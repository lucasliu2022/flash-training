'use client'

import { useAtomValue } from 'jotai'
import {
  Award,
  BookOpen,
  Crown,
  Flame,
  Loader2,
  Lock,
  RefreshCw,
  Settings,
  Target,
  Trophy,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AccountCard } from '@/components/profile/AccountCard'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { LinkButton } from '@/components/ui/LinkButton'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { authAtom, syncStatusAtom } from '@/lib/atoms/auth'
import { hydratedAtom, progressAtom, srsAtom } from '@/lib/atoms/persist'
import { ACHIEVEMENTS } from '@/lib/data/achievements'
import { getDailyProgress, getOverallAccuracy } from '@/lib/progress'
import { countLearned, countMastered } from '@/lib/srs/sm2'
import type { LeaderboardResponse } from '@/lib/types'

function StatTile({ label, value, accent = '' }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface-2/60 px-2 py-3 text-center">
      <span className={`block text-xl font-extrabold tabular-nums leading-none ${accent}`}>{value}</span>
      <span className="mt-1.5 block text-[11px] font-medium text-muted">{label}</span>
    </div>
  )
}

function rankTone(rank: number): string {
  if (rank === 1) return 'text-warning'
  if (rank === 2) return 'text-slate-400'
  if (rank === 3) return 'text-amber-600 dark:text-amber-500'
  return 'text-muted'
}

export default function ProfilePage() {
  const hydrated = useAtomValue(hydratedAtom)
  const progress = useAtomValue(progressAtom)
  const srs = useAtomValue(srsAtom)
  const auth = useAtomValue(authAtom)
  const syncStatus = useAtomValue(syncStatusAtom)

  const [board, setBoard] = useState<LeaderboardResponse | null>(null)
  const [boardLoading, setBoardLoading] = useState(true)
  const [boardError, setBoardError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const learnedCount = useMemo(() => countLearned(srs), [srs])
  const masteredCount = useMemo(() => countMastered(srs), [srs])
  const accuracyPct = Math.round(getOverallAccuracy(progress) * 100)
  const daily = getDailyProgress(progress)
  const ownedAchievements = useMemo(() => new Set(progress.achievements), [progress.achievements])

  const loadBoard = useCallback(async () => {
    setBoardLoading(true)
    setBoardError(false)
    try {
      const res = await fetch('/api/leaderboard', { cache: 'no-store' })
      if (!res.ok) throw new Error('bad status')
      const data = (await res.json()) as LeaderboardResponse
      setBoard(data)
    } catch {
      setBoardError(true)
    } finally {
      setBoardLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    void loadBoard()
  }, [hydrated, loadBoard, reloadKey, progress.weekScore, auth.user?.id, syncStatus])

  if (!hydrated) return <LoadingScreen label="加载个人数据…" />

  const syncLabel =
    syncStatus === 'syncing'
      ? '同步中…'
      : syncStatus === 'synced'
        ? '已同步'
        : syncStatus === 'error'
          ? '同步失败'
          : '本地模式'

  return (
    <div className="flex flex-col gap-5">
      {/* ---------- 页头 ---------- */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted">个人中心</p>
          <h1 className="text-2xl font-extrabold tracking-tight">我的</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/settings"
            aria-label="设置"
            className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-surface text-muted shadow-sm transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <Settings size={18} aria-hidden />
          </Link>
          <Link
            href="/subscribe"
            aria-label="订阅 Pro"
            className={`flex h-11 items-center gap-1.5 rounded-md border px-3 text-sm font-bold shadow-sm transition-colors ${
              progress.pro
                ? 'border-warning/40 bg-warning/10 text-warning'
                : 'border-border bg-surface text-muted hover:bg-surface-2 hover:text-ink'
            }`}
          >
            <Crown size={17} className={progress.pro ? 'fill-warning/25' : ''} aria-hidden />
            {progress.pro ? 'Pro' : '开通 Pro'}
          </Link>
        </div>
      </div>

      {/* ---------- 账户与同步 ---------- */}
      <section className="rounded-xl border border-border bg-surface p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold">账户与同步</h2>
          <span className="text-[11px] font-medium text-muted">
            {auth.user ? syncLabel : '登录后开启云同步'}
          </span>
        </div>
        <AccountCard />
      </section>

      {/* ---------- 学习统计 ---------- */}
      <section className="rounded-xl border border-border bg-surface p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold">学习统计</h2>
          <span className="text-[11px] font-medium text-muted">
            今日 {daily.current}/{daily.goal} 题
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <StatTile label="已学单词" value={`${learnedCount}`} />
          <StatTile
            label="已掌握"
            value={`${masteredCount}`}
            accent="text-success"
          />
          <StatTile label="总正确率" value={`${accuracyPct}%`} />
          <StatTile label="累计答题" value={`${progress.totalAnswered}`} />
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs text-muted">
            <span>每日目标进度</span>
            <span className="tabular-nums font-semibold text-ink">
              {daily.current} / {daily.goal}
            </span>
          </div>
          <ProgressBar value={daily.ratio} label="每日目标进度" />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium">
            <Flame size={13} className="text-warning" aria-hidden />
            连胜 <b className="tabular-nums">{progress.streakDays}</b> 天
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium">
            <Zap size={13} className="text-warning" aria-hidden />
            极速最佳 <b className="tabular-nums">{progress.bestSpeedScore}</b> 分
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium">
            <BookOpen size={13} className="text-teal-600 dark:text-teal-400" aria-hidden />
            拼写最佳 <b className="tabular-nums">{progress.bestSpellScore}</b> 分
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium">
            <Target size={13} className="text-primary-600 dark:text-primary-400" aria-hidden />
            本周积分 <b className="tabular-nums">{progress.weekScore}</b>
          </span>
        </div>
      </section>

      {/* ---------- 成就墙 ---------- */}
      <section className="rounded-xl border border-border bg-surface p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-sm font-bold">
            <Award size={15} className="text-warning" aria-hidden />
            成就墙
          </h2>
          <span className="text-[11px] font-medium text-muted">
            {progress.achievements.filter((id) => ACHIEVEMENTS.some((a) => a.id === id)).length} /{' '}
            {ACHIEVEMENTS.length} 已解锁
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {ACHIEVEMENTS.map((achievement) => {
            const unlocked = ownedAchievements.has(achievement.id)
            return (
              <div
                key={achievement.id}
                className={`relative flex items-start gap-2.5 rounded-lg border p-3 ${
                  unlocked
                    ? 'border-warning/40 bg-warning/5'
                    : 'border-border bg-surface-2/40 opacity-60'
                }`}
              >
                {!unlocked && (
                  <Lock size={12} className="absolute right-2 top-2 text-muted" aria-label="未解锁" />
                )}
                <span className={`text-2xl leading-none ${unlocked ? '' : 'grayscale'}`} aria-hidden>
                  {achievement.emoji}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-bold leading-tight">{achievement.name}</span>
                  <span className="mt-1 block text-[11px] leading-snug text-muted">
                    {achievement.description}
                  </span>
                </span>
              </div>
            )
          })}
        </div>
      </section>

      {/* ---------- 本周排行榜 ---------- */}
      <section className="rounded-xl border border-border bg-surface p-4 shadow-sm">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-bold">
            <Trophy size={15} className="text-warning" aria-hidden />
            本周排行榜
          </h2>
          <div className="flex items-center gap-2">
            {board?.weekKey && (
              <span className="text-[11px] font-medium text-muted">{board.weekKey}</span>
            )}
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              disabled={boardLoading}
              aria-label="刷新排行榜"
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-50"
            >
              <RefreshCw size={14} className={boardLoading ? 'animate-spin' : ''} aria-hidden />
            </button>
          </div>
        </div>
        <p className="mb-3 text-[11px] leading-relaxed text-muted">
          按本周答题得分排名，每周一自动开启新榜。
          {!auth.user && ' 登录后你的得分会计入排行榜。'}
        </p>

        {boardLoading && !board ? (
          <div className="flex flex-col gap-2" aria-label="加载排行榜">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="mx-auto flex w-full items-center gap-3 py-2">
                <span className="h-4 w-5 animate-pulse rounded bg-surface-2" />
                <span className="h-4 flex-1 animate-pulse rounded bg-surface-2" />
                <span className="h-4 w-12 animate-pulse rounded bg-surface-2" />
              </div>
            ))}
            <span className="sr-only" role="status">
              正在加载排行榜…
            </span>
          </div>
        ) : boardError && !board ? (
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <p className="text-sm text-muted">排行榜加载失败</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-border px-3 text-sm font-semibold hover:bg-surface-2"
            >
              <RefreshCw size={14} aria-hidden />
              重试
            </button>
          </div>
        ) : (
          <ol className="divide-y divide-border">
            {(board?.entries ?? []).map((entry) => (
              <li
                key={`${entry.rank}-${entry.name}-${entry.seed ? 'seed' : 'user'}`}
                className={`flex items-center gap-3 px-2 py-2.5 ${
                  entry.isMe ? '-mx-2 rounded-md bg-primary-500/10' : ''
                }`}
              >
                <span className={`w-6 shrink-0 text-center text-sm font-extrabold tabular-nums ${rankTone(entry.rank)}`}>
                  {entry.rank}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {entry.name}
                  {entry.isMe && (
                    <span className="ml-1.5 rounded-full bg-primary-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      我
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-sm font-bold tabular-nums">{entry.score}</span>
              </li>
            ))}
          </ol>
        )}

        {boardError && board && (
          <p className="mt-2 text-center text-[11px] text-error">刷新失败，显示的是上次结果</p>
        )}
      </section>

      {/* ---------- Pro 状态 ---------- */}
      {progress.pro ? (
        <section className="flex items-center gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning/20 text-warning">
            <Crown size={20} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Pro 已开通</p>
            <p className="text-xs text-muted">全部主题与无限极速挑战已解锁</p>
          </div>
          <LinkButton href="/subscribe" size="sm" variant="secondary" className="shrink-0">
            管理
          </LinkButton>
        </section>
      ) : (
        <section className="flex items-center gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning/20 text-warning">
            <Crown size={20} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">升级 Pro</p>
            <p className="text-xs text-muted">解锁 90 个进阶词汇 + 无限极速挑战</p>
          </div>
          <LinkButton href="/subscribe" size="sm" className="shrink-0">
            去开通
          </LinkButton>
        </section>
      )}
    </div>
  )
}
