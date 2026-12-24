import { WORDS } from '@/lib/data'
import type { Question, QuestionOption, QuestionType, Word } from '@/lib/types'
import { shuffle } from './random'

/** 选项数量（1 正确 + 3 干扰） */
export const OPTION_COUNT = 4

/**
 * 题型轮换策略：
 * - 复习模式（masteryTarget = 1）：随机混合题型
 * - 首见词：看词选义（识别）
 * - 连对 1 次：入门→图词匹配，进阶/高阶→看义选词
 * - 高阶词在"即将掌握"时必须通过拼写（输出）
 * - 答错后回到识别题，降低挫败
 */
export function chooseQuestionType(
  word: Word,
  encounter: number,
  streak: number,
  masteryTarget: number,
  rng: () => number = Math.random,
): QuestionType {
  if (masteryTarget <= 1) {
    const options: QuestionType[] =
      word.level === 'advanced'
        ? ['word', 'spell', 'image']
        : word.level === 'intermediate'
          ? ['meaning', 'word', 'image']
          : ['meaning', 'image', 'word']
    return options[Math.floor(rng() * options.length)]
  }

  if (encounter === 0) return 'meaning'
  if (streak === 0) return 'meaning'
  if (word.level === 'advanced' && streak >= masteryTarget - 1) return 'spell'
  if (streak === 1) return word.level === 'beginner' ? 'image' : 'word'
  return encounter % 2 === 0 ? 'image' : 'word'
}

/** 干扰项池：优先同主题同难度 → 同主题 → 全部词库 */
function distractorPool(word: Word): Word[] {
  const sameLevel = WORDS.filter(
    (w) => w.id !== word.id && w.theme === word.theme && w.level === word.level,
  )
  if (sameLevel.length >= OPTION_COUNT - 1) return sameLevel
  const sameTheme = WORDS.filter((w) => w.id !== word.id && w.theme === word.theme)
  if (sameTheme.length >= OPTION_COUNT - 1) return sameTheme
  return WORDS.filter((w) => w.id !== word.id)
}

function buildOptions(
  word: Word,
  labelOf: (w: Word) => string,
  rng: () => number,
): QuestionOption[] {
  const seen = new Set<string>([labelOf(word)])
  const options: QuestionOption[] = [{ id: word.id, label: labelOf(word) }]

  for (const candidate of shuffle(distractorPool(word), rng)) {
    if (options.length >= OPTION_COUNT) break
    const label = labelOf(candidate)
    if (seen.has(label)) continue
    seen.add(label)
    options.push({ id: candidate.id, label })
  }

  return shuffle(options, rng)
}

/** 根据题型 + 目标词生成一道题 */
export function generateQuestion(
  word: Word,
  type: QuestionType,
  rng: () => number = Math.random,
): Question {
  switch (type) {
    case 'meaning':
      return {
        type,
        wordId: word.id,
        prompt: word.word,
        promptSub: `${word.phonetic} · ${word.pos}`,
        options: buildOptions(word, (w) => w.meaning, rng),
        answerId: word.id,
      }
    case 'word':
      return {
        type,
        wordId: word.id,
        prompt: word.meaning,
        promptSub: word.pos,
        options: buildOptions(word, (w) => w.word, rng),
        answerId: word.id,
      }
    case 'image':
      return {
        type,
        wordId: word.id,
        prompt: word.emoji,
        promptSub: '选出对应的单词',
        options: buildOptions(word, (w) => w.word, rng),
        answerId: word.id,
      }
    case 'spell':
      return {
        type,
        wordId: word.id,
        prompt: word.meaning,
        promptSub: word.pos,
        phonetic: word.phonetic,
        answerText: word.word.toLowerCase(),
      }
  }
}

/** 判断题干类型需要的提示标签 */
export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  meaning: '看词选义',
  word: '看义选词',
  image: '图词匹配',
  spell: '拼写挑战',
}

/** 拼写题答案标准化（忽略大小写与首尾空格） */
export function normalizeSpelling(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, ' ')
}
