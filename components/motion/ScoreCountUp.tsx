'use client'

import { useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'

/** 分数数字滚动（~600ms，ease-out）；减少动效时直接显示终值 */
export function ScoreCountUp({
  value,
  duration = 600,
  className = '',
}: {
  value: number
  duration?: number
  className?: string
}) {
  const reduceMotion = useReducedMotion()
  const [display, setDisplay] = useState(reduceMotion ? value : 0)

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(value)
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      setDisplay(Math.round(value * eased))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration, reduceMotion])

  return (
    <span className={className} aria-label={`${value} 分`}>
      {display.toLocaleString('en-US')}
    </span>
  )
}
