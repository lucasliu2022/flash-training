'use client'

import { useAtomValue } from 'jotai'
import { ArrowLeft, Crown, Lock, Play } from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { LevelRunner } from '@/components/game/LevelRunner'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { hydratedAtom, progressAtom } from '@/lib/atoms/persist'
import { LEVEL_MAP, THEME_MAP, getLevelName } from '@/lib/data'
import { getLevelLockReason, getPreviousLevel } from '@/lib/unlock'

export default function LevelPage() {
  const params = useParams<{ levelId: string }>()
  const levelId = typeof params?.levelId === 'string' ? params.levelId : ''
  const hydrated = useAtomValue(hydratedAtom)
  const progress = useAtomValue(progressAtom)
  const level = LEVEL_MAP[levelId]

  if (!hydrated) return <LoadingScreen label="准备关卡…" />

  if (!level) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-4xl" aria-hidden>
          🧭
        </p>
        <h1 className="text-xl font-bold">没有找到这个关卡</h1>
        <p className="text-sm text-muted">链接可能已失效，回首页重新选择吧。</p>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary-500 px-5 py-2.5 font-semibold text-white"
        >
          <ArrowLeft size={16} aria-hidden />
          返回首页
        </Link>
      </div>
    )
  }

  const reason = getLevelLockReason(level, progress)

  if (reason) {
    const theme = THEME_MAP[level.themeId]
    const prev = getPreviousLevel(level)
    const isPro = reason === 'pro'
    return (
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col items-center justify-center px-6 py-10 text-center">
        <span
          className={`flex h-16 w-16 items-center justify-center rounded-xl ${
            isPro ? 'bg-warning/15 text-warning' : 'bg-surface-2 text-muted'
          }`}
          aria-hidden
        >
          {isPro ? <Crown size={30} /> : <Lock size={28} />}
        </span>
        <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-muted uppercase">
          {getLevelName(level.id)}
        </p>
        <h1 className="mt-1.5 text-2xl font-bold">
          {isPro ? '这是 Pro 专属主题' : '先通关上一关'}
        </h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
          {isPro
            ? `「${theme?.name ?? ''}」包含 3 个难度共 45 个实用词。开通 Pro 即可解锁全部主题与无限次极速挑战。`
            : prev
              ? `通关「${prev.title}」并获得至少 1 颗星，就能解锁「${level.title}」。`
              : '请按顺序完成前面的关卡。'}
        </p>

        <div className="mt-7 flex w-full flex-col gap-3">
          {isPro ? (
            <Link
              href="/subscribe"
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-lg bg-primary-500 px-6 py-3 text-lg font-semibold text-white shadow-sm transition-colors hover:bg-primary-600"
            >
              <Crown size={18} aria-hidden />
              开通 Pro
            </Link>
          ) : (
            prev && (
              <Link
                href={`/level/${prev.id}`}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-lg bg-primary-500 px-6 py-3 text-lg font-semibold text-white shadow-sm transition-colors hover:bg-primary-600"
              >
                <Play size={18} className="fill-current" aria-hidden />
                去闯「{prev.title}」
              </Link>
            )
          )}
          <Link
            href="/"
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg px-5 py-2.5 font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <ArrowLeft size={16} aria-hidden />
            返回首页
          </Link>
        </div>
      </div>
    )
  }

  return <LevelRunner key={level.id} level={level} />
}
