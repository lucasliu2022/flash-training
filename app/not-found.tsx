import { LinkButton } from '@/components/ui/LinkButton'

export default function NotFound() {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center px-6 text-center">
      <span className="text-5xl" aria-hidden>
        🧭
      </span>
      <h1 className="mt-4 text-2xl font-extrabold tracking-tight">页面走丢了</h1>
      <p className="mt-2 max-w-xs text-sm text-muted">你访问的页面不存在，回首页继续闪单词吧。</p>
      <LinkButton href="/" size="lg" className="mt-6">
        返回首页
      </LinkButton>
    </div>
  )
}
