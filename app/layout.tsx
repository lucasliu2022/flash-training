import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { AppShell } from '@/components/AppShell'
import { Providers } from '@/components/providers'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: '闪现单词 · 单词界的音游',
    template: '%s · 闪现单词',
  },
  description:
    '高速闪现单词 + 图片，闯关式刷词，SRS 间隔重复保证真记住。180 个高频实用词，60 秒极速挑战与拼写挑战。',
  applicationName: '闪现单词',
  appleWebApp: {
    capable: true,
    title: '闪现单词',
    statusBarStyle: 'default',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f97316',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  )
}
