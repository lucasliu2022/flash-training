import { THEME_MAP } from '@/lib/data'
import type { Word } from '@/lib/types'

const SIZE_CLASS: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'h-12 w-12 rounded-md text-2xl',
  md: 'h-20 w-20 rounded-lg text-4xl',
  lg: 'h-32 w-32 rounded-xl text-6xl',
  xl: 'h-40 w-40 rounded-xl text-[84px] sm:h-44 sm:w-44 sm:text-[96px]',
}

/**
 * 单词配图（扁平插画风代理）：主题渐变底 + 语义直接的 emoji 作为视觉锚点。
 * 零外部资源、可离线，适合全年龄与 SRS 双重编码。
 */
export function WordImage({
  word,
  size = 'md',
  className = '',
  decorative = false,
}: {
  word: Word
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  decorative?: boolean
}) {
  const theme = THEME_MAP[word.theme]
  return (
    <div
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : `${word.word} 的配图`}
      aria-hidden={decorative || undefined}
      className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br ${
        theme?.gradient ?? 'from-sky-400 to-indigo-500'
      } shadow-md ${SIZE_CLASS[size]} ${className}`}
    >
      <span className="absolute -left-5 -top-5 h-20 w-20 rounded-full bg-white/20" aria-hidden />
      <span className="absolute -bottom-6 -right-4 h-24 w-24 rounded-full bg-white/15" aria-hidden />
      <span className="absolute left-3 top-3 h-2 w-2 rounded-full bg-white/40" aria-hidden />
      <span className="relative select-none leading-none drop-shadow-sm" aria-hidden>
        {word.emoji}
      </span>
    </div>
  )
}
