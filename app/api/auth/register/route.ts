import { NextResponse } from 'next/server'
import { registerUser } from '@/lib/server/db'
import { SESSION_COOKIE, sessionCookieOptions } from '@/lib/server/session'

export const runtime = 'nodejs'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(req: Request) {
  let body: { email?: unknown; password?: unknown } | null = null
  try {
    body = (await req.json()) as { email?: unknown; password?: unknown } | null
  } catch {
    body = null
  }

  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: '请输入有效的邮箱地址' }, { status: 400 })
  }
  if (password.length < 6) {
    return NextResponse.json({ error: '密码至少需要 6 位' }, { status: 400 })
  }
  if (password.length > 128) {
    return NextResponse.json({ error: '密码不能超过 128 位' }, { status: 400 })
  }

  const result = await registerUser(email, password)
  if (!result.ok) {
    return NextResponse.json({ error: '该邮箱已注册，请直接登录' }, { status: 409 })
  }

  const res = NextResponse.json({ user: result.user }, { status: 201 })
  res.cookies.set(SESSION_COOKIE, result.token, sessionCookieOptions())
  return res
}
