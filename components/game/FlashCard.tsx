'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { WordImage } from '@/components/ui/WordImage'
import type { Word } from '@/lib/types'

/**
 * 单词闪现（招牌动效）：
 * 入场 scale 0.8→1 + 淡入（150ms ease-out）→ 停留（SRS 自适应）→ 退场左滑 + 淡出（150ms ease-in）。
 * 减少动效时仅做透明度淡入淡出。
 */
export function FlashCard({ word }: { word: Word }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      key={word.id}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
      animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -24, scale: 0.95 }}
      transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
      className="flex w-full flex-col items-center gap-7 text-center"
    >
      <div className="relative">
        {/* 微光晕：强化"闪"感 */}
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-10 -z-10 rounded-full bg-primary-500/20 blur-3xl"
        />
        <WordImage word={word} size="xl" />
      </div>

      <div className="w-full px-2">
        <h1 className="break-words text-[40px] font-bold leading-[1.1] tracking-tight sm:text-flash">
          {word.word}
        </h1>
        <p className="mt-2 text-base text-muted">
          {word.phonetic}
          <span className="mx-1.5 opacity-50">·</span>
          {word.pos}
        </p>
      </div>
    </motion.div>
  )
}
