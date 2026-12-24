export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'light'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl'

const BASE =
  'inline-flex select-none items-center justify-center gap-2 rounded-lg font-semibold transition-colors duration-150 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary-500 text-white hover:bg-primary-600 shadow-sm hover:shadow-md',
  secondary: 'bg-surface text-ink border border-border hover:bg-surface-2 shadow-sm hover:shadow-md',
  ghost: 'text-ink hover:bg-surface-2',
  danger: 'bg-error text-white hover:brightness-95 shadow-sm',
  success: 'bg-success text-white hover:brightness-95 shadow-sm',
  light: 'bg-white text-primary-600 hover:bg-white/90 shadow-sm',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-3 py-1.5 text-sm',
  md: 'min-h-[44px] px-5 py-2.5 text-base',
  lg: 'min-h-[52px] px-6 py-3 text-lg',
  xl: 'min-h-[60px] px-7 py-4 text-xl',
}

export function buttonStyles(options: {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
} = {}): string {
  const { variant = 'primary', size = 'md', className = '' } = options
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`.trim()
}
