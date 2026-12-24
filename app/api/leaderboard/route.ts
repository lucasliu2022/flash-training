import { NextResponse } from 'next/server'
import { weekKey } from '@/lib/date'
import { getUserByToken, listLeaderboardUsers } from '@/lib/server/db'
import { readSessionToken } from '@/lib/server/session'
import type { LeaderboardEntry, LeaderboardResponse } from '@/lib/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SEED_NAMES = [
  '单词冲浪者',
  'Luna',
  '早八人',
  'Momo',
  '夜猫子',
  '小满',
  'Echo',
  '阿哲',
  'Kiki',
  '北岛',
  'Leo',
  '桃子',
]

type UnrankedEntry = Omit<LeaderboardEntry, 'rank'>

/** 字符串 → 32 位种子（FNV-1a） */
function hashSeed(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/** 确定性伪随机（mulberry32）：同一周次生成相同的种子榜 */
function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function maskEmail(email: string): string {
  const local = email.split('@')[0] || 'learner'
  if (local.length <= 2) return `${local[0] ?? 'u'}*`
  return `${local.slice(0, 3)}${local.length > 3 ? '***' : ''}`
}

export async function GET() {
  const wk = weekKey()
  const token = await readSessionToken()
  const me = await getUserByToken(token)

  // 种子用户：每周分数不同、但同一周内稳定
  const rand = mulberry32(hashSeed(`${wk}:flash-training:leaderboard`))
  const entries: UnrankedEntry[] = SEED_NAMES.map((name, index) => ({
    name,
    score: Math.round(180 + rand() * 640 + (SEED_NAMES.length - index) * 14),
    isMe: false,
    seed: true,
  }))

  // 真实用户：本周得分 > 0 的计入
  const rows = await listLeaderboardUsers()
  let meIncluded = false
  for (const row of rows) {
    if (row.weekKey !== wk || row.weekScore <= 0) continue
    const isMe = me !== null && row.id === me.id
    if (isMe) meIncluded = true
    entries.push({
      name: maskEmail(row.email),
      score: row.weekScore,
      isMe,
      seed: false,
    })
  }

  // 已登录但本周暂无得分：也展示自己（0 分）
  if (me && !meIncluded) {
    entries.push({ name: maskEmail(me.email), score: 0, isMe: true, seed: false })
  }

  const ranked: LeaderboardEntry[] = [...entries]
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .map((entry, index) => ({ ...entry, rank: index + 1 }))

  const visible = ranked.filter((entry) => entry.rank <= 50 || entry.isMe)
  const meEntry = ranked.find((entry) => entry.isMe) ?? null

  const payload: LeaderboardResponse = {
    weekKey: wk,
    entries: visible,
    me: meEntry,
    updatedAt: Date.now(),
  }
  return NextResponse.json(payload)
}
