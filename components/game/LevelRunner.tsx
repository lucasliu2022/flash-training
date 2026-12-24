'use client'

import { useStore } from 'jotai'
import { useRouter } from 'next/navigation'
import { useCallback, useMemo } from 'react'
import { StudyRunner } from '@/components/game/StudyRunner'
import { progressAtom, srsAtom } from '@/lib/atoms/persist'
import { getLevelName, getLevelWords, getMasteryTarget } from '@/lib/data'
import { evaluateAchievements, recordLevelComplete } from '@/lib/progress'
import { saveLastResult } from '@/lib/result-storage'
import type { Level, SessionResult } from '@/lib/types'

/** 关卡模式运行器：把 StudyRunner 的通关结果写入进度 + 成就，并跳转结算页 */
export function LevelRunner({ level }: { level: Level }) {
  const router = useRouter()
  const store = useStore()

  const words = useMemo(() => getLevelWords(level.id), [level.id])
  const masteryTarget = useMemo(() => getMasteryTarget(level.level), [level.level])
  const title = useMemo(() => getLevelName(level.id), [level.id])

  const handleFinish = useCallback(
    (result: SessionResult) => {
      const now = Date.now()
      const before = store.get(progressAtom)
      const prevStars = before.levelStars[level.id] ?? 0

      let next = recordLevelComplete(before, level.id, result.stars, now)
      const evaluation = evaluateAchievements(
        next,
        store.get(srsAtom),
        {
          mode: 'level',
          stars: result.stars,
          maxCombo: result.maxCombo,
          correct: result.correct,
          score: result.score,
        },
        now,
      )
      next = evaluation.progress
      store.set(progressAtom, next)

      const finalResult: SessionResult = {
        ...result,
        newAchievements: evaluation.unlocked.map((achievement) => achievement.id),
        newBest: prevStars > 0 && result.stars > prevStars,
      }
      saveLastResult(finalResult)
      router.push(`/result/${level.id}`)
    },
    [store, level.id, router],
  )

  const handleExit = useCallback(() => {
    router.push('/')
  }, [router])

  if (words.length === 0) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-lg font-bold">关卡内容缺失</p>
        <p className="text-sm text-muted">请返回首页选择其他关卡。</p>
      </div>
    )
  }

  return (
    <StudyRunner
      mode="level"
      levelId={level.id}
      title={title}
      words={words}
      masteryTarget={masteryTarget}
      onFinish={handleFinish}
      onExit={handleExit}
    />
  )
}
