import { NextResponse } from 'next/server'
import { LEVELS, THEMES, WORDS } from '@/lib/data'
import type { LevelKey } from '@/lib/types'

export const runtime = 'nodejs'

const LEVEL_KEYS: LevelKey[] = ['beginner', 'intermediate', 'advanced']

/**
 * 词库查询接口：
 * GET /api/words?theme=daily&level=beginner&limit=20
 * 返回 { total, words, themes, levels }
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const theme = searchParams.get('theme')
  const level = searchParams.get('level')
  const limitParam = Number(searchParams.get('limit'))

  let words = WORDS
  if (theme) words = words.filter((word) => word.theme === theme)
  if (level && LEVEL_KEYS.includes(level as LevelKey)) {
    words = words.filter((word) => word.level === level)
  }
  if (Number.isFinite(limitParam) && limitParam > 0) {
    words = words.slice(0, Math.min(500, Math.floor(limitParam)))
  }

  return NextResponse.json({
    total: words.length,
    words,
    themes: THEMES.map((t) => ({ id: t.id, name: t.name, pro: t.pro })),
    levels: LEVELS.map((l) => ({ id: l.id, themeId: l.themeId, level: l.level, title: l.title })),
  })
}
