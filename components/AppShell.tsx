'use client'

import { useAtomValue } from 'jotai'
import { BookOpen, Crown, Home, PenLine, Settings, User, Zap } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { StreakFlame } from '@/components/motion/StreakFlame'
import { hydratedAtom, progressAtom } from '@/lib/atoms/persist'

const NAV = [
  { href: '/', label: '闯关', icon: Home },
  { href: '/review', label: '复习', icon: BookOpen },
  { href: '/speed', label: '极速', icon: Zap },
  { href: '/spell', label: '拼写', icon: PenLine },
  { href: '/profile', label: '我的', icon: User },
] as const

/** 沉浸式页面（自带 HUD / 返回按钮），不显示全局 header 与底部导航 */
const BARE_PREFIXES = ['/level', '/result', '/speed', '/spell', '/review']

function isBare(pathname: string): boolean {
  return BARE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

/** 应用外壳：桌面/移动端一致的顶部栏 + 底部 5 标签导航 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/'
  const hydrated = useAtomValue(hydratedAtom)
  const progress = useAtomValue(progressAtom)

  if (isBare(pathname)) {
    return <>{children}</>
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4">
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-md text-base font-extrabold tracking-tight"
          >
            <span aria-hidden>⚡</span>
            <span>闪现单词</span>
          </Link>
          <div className="flex items-center gap-1">
            {hydrated && (
              <StreakFlame streakDays={progress.streakDays} size="sm" compact className="mr-1 px-1.5 text-muted" />
            )}
            <Link
              href="/subscribe"
              aria-label="订阅 Pro"
              className={`flex h-10 w-10 items-center justify-center rounded-md transition-colors hover:bg-surface-2 ${
                progress.pro ? 'text-warning' : 'text-muted hover:text-ink'
              }`}
            >
              {progress.pro ? (
                <Crown size={19} className="fill-warning/25" aria-hidden />
              ) : (
                <Crown size={19} aria-hidden />
              )}
            </Link>
            <Link
              href="/settings"
              aria-label="设置"
              className="flex h-10 w-10 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <Settings size={19} aria-hidden />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-28 pt-5">{children}</main>

      <nav
        aria-label="主导航"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur-md safe-bottom"
      >
        <div className="mx-auto grid w-full max-w-2xl grid-cols-5 px-2 pt-1.5">
          {NAV.map((item) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-md px-1 py-1 text-[11px] font-semibold transition-colors ${
                  active ? 'text-primary-600 dark:text-primary-400' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon size={21} strokeWidth={active ? 2.5 : 2} aria-hidden />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
