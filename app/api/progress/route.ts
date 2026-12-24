import { NextResponse } from 'next/server'
import { getUserByToken, getUserSync, saveUserSync } from '@/lib/server/db'
import { readSessionToken } from '@/lib/server/session'
import type { ProgressState } from '@/lib/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** 拉取云端进度：{ data: { progress, srs } | null } */
export async function GET() {
  const token = await readSessionToken()
  const user = await getUserByToken(token)
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }
  const sync = await getUserSync(user.id)
  return NextResponse.json({
    data: sync ? { progress: sync.progress, srs: sync.srs } : null,
  })
}

/** 推送本地进度（服务端归一化并写入服务端时间戳） */
export async function PUT(req: Request) {
  const token = await readSessionToken()
  const user = await getUserByToken(token)
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }

  let body: { progress?: unknown; srs?: unknown } | null = null
  try {
    body = (await req.json()) as { progress?: unknown; srs?: unknown } | null
  } catch {
    body = null
  }

  if (
    !body ||
    typeof body.progress !== 'object' ||
    body.progress === null ||
    Array.isArray(body.progress)
  ) {
    return NextResponse.json({ error: '无效的进度数据' }, { status: 400 })
  }

  const updatedAt = await saveUserSync(
    user.id,
    body.progress as Partial<ProgressState>,
    body.srs,
  )
  if (updatedAt === null) {
    return NextResponse.json({ error: '用户不存在' }, { status: 404 })
  }
  return NextResponse.json({ ok: true, updatedAt })
}
