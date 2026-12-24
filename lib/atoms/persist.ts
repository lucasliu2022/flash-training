import { atom } from 'jotai'
import { createDefaultProgress, createDefaultSettings } from '@/lib/progress'
import type { ProgressState, SettingsState, SrsMap } from '@/lib/types'

export const STORAGE_KEYS = {
  progress: 'ft:progress:v1',
  srs: 'ft:srs:v1',
  settings: 'ft:settings:v1',
} as const

/** 用户进度（星级、streak、成就、Pro、周积分…）—— 由 Bootstrap 从 localStorage 注入 */
export const progressAtom = atom<ProgressState>(createDefaultProgress())

/** SRS 单词状态：wordId -> SrsCardState */
export const srsAtom = atom<SrsMap>({})

/** 用户设置：闪现速度、音效、深色模式 */
export const settingsAtom = atom<SettingsState>(createDefaultSettings())

/** 本地数据是否已完成水合（避免 SSR 与客户端存储不一致） */
export const hydratedAtom = atom<boolean>(false)
