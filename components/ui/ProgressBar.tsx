/** 进度条：用 transform: scaleX 填充（GPU，不触发重排） */
export function ProgressBar({
  value,
  className = '',
  barClassName = 'bg-primary-500',
  label,
}: {
  value: number
  className?: string
  barClassName?: string
  label?: string
}) {
  const clamped = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0
  return (
    <div
      className={`h-2 w-full overflow-hidden rounded-full bg-surface-2 ${className}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      aria-label={label}
    >
      <div
        className={`h-full w-full origin-left rounded-full ${barClassName} transition-transform duration-200 ease-out`}
        style={{ transform: `scaleX(${clamped})` }}
      />
    </div>
  )
}
