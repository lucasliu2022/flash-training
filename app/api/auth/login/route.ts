import { NextResponse } from 'next/server'
import { loginUser } from '@/lib/server/db'
import { SESSION_COOKIE, sessionCookieOptions } from '@/lib/server/session'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  let body: { email?: unknown; password?: unknown } | null = null
  try {
    body = (await req.json()) as { email?: unknown; password?: unknown } | null
  } catch {
    body = null
  }

  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!email || !password) {
    return NextResponse.json({ error: '请输入邮箱和密码' }, { status: 400 })
  }

  const result = await loginUser(email, password)
  if (!result.ok) {
    return NextResponse.json({ error: '邮箱或密码不正确' }, { status: 401 })
  }

  const res = NextResponse.json({ user: result.user })
  res.cookies.set(SESSION_COOKIE, result.token, sessionCookieOptions())
  return res
}
