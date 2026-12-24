'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, Volume2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { WordImage } from '@/components/ui/WordImage'
import { QUESTION_TYPE_LABEL } from '@/lib/game/questions'
import type { Question, Word } from '@/lib/types'

export interface SubmittedAnswer {
  correct: boolean
  selectedId: string | null
  text: string
  elapsedMs: number
  gained: number
}

interface QuizPanelProps {
  question: Question
  word: Word
  phase: 'quiz' | 'feedback'
  answer: SubmittedAnswer | null
  onAnswer: (selectedId: string | null, text: string) => void
  onSpeak?: () => void
  /** 面板真正挂载（动画结束后）时通知父级开始计时 */
  onReady?: () => void
}

/**
 * 主动回忆测试：选义 / 选词 / 图词匹配 / 拼写。
 * 答对：选中项弹跳 + 绿；答错：轻抖 + 红，并高亮正确项（温和、不惩罚）。
 * 支持键盘 1–4 选项、Enter 提交拼写。
 */
export function QuizPanel({
  question,
  word,
  phase,
  answer,
  onAnswer,
  onSpeak,
  onReady,
}: QuizPanelProps) {
  const reduceMotion = useReducedMotion()
  const isFeedback = phase === 'feedback'
  const isSpell = question.type === 'spell'
  const [text, setText] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady

  // 挂载即视为题目开始（AnimatePresence 退场动画结束后）
  useEffect(() => {
    onReadyRef.current?.()
  }, [])

  // 键盘 1–4 选择选项
  useEffect(() => {
    if (isSpell || isFeedback) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const index = Number(e.key) - 1
      if (!Number.isInteger(index) || index < 0 || index > 3) return
      const option = question.options?.[index]
      if (!option) return
      e.preventDefault()
      onAnswer(option.id, '')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isSpell, isFeedback, question, onAnswer])

  // 拼写题挂载聚焦输入框
  useEffect(() => {
    if (isSpell) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 170)
      return () => window.clearTimeout(id)
    }
  }, [isSpell])

  const submitSpell = () => {
    if (isFeedback) return
    const value = text.trim()
    if (!value) return
    onAnswer(null, value)
  }

  const speakerButton = onSpeak ? (
    <button
      type="button"
      onClick={onSpeak}
      aria-label="播放单词发音"
      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-primary-600"
    >
      <Volume2 size={18} aria-hidden />
    </button>
  ) : null

  return (
    <div className="flex w-full max-w-[480px] flex-col items-center gap-6">
      {/* ---------- 题干 ---------- */}
      {question.type === 'meaning' && (
        <div className="flex flex-col items-center gap-1.5 text-center">
          <p className="text-xs font-medium tracking-wide text-muted">
            {QUESTION_TYPE_LABEL[question.type]} · 它的意思是？
          </p>
          <div className="flex items-center justify-center gap-1">
            <h2 className="break-words text-[38px] font-bold leading-tight tracking-tight sm:text-[46px]">
              {question.prompt}
            </h2>
            {speakerButton}
          </div>
          <p className="text-base text-muted">{question.promptSub}</p>
        </div>
      )}

      {question.type === 'word' && (
        <div className="flex flex-col items-center gap-1.5 text-center">
          <p className="text-xs font-medium tracking-wide text-muted">
            {QUESTION_TYPE_LABEL[question.type]} · 选出对应的英文单词
          </p>
          <h2 className="text-balance break-words text-[28px] font-bold leading-snug sm:text-[34px]">
            {question.prompt}
          </h2>
          <p className="text-base text-muted">{question.promptSub}</p>
        </div>
      )}

      {question.type === 'image' && (
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-xs font-medium tracking-wide text-muted">
            {QUESTION_TYPE_LABEL[question.type]} · 选出对应的英文单词
          </p>
          <WordImage word={word} size="lg" />
        </div>
      )}

      {question.type === 'spell' && (
        <div className="flex flex-col items-center gap-1.5 text-center">
          <p className="text-xs font-medium tracking-wide text-muted">
            {QUESTION_TYPE_LABEL[question.type]} · 根据释义拼出单词
          </p>
          <h2 className="text-balance break-words text-[28px] font-bold leading-snug sm:text-[34px]">
            {question.prompt}
          </h2>
          <div className="flex items-center justify-center gap-1 text-base text-muted">
            <span>{question.phonetic}</span>
            {speakerButton}
          </div>
        </div>
      )}

      {/* ---------- 答题区 ---------- */}
      {isSpell ? (
        <form
          className="w-full"
          onSubmit={(e) => {
            e.preventDefault()
            submitSpell()
          }}
        >
          <label htmlFor="spell-input" className="sr-only">
            输入英文单词
          </label>
          <input
            id="spell-input"
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={isFeedback}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="输入英文单词…"
            className={`w-full rounded-lg border-2 bg-surface px-4 py-3.5 text-center text-2xl font-semibold tracking-wide shadow-sm outline-none transition-colors placeholder:text-base placeholder:font-normal placeholder:tracking-normal placeholder:text-muted/60 ${
              isFeedback
                ? answer?.correct
                  ? 'border-success text-success'
                  : 'border-error text-error'
                : 'border-border focus:border-primary-500'
            }`}
          />
          {!isFeedback && (
            <Button type="submit" size="lg" className="mt-3 w-full" disabled={!text.trim()}>
              提交答案
            </Button>
          )}
        </form>
      ) : (
        <div className="flex w-full flex-col gap-3" role="group" aria-label="选项">
          {(question.options ?? []).map((option, index) => {
            const isCorrectOption = option.id === question.answerId
            const isSelected = answer?.selectedId === option.id
            const showCorrect = isFeedback && isCorrectOption
            const showWrong = isFeedback && isSelected && !isCorrectOption

            const stateClasses = showCorrect
              ? 'border-success bg-success/10 text-ink'
              : showWrong
                ? 'border-error bg-error/10 text-ink'
                : isFeedback
                  ? 'border-border bg-surface text-muted opacity-60'
                  : 'border-border bg-surface text-ink hover:border-primary-400 hover:bg-surface-2'

            const badgeClasses = showCorrect
              ? 'bg-success text-white'
              : showWrong
                ? 'bg-error text-white'
                : 'bg-surface-2 text-muted'

            return (
              <motion.button
                key={option.id}
                type="button"
                disabled={isFeedback}
                onClick={() => onAnswer(option.id, '')}
                whileHover={isFeedback ? undefined : { y: -1 }}
                whileTap={isFeedback ? undefined : { scale: 0.98 }}
                animate={
                  reduceMotion
                    ? undefined
                    : showWrong
                      ? { x: [0, -6, 6, -3, 0] }
                      : showCorrect && isSelected
                        ? { scale: [1, 1.05, 1] }
                        : { x: 0, scale: 1 }
                }
                transition={showWrong ? { duration: 0.3 } : { duration: 0.2 }}
                className={`flex min-h-[60px] w-full items-center gap-3 rounded-md border-2 px-4 py-3 text-left shadow-sm transition-colors ${stateClasses}`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold ${badgeClasses}`}
                  aria-hidden
                >
                  {showCorrect ? (
                    <Check size={16} />
                  ) : showWrong ? (
                    <X size={16} />
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="flex-1 text-word-answer leading-snug">{option.label}</span>
              </motion.button>
            )
          })}
        </div>
      )}

      {/* ---------- 反馈条 ---------- */}
      <AnimatePresence>
        {isFeedback && answer && (
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role="status"
            className={`w-full rounded-md px-4 py-3 text-center text-sm font-semibold ${
              answer.correct ? 'bg-success/10 text-success' : 'bg-error/10 text-error'
            }`}
          >
            {answer.correct
              ? `答对了！+${answer.gained} 分`
              : isSpell
                ? `正确答案：${word.word}（${word.phonetic}）`
                : `正确答案：${word.word} · ${word.meaning}`}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
