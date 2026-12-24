'use client'

import { useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'

const COLORS = ['#f97316', '#22c55e', '#f59e0b', '#8b5cf6', '#0ea5e9', '#ec4899']

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  rot: number
  vr: number
  shape: 'rect' | 'circle'
}

/**
 * 通关彩带：Canvas 实现（少量 DOM），从顶部洒落 ~1.8s。
 * prefers-reduced-motion 时完全不渲染。
 */
export function Confetti({
  active,
  duration = 1800,
  count = 110,
}: {
  active: boolean
  duration?: number
  count?: number
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (!active || reduceMotion) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let stopped = false
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let width = window.innerWidth
    let height = window.innerHeight

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: -20 - Math.random() * 120,
      vx: (Math.random() - 0.5) * 2.4,
      vy: 1.8 + Math.random() * 2.8,
      size: 5 + Math.random() * 7,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.28,
      shape: Math.random() > 0.5 ? 'rect' : 'circle',
    }))

    const start = performance.now()
    const draw = (now: number) => {
      if (stopped) return
      const elapsed = now - start
      const fade = Math.max(0, 1 - Math.max(0, elapsed - duration * 0.7) / (duration * 0.5))
      ctx.clearRect(0, 0, width, height)
      let alive = 0
      for (const p of particles) {
        p.vy += 0.03
        p.vx *= 0.997
        p.x += p.vx
        p.y += p.vy
        p.rot += p.vr
        if (p.y < height + 30) alive += 1
        ctx.save()
        ctx.globalAlpha = fade
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.fillStyle = p.color
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
        } else {
          ctx.beginPath()
          ctx.arc(0, 0, p.size / 3, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
      if (elapsed < duration && alive > 0) {
        raf = requestAnimationFrame(draw)
      } else {
        ctx.clearRect(0, 0, width, height)
      }
    }
    raf = requestAnimationFrame(draw)

    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [active, duration, count, reduceMotion])

  if (!active || reduceMotion) return null
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-50" />
}
