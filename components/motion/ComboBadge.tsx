'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { Flame } from 'lucide-react'

/**
 * 连击徽章：连击 ≥ 2 显示；tier 越高光晕越强（克制递进）：
 * - tier 0（2–4）：普通
 * - tier 1（5–9）：主色微光
 * - tier 2（10–19）：警告色光晕
 * - tier 3（20+）：光晕 + glow 阴影
 */
export function ComboBadge({ combo, tier }: { combo: number; tier: number }) {
  const reduceMotion = useReducedMotion()
  if (combo < 2) return <div className="h-8" aria-hidden />

  const tone =
    tier >= 3
      ? 'bg-warning/20 text-warning shadow-glow'
      : tier === 2
        ? 'bg-warning/15 text-warning'
        : tier === 1
          ? 'bg-primary-500/15 text-primary-600 dark:text-primary-400'
          : 'bg-surface-2 text-muted'

  return (
    <div className="flex h-8 items-center">
      <motion.span
        key={combo}
        initial={reduceMotion ? { opacity: 0 } : { scale: 0.6, y: 4, opacity: 0 }}
        animate={reduceMotion ? { opacity: 1 } : { scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring' as const, stiffness: 500, damping: 18 }}
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold tabular-nums ${tone}`}
        aria-live="polite"
        aria-label={`${combo} 连击`}
      >
        <Flame size={14} className={tier >= 1 ? 'fill-current' : ''} aria-hidden />
        <span>{combo}</span>
        <span className="text-[11px] font-medium opacity-80">连击</span>
      </motion.span>
    </div>
  )
}
