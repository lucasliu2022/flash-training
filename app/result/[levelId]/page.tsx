'use client'

import { useAtomValue } from 'jotai'
import { ArrowLeft, ArrowRight, Crown, Home, RotateCcw } from 'lucide-react'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ResultView } from '@/components/game/ResultView'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { LinkButton } from '@/components/ui/LinkButton'
import { hydratedAtom, progressAtom } from '@/lib/atoms/persist'
import { LEVEL_MAP, getLevelName, getNextLevel } from '@/lib/data'
import { readLastResult } from '@/lib/result-storage'
import type { SessionResult } from '@/lib/types'
import { getLevelLockReason } from '@/lib/unlock'

export default function ResultPage() {
  const params = useParams<{ levelId: string }>()
  const levelId = typeof params?.levelId === 'string' ? params.levelId : ''
  const hydrated = useAtomValue(hydratedAtom)
  const progress = useAtomValue(progressAtom)
  const [result, setResult] = useState<SessionResult | null | undefined>(undefined)

  useEffect(() => {
    const last = readLastResult()
    if (last && last.mode === 'level' && last.levelId === levelId) {
      setResult(last)
    } else {
      setResult(null)
    }
  }, [levelId])

  if (!hydrated || result === undefined) return <LoadingScreen label="读取成绩…" />

  const level = LEVEL_MAP[levelId]

  if (!result) {
    return (
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[420px] flex-col items-center justify-center px-6 text-center">
        <span className="text-5xl" aria-hidden>
          🕹️
        </span>
        <h1 className="mt-4 text-xl font-bold">没有找到结算数据</h1>
        <p className="mt-2 text-sm text-muted">先完成一次关卡挑战，就能看到成绩与星级啦。</p>
        <div className="mt-6 flex w-full flex-col gap-3">
          {level && (
            <LinkButton href={`/level/${level.id}`} size="lg">
              去闯关 · {getLevelName(level.id)}
            </LinkButton>
          )}
          <LinkButton href="/" variant="secondary" size="lg">
            <ArrowLeft size={16} aria-hidden />
            返回首页
          </LinkButton>
        </div>
      </div>
    )
  }

  const next = level ? getNextLevel(level.id) : null
  const nextLock = next ? getLevelLockReason(next, progress) : null
  const canGoNext = next !== null && nextLock === null

  return (
    <ResultView
      result={result}
      confetti={result.stars >= 2 || (result.newAchievements?.length ?? 0) > 0}
      showStars
      eyebrow="关卡通关"
    >
      <div className="flex flex-col gap-3">
        {canGoNext && next ? (
          <LinkButton href={`/level/${next.id}`} size="lg" className="w-full">
            下一关：{getLevelName(next.id)}
            <ArrowRight size={18} aria-hidden />
          </LinkButton>
        ) : next && nextLock === 'pro' ? (
          <LinkButton href="/subscribe" size="lg" className="w-full">
            <Crown size={18} aria-hidden />
            解锁 Pro · 继续下一主题
          </LinkButton>
        ) : (
          <LinkButton href="/" size="lg" className="w-full">
            <Home size={18} aria-hidden />
            返回首页
          </LinkButton>
        )}

        <div className="grid grid-cols-2 gap-3">
          <LinkButton href={`/level/${levelId}`} variant="secondary">
            <RotateCcw size={16} aria-hidden />
            再练一次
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
