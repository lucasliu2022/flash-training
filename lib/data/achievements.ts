import type { Achievement } from '@/lib/types'

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_clear', name: '初次通关', description: '完成任意一个关卡', emoji: '🎉' },
  { id: 'three_stars', name: '完美通关', description: '任意关卡获得 3 星', emoji: '⭐' },
  { id: 'combo_10', name: '连击达人', description: '单局连击达到 10', emoji: '🔥' },
  { id: 'combo_20', name: '连击大师', description: '单局连击达到 20', emoji: '⚡' },
  { id: 'streak_3', name: '三日连胜', description: '连续学习 3 天', emoji: '📅' },
  { id: 'streak_7', name: '七日连胜', description: '连续学习 7 天', emoji: '🏆' },
  { id: 'words_50', name: '词汇新星', description: '学会 50 个单词', emoji: '📚' },
  { id: 'master_50', name: '记忆大师', description: '掌握 50 个单词', emoji: '🧠' },
  { id: 'speed_200', name: '极速新星', description: '极速挑战单局得分达到 200', emoji: '⏱️' },
  { id: 'spell_8', name: '拼写高手', description: '拼写挑战单局答对 8 题', emoji: '✍️' },
]

export const ACHIEVEMENT_MAP: Record<string, Achievement> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
)
