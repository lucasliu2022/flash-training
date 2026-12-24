import { Loader2 } from 'lucide-react'

export function LoadingScreen({ label = '加载中…' }: { label?: string }) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-3 text-muted">
      <Loader2 className="animate-spin text-primary-500" size={28} aria-hidden />
      <p className="text-sm">{label}</p>
      <span className="sr-only" role="status">
        {label}
      </span>
    </div>
  )
}
