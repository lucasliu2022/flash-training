'use client'

import { Pause } from 'lucide-react'
import { ComboBadge } from '@/components/motion/ComboBadge'
import { ProgressBar } from '@/components/ui/ProgressBar'

/**
 * 游戏内 HUD：极简 chrome —— 暂停按钮 + 细进度条 + 得分/连击。
 * 焦点永远留给中央的单词与题目。
 */
export function GameHud({
  progress,
  mastered,
  total,
  score,
  combo,
  tier,
  title,
  onPause,
  pauseDisabled = false,
  counterLabel,
}: {
  progress: number
  mastered: number
  total: number
  score: number
  combo: number
  tier: number
  title?: string
  onPause: () => void
  pauseDisabled?: boolean
  /** 覆盖右侧计数文本（如极速模式的剩余秒数、拼写模式的题号） */
  counterLabel?: string
}) {
  return (
    <header className="mx-auto w-full max-w-[520px] px-4 pt-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onPause}
          disabled={pauseDisabled}
          aria-label="暂停闯关"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-40"
        >
          <Pause size={20} aria-hidden />
        </button>
        <ProgressBar
          value={progress}
          className="flex-1"
          label={title ? `${title} 进度` : '关卡进度'}
        />
        <span className="w-12 shrink-0 text-right text-xs font-semibold tabular-nums text-muted">
          {counterLabel ?? `${mastered}/${total}`}
        </span>
      </div>
      <div className="mt-1 flex h-9 items-center justify-between gap-2 pl-1">
        <span className="truncate text-xs font-medium text-muted">{title}</span>
        <div className="flex items-center gap-2">
          <ComboBadge combo={combo} tier={tier} />
          <span
            className="min-w-[3.5rem] text-right text-sm font-bold tabular-nums"
            aria-label={`当前得分 ${score}`}
          >
            {score} 分
          </span>
        </div>
      </div>
    </header>
  )
}
