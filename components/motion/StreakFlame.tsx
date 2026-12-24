'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { Flame } from 'lucide-react'

const SIZE = {
  sm: { icon: 16, text: 'text-sm' },
  md: { icon: 20, text: 'text-base' },
  lg: { icon: 28, text: 'text-xl' },
} as const

/** 连胜火焰：有连胜时持续轻微脉动（~2s 循环）；减少动效时静态 */
export function StreakFlame({
  streakDays,
  size = 'md',
  className = '',
  compact = false,
}: {
  streakDays: number
  size?: keyof typeof SIZE
  className?: string
  compact?: boolean
}) {
  const reduceMotion = useReducedMotion()
  const active = streakDays > 0
  const s = SIZE[size]
  return (
    <div className={`inline-flex items-center gap-1 font-semibold ${s.text} ${className}`}>
      <motion.span
        className="inline-flex"
        animate={active && !reduceMotion ? { scale: [1, 1.06, 1] } : { scale: 1 }}
        transition={
          active && !reduceMotion
            ? { duration: 2, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.2 }
        }
        aria-hidden
      >
        <Flame
          size={s.icon}
          className={active ? 'fill-warning text-warning' : 'text-muted/50'}
          strokeWidth={2.2}
        />
      </motion.span>
      {compact ? (
        <span className="tabular-nums">{streakDays}</span>
      ) : (
        <span className="tabular-nums">
          连胜 {streakDays} 天
        </span>
      )}
    </div>
  )
}
