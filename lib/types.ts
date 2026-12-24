/** ---------- 内容模型 ---------- */

export type LevelKey = 'beginner' | 'intermediate' | 'advanced'

export interface Theme {
  id: string
  name: string
  description: string
  emoji: string
  /** Tailwind gradient classes, e.g. "from-sky-400 to-indigo-500" */
  gradient: string
  /** 订阅（Pro）专属主题 */
  pro: boolean
}

export interface Word {
  id: string
  word: string
  phonetic: string
  pos: string
  meaning: string
  example: string
  exampleMeaning: string
  /** 扁平插画代理：语义直接的 emoji，由 WordImage 渲染成插画卡片 */
  emoji: string
  theme: string
  level: LevelKey
  freq: number
}

export interface Level {
  id: string
  themeId: string
  level: LevelKey
  title: string
  /** 该主题内的顺序：0 入门 / 1 进阶 / 2 高阶 */
  order: number
  wordIds: string[]
}

/** ---------- 学习引擎（SM-2） ---------- */

export interface SrsCardState {
  /** 连续答对次数（SM-2 n） */
  repetition: number
  /** 当前间隔（天） */
  interval: number
  /** 难度因子（>=1.3） */
  easeFactor: number
  /** 下次复习时间戳（ms） */
  dueAt: number
  /** 遗忘次数（答题错误） */
  lapses: number
  /** 复习总次数 */
  reps: number
  lastReviewedAt: number | null
  /** 连续答对次数（用于自适应闪现节奏与掌握判定） */
  correctStreak: number
  /** 是否曾经答对过 */
  learned: boolean
  /** 是否达到过掌握（连续 N 次答对） */
  mastered: boolean
}

export type SrsMap = Record<string, SrsCardState>

/** ---------- 用户进度 ---------- */

export interface ProgressState {
  version: number
  /** levelId -> 0-3 星 */
  levelStars: Record<string, number>
  lastPlayedLevelId: string | null
  streakDays: number
  /** YYYY-MM-DD（本地时区） */
  lastActiveDate: string | null
  totalCorrect: number
  totalAnswered: number
  todayDate: string | null
  todayCorrect: number
  dailyGoal: number
  /** 周榜：YYYY-Www */
  weekKey: string
  weekScore: number
  bestSpeedScore: number
  bestSpellScore: number
  speedRunsDate: string | null
  speedRunsToday: number
  /** 已解锁成就 id */
  achievements: string[]
  /** 订阅状态（演示：模拟开通） */
  pro: boolean
  updatedAt: number
}

export type FlashSpeed = 'slow' | 'normal' | 'fast' | 'turbo'

export interface SettingsState {
  version: number
  flashSpeed: FlashSpeed
  soundEnabled: boolean
  darkMode: boolean
  updatedAt: number
}

/** ---------- 题目与会话 ---------- */

export type QuestionType = 'meaning' | 'word' | 'image' | 'spell'

export interface QuestionOption {
  id: string
  label: string
}

export interface Question {
  type: QuestionType
  wordId: string
  /** 题干主内容（单词 / 中文释义 / emoji / 中文释义） */
  prompt: string
  promptSub?: string
  /** 用于拼写题：音标 */
  phonetic?: string
  options?: QuestionOption[]
  /** 正确选项的词 id（选择题） */
  answerId?: string
  /** 拼写题正确答案（小写） */
  answerText?: string
}

export type SessionMode = 'level' | 'review' | 'speed' | 'spell'

export interface SessionResult {
  mode: SessionMode
  levelId?: string
  title: string
  score: number
  stars: number
  accuracy: number
  maxCombo: number
  totalQuestions: number
  correct: number
  durationMs: number
  wordCount?: number
  /** 新解锁的成就 id */
  newAchievements?: string[]
  /** 是否刷新个人最佳 */
  newBest?: boolean
  createdAt: number
}

/** ---------- 账户与同步 ---------- */

export interface AuthUser {
  id: string
  email: string
}

export interface SyncPayload {
  progress: ProgressState
  srs: SrsMap
}

export type AuthState = {
  user: AuthUser | null
  /** 登录状态是否已探测完成 */
  ready: boolean
}

export type SyncStatus = 'guest' | 'idle' | 'syncing' | 'synced' | 'error'

/** ---------- 成就 ---------- */

export interface Achievement {
  id: string
  name: string
  description: string
  emoji: string
}

/** ---------- 周排行榜 ---------- */

export interface LeaderboardEntry {
  rank: number
  name: string
  score: number
  isMe: boolean
  /** 种子用户（营造排行榜氛围的演示数据） */
  seed: boolean
}

export interface LeaderboardResponse {
  weekKey: string
  entries: LeaderboardEntry[]
  me: LeaderboardEntry | null
  updatedAt: number
}
