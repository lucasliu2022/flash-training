import { Star } from 'lucide-react'

/** 静态星级（首页卡片、结算摘要等） */
export function StarRating({
  value,
  size = 16,
  className = '',
}: {
  value: number
  size?: number
  className?: string
}) {
  return (
    <span
      role="img"
      aria-label={`${value} / 3 星`}
      className={`inline-flex items-center gap-0.5 ${className}`}
    >
      {[0, 1, 2].map((i) => (
        <Star
          key={i}
          size={size}
          strokeWidth={2.2}
          className={i < value ? 'fill-warning text-warning' : 'fill-transparent text-muted/40'}
        />
      ))}
    </span>
  )
}
