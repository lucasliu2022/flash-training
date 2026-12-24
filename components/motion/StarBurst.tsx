'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { Star } from 'lucide-react'

/**
 * 通关星星逐颗弹出：stagger 150ms，spring 弹性 + 旋转。
 * 减少动效时直接以淡入展示，不播放弹跳序列。
 */
export function StarBurst({
  stars,
  size = 56,
  className = '',
}: {
  stars: number
  size?: number
  className?: string
}) {
  const reduceMotion = useReducedMotion()
  return (
    <div
      role="img"
      aria-label={`获得 ${stars} / 3 星`}
      className={`flex items-center justify-center gap-3 ${className}`}
    >
      {[0, 1, 2].map((i) => {
        const filled = i < stars
        return (
          <motion.span
            key={i}
            initial={reduceMotion ? { opacity: 0 } : { scale: 0, rotate: -30, opacity: 0 }}
            animate={
              reduceMotion
                ? { opacity: 1 }
                : { scale: filled ? 1 : 0.72, rotate: 0, opacity: 1 }
            }
            transition={
              reduceMotion
                ? { duration: 0.15 }
                : { delay: i * 0.15, type: 'spring' as const, stiffness: 400, damping: 15 }
            }
            className="inline-flex"
          >
            <Star
              size={size}
              strokeWidth={2.2}
              className={
                filled
                  ? 'fill-warning text-warning drop-shadow-[0_4px_10px_hsl(40_95%_55%/0.35)]'
                  : 'fill-transparent text-muted/35'
              }
            />
          </motion.span>
        )
      })}
    </div>
  )
}
