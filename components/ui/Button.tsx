'use client'

import { motion, type HTMLMotionProps } from 'framer-motion'
import { buttonStyles, type ButtonSize, type ButtonVariant } from './button-styles'

export interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
}

/**
 * 主按钮：hover 轻抬 + 阴影加深，press 微缩放（transform/opacity，GPU 加速）。
 * 触控区始终 ≥ 44px。
 */
export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <motion.button
      type={type}
      whileHover={rest.disabled ? undefined : { y: -1 }}
      whileTap={rest.disabled ? undefined : { scale: 0.97 }}
      className={buttonStyles({ variant, size, className })}
      {...rest}
    >
      {children}
    </motion.button>
  )
}
