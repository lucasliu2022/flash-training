import type { Config } from 'tailwindcss'

/**
 * 设计令牌 → theme.extend（Tailwind CSS v3）
 * 语义色使用 CSS 变量，:root / .dark 两套值见 app/globals.css，实现无痛深色模式。
 */
const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: 'hsl(16 100% 96% / <alpha-value>)',
          100: 'hsl(16 95% 91% / <alpha-value>)',
          400: 'hsl(16 90% 66% / <alpha-value>)',
          500: 'hsl(var(--primary-500) / <alpha-value>)',
          600: 'hsl(var(--primary-600) / <alpha-value>)',
          700: 'hsl(16 85% 42% / <alpha-value>)',
        },
        success: 'hsl(145 65% 45% / <alpha-value>)',
        error: 'hsl(0 75% 58% / <alpha-value>)',
        warning: 'hsl(40 95% 55% / <alpha-value>)',
        bg: 'hsl(var(--bg) / <alpha-value>)',
        surface: 'hsl(var(--surface) / <alpha-value>)',
        'surface-2': 'hsl(var(--surface-2) / <alpha-value>)',
        ink: 'hsl(var(--ink) / <alpha-value>)',
        muted: 'hsl(var(--muted) / <alpha-value>)',
        border: 'hsl(var(--border) / <alpha-value>)',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          'sans-serif',
        ],
      },
      fontSize: {
        flash: ['56px', { lineHeight: '1.1', fontWeight: '700' }],
        'word-answer': ['20px', { lineHeight: '1.4', fontWeight: '600' }],
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
      },
      boxShadow: {
        sm: '0 1px 2px hsl(220 25% 15% / 0.06)',
        md: '0 4px 12px hsl(220 25% 15% / 0.10)',
        lg: '0 12px 32px hsl(220 25% 15% / 0.16)',
        glow: '0 0 24px hsl(16 90% 58% / 0.45)',
      },
      keyframes: {
        'flash-in': {
          '0%': { opacity: '0', transform: 'scale(0.8)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'pulse-soft': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.05)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'flash-in': 'flash-in 150ms cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
        'fade-up': 'fade-up 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
      },
    },
  },
  plugins: [],
}

export default config
