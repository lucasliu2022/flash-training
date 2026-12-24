import type { Level, LevelKey, Theme, Word } from '@/lib/types'
import { dailyWords } from './words/daily'
import { foodWords } from './words/food'
import { travelWords } from './words/travel'
import { workWords } from './words/work'
import { LEVEL_KEYS, LEVEL_LABELS, type ThemeWords } from './word-seed'

const RAW: Record<string, ThemeWords> = {
  daily: dailyWords,
  food: foodWords,
  travel: travelWords,
  work: workWords,
}

export const THEMES: Theme[] = [
  {
    id: 'daily',
    name: '日常交际',
    description: '问候、介绍与日常表达',
    emoji: '💬',
    gradient: 'from-sky-400 to-indigo-500',
    pro: false,
  },
  {
    id: 'food',
    name: '饮食购物',
    description: '点餐、超市与讨价还价',
    emoji: '🛒',
    gradient: 'from-amber-400 to-orange-500',
    pro: false,
  },
  {
    id: 'travel',
    name: '出行旅行',
    description: '机场、酒店与问路',
    emoji: '✈️',
    gradient: 'from-teal-400 to-cyan-600',
    pro: true,
  },
  {
    id: 'work',
    name: '职场办公',
    description: '会议、邮件与面试',
    emoji: '💼',
    gradient: 'from-violet-500 to-fuchsia-500',
    pro: true,
  },
]

function makeWordId(word: string): string {
  return word.toLowerCase().replace(/[^a-z]/g, '')
}

export const WORDS: Word[] = THEMES.flatMap((theme) =>
  LEVEL_KEYS.flatMap((level) =>
    RAW[theme.id][level].map((seed, index) => ({
      ...seed,
      id: makeWordId(seed.word),
      theme: theme.id,
      level,
      freq: index + 1,
    })),
  ),
)

export const WORD_MAP: Record<string, Word> = Object.fromEntries(
  WORDS.map((word) => [word.id, word]),
)

export const THEME_MAP: Record<string, Theme> = Object.fromEntries(
  THEMES.map((theme) => [theme.id, theme]),
)

export const LEVELS: Level[] = THEMES.flatMap((theme) =>
  LEVEL_KEYS.map((level, order) => ({
    id: `${theme.id}-${level}`,
    themeId: theme.id,
    level,
    title: LEVEL_LABELS[level],
    order,
    wordIds: WORDS.filter((w) => w.theme === theme.id && w.level === level).map((w) => w.id),
  })),
)

export const LEVEL_MAP: Record<string, Level> = Object.fromEntries(
  LEVELS.map((level) => [level.id, level]),
)

export function getLevelWords(levelId: string): Word[] {
  const level = LEVEL_MAP[levelId]
  if (!level) return []
  return level.wordIds.map((id) => WORD_MAP[id]).filter(Boolean)
}

export function getLevelName(levelId: string): string {
  const level = LEVEL_MAP[levelId]
  if (!level) return ''
  const theme = THEME_MAP[level.themeId]
  return `${theme?.name ?? ''} · ${level.title}`
}

export function getThemeLevels(themeId: string): Level[] {
  return LEVELS.filter((level) => level.themeId === themeId).sort((a, b) => a.order - b.order)
}

/** 关卡全局顺序中的下一关（同主题优先，其次下一主题） */
export function getNextLevel(levelId: string): Level | null {
  const sorted = THEMES.flatMap((theme) => getThemeLevels(theme.id))
  const index = sorted.findIndex((level) => level.id === levelId)
  if (index < 0 || index === sorted.length - 1) return null
  return sorted[index + 1]
}

/** 主循环每关需要连续答对的次数（掌握判定） */
export function getMasteryTarget(level: LevelKey): number {
  return level === 'advanced' ? 3 : 2
}

/** 所有词库涉及的难度题型配置 */
export function getWordsByLevel(level: LevelKey): Word[] {
  return WORDS.filter((word) => word.level === level)
}

export { LEVEL_KEYS, LEVEL_LABELS }
export type { ThemeWords }
