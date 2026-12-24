import type { LevelKey } from '@/lib/types'

export interface WordSeed {
  word: string
  phonetic: string
  pos: string
  meaning: string
  example: string
  exampleMeaning: string
  emoji: string
}

export type ThemeWords = Record<LevelKey, WordSeed[]>

export const LEVEL_KEYS: LevelKey[] = ['beginner', 'intermediate', 'advanced']

export const LEVEL_LABELS: Record<LevelKey, string> = {
  beginner: '入门',
  intermediate: '进阶',
  advanced: '高阶',
}
