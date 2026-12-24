import { cookies } from 'next/headers'

export const SESSION_COOKIE = 'ft_session'
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

/** 从请求 cookie 中读取会话 token（未登录返回 null） */
export async function readSessionToken(): Promise<string | null> {
  try {
    const jar = await cookies()
    return jar.get(SESSION_COOKIE)?.value ?? null
  } catch {
    return null
  }
}

/**
 * 会话 cookie 选项：
 * - HttpOnly：JS 无法读取，降低 XSS 窃取风险
 * - SameSite=Lax：跨站请求不携带，降低 CSRF 风险
 * - secure=false：本地演示环境可能运行在纯 http（localhost），便于开发与构建验证
 */
export function sessionCookieOptions(maxAge: number = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
    secure: false,
  }
}
