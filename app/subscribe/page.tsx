'use client'

import { useAtomValue, useStore } from 'jotai'
import {
  ArrowLeft,
  BookOpen,
  Check,
  Crown,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { Confetti } from '@/components/motion/Confetti'
import { Button } from '@/components/ui/Button'
import { LinkButton } from '@/components/ui/LinkButton'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { hydratedAtom, progressAtom } from '@/lib/atoms/persist'

type PlanId = 'monthly' | 'yearly'

const PLANS: { id: PlanId; name: string; price: string; unit: string; note: string; badge?: string }[] = [
  {
    id: 'monthly',
    name: '月付',
    price: '¥18',
    unit: '/ 月',
    note: '灵活按月，随时可停',
  },
  {
    id: 'yearly',
    name: '年付',
    price: '¥128',
    unit: '/ 年',
    note: '折合 ¥10.7 / 月 · 省 40%',
    badge: '推荐',
  },
]

const BENEFITS = [
  { icon: BookOpen, text: '解锁「出行旅行」主题 45 词：机场、酒店、问路、观光' },
  { icon: Trophy, text: '解锁「职场办公」主题 45 词：会议、邮件、面试、谈判' },
  { icon: Zap, text: '极速挑战无限次（免费用户每日 3 次）' },
  { icon: Sparkles, text: '全部难度关卡：入门 / 进阶 / 高阶，按顺序解锁' },
]

export default function SubscribePage() {
  const hydrated = useAtomValue(hydratedAtom)
  const progress = useAtomValue(progressAtom)
  const store = useStore()

  const [plan, setPlan] = useState<PlanId>('yearly')
  const [justActivated, setJustActivated] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)

  if (!hydrated) return <LoadingScreen label="加载订阅信息…" />

  const activate = () => {
    store.set(progressAtom, (prev) => ({ ...prev, pro: true, updatedAt: Date.now() }))
    setJustActivated(true)
    setConfirmCancel(false)
  }

  const cancel = () => {
    store.set(progressAtom, (prev) => ({ ...prev, pro: false, updatedAt: Date.now() }))
    setJustActivated(false)
    setConfirmCancel(false)
  }

  if (progress.pro) {
    return (
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[520px] flex-col px-5 py-5">
        <Confetti active={justActivated} duration={2400} />
        <header className="flex items-center justify-between">
          <Link
            href="/"
            aria-label="返回首页"
            className="flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <ArrowLeft size={20} aria-hidden />
          </Link>
          <span className="text-sm font-semibold text-muted">闪现单词 Pro</span>
          <span className="h-11 w-11" aria-hidden />
        </header>

        <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
          <span className="flex h-24 w-24 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
            <Crown size={46} className="fill-white/25" aria-hidden />
          </span>
          <span className="mt-5 rounded-full bg-warning/20 px-3 py-1 text-xs font-bold text-warning">
            Pro 已开通
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
            {justActivated ? '欢迎加入 Pro 🎉' : '全部内容已解锁'}
          </h1>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
            {justActivated
              ? '体验开通成功！两大 Pro 主题与无限极速挑战已立即生效。'
              : '两大 Pro 主题、全部难度关卡与无限次极速挑战均已解锁。'}
          </p>

          <ul className="mt-6 w-full rounded-lg border border-warning/30 bg-warning/5 p-4 text-left">
            {BENEFITS.map((benefit) => {
              const Icon = benefit.icon
              return (
                <li key={benefit.text} className="flex items-start gap-2.5 py-1.5 text-sm">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success text-white">
                    <Check size={11} aria-hidden />
                  </span>
                  <span>{benefit.text}</span>
                </li>
              )
            })}
          </ul>

          <div className="mt-6 flex w-full flex-col gap-3">
            <LinkButton href="/" size="lg" className="w-full">
              <Zap size={18} aria-hidden />
              开始闯关
            </LinkButton>
            <LinkButton href="/profile" variant="secondary" size="lg" className="w-full">
              返回我的
            </LinkButton>
          </div>

          <div className="mt-8 w-full rounded-lg border border-border bg-surface-2/50 p-4 text-left">
            <p className="text-xs font-semibold">演示订阅管理</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              这是本地模拟的订阅状态，不会产生真实扣费。取消后 Pro 主题将重新锁定，极速挑战恢复每日 3 次限制，学习进度会保留。
            </p>
            {!confirmCancel ? (
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 text-error"
                onClick={() => setConfirmCancel(true)}
              >
                取消 Pro（演示）
              </Button>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <Button variant="danger" size="sm" onClick={cancel}>
                  确认取消
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setConfirmCancel(false)}>
                  保留 Pro
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[520px] flex-col px-5 py-5">
      <header className="flex items-center justify-between">
        <Link
          href="/"
          aria-label="返回首页"
          className="flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <span className="text-sm font-semibold text-muted">闪现单词 Pro</span>
        <span className="h-11 w-11" aria-hidden />
      </header>

      <div className="flex flex-1 flex-col py-6">
        <div className="text-center">
          <span className="inline-flex h-20 w-20 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
            <Crown size={38} className="fill-white/25" aria-hidden />
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight">解锁全部词库</h1>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted">
            180 个高频实用词、无限次极速挑战，以及后续新增主题。
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="选择订阅方案">
          {PLANS.map((item) => {
            const selected = plan === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setPlan(item.id)}
                className={`relative flex min-h-[112px] flex-col items-start rounded-xl border-2 p-4 text-left transition-colors ${
                  selected
                    ? 'border-primary-500 bg-primary-500/10'
                    : 'border-border bg-surface hover:bg-surface-2'
                }`}
              >
                {item.badge && (
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-primary-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
                <span className="text-sm font-bold">{item.name}</span>
                <span className="mt-1.5 flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold tabular-nums">{item.price}</span>
                  <span className="text-xs font-medium text-muted">{item.unit}</span>
                </span>
                <span className="mt-1.5 text-[11px] leading-snug text-muted">{item.note}</span>
                {selected && (
                  <span className="absolute bottom-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary-500 text-white">
                    <Check size={12} aria-hidden />
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <ul className="mt-5 w-full rounded-xl border border-border bg-surface p-4 shadow-sm">
          {BENEFITS.map((benefit) => {
            const Icon = benefit.icon
            return (
              <li key={benefit.text} className="flex items-start gap-3 py-2">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-500/10 text-primary-600 dark:text-primary-400">
                  <Icon size={15} aria-hidden />
                </span>
                <span className="text-sm leading-relaxed">{benefit.text}</span>
              </li>
            )
          })}
        </ul>

        <div className="mt-6 flex flex-col gap-3">
          <Button size="lg" className="w-full" onClick={activate}>
            <Crown size={18} aria-hidden />
            体验开通 Pro（演示）
          </Button>
          <p className="flex items-start justify-center gap-1.5 text-center text-[11px] leading-relaxed text-muted">
            <ShieldCheck size={13} className="mt-0.5 shrink-0" aria-hidden />
            演示环境：不会产生真实扣费，点击立即生效并保存在本地进度，可随时取消。
          </p>
        </div>
      </div>
    </div>
  )
}
