'use client'

import { useAtomValue, useStore } from 'jotai'
import {
  Check,
  Crown,
  Delete,
  Info,
  Settings,
  Sparkles,
  Target,
  User,
  Volume2,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { AccountCard } from '@/components/profile/AccountCard'
import { Button } from '@/components/ui/Button'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { hydratedAtom, progressAtom, settingsAtom, srsAtom, STORAGE_KEYS } from '@/lib/atoms/persist'
import { createDefaultProgress, createDefaultSettings } from '@/lib/progress'
import { FLASH_SPEED_LABEL, FLASH_SPEED_MULTIPLIER } from '@/lib/srs/rhythm'
import { clearLocalStorageKeys } from '@/lib/storage'
import type { FlashSpeed } from '@/lib/types'

const SPEED_OPTIONS: { value: FlashSpeed; desc: string }[] = [
  { value: 'slow', desc: '更久，适合新词' },
  { value: 'normal', desc: '推荐默认节奏' },
  { value: 'fast', desc: '给熟词加压缩' },
  { value: 'turbo', desc: '极限闪现，只留残影' },
]

const GOAL_OPTIONS = [10, 20, 30, 50]

function SectionCard({
  icon,
  title,
  desc,
  children,
}: {
  icon: React.ReactNode
  title: string
  desc?: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border border-border bg-surface p-4 shadow-sm">
      <div className="mb-3 flex items-start gap-2.5">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-500/10 text-primary-600 dark:text-primary-400">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-bold leading-tight">{title}</h2>
          {desc && <p className="mt-0.5 text-xs leading-snug text-muted">{desc}</p>}
        </div>
      </div>
      {children}
    </section>
  )
}

function ToggleRow({
  title,
  desc,
  checked,
  onChange,
}: {
  title: string
  desc: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="flex min-h-[56px] items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold leading-tight">{title}</p>
        <p className="mt-0.5 text-xs text-muted">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-150 ${
          checked ? 'bg-primary-500' : 'bg-border'
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
          aria-hidden
        />
      </button>
    </div>
  )
}

export default function SettingsPage() {
  const hydrated = useAtomValue(hydratedAtom)
  const settings = useAtomValue(settingsAtom)
  const progress = useAtomValue(progressAtom)
  const store = useStore()

  const [confirmReset, setConfirmReset] = useState(false)
  const [resetNotice, setResetNotice] = useState<string | null>(null)

  if (!hydrated) return <LoadingScreen label="加载设置…" />

  const updateSettings = (patch: Partial<typeof settings>) => {
    store.set(settingsAtom, { ...store.get(settingsAtom), ...patch, updatedAt: Date.now() })
  }

  const handleReset = () => {
    clearLocalStorageKeys(Object.values(STORAGE_KEYS))
    store.set(progressAtom, createDefaultProgress())
    store.set(srsAtom, {})
    store.set(settingsAtom, createDefaultSettings())
    setConfirmReset(false)
    setResetNotice('本地进度与设置已重置')
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Settings size={20} className="text-muted" aria-hidden />
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">设置</h1>
          <p className="text-xs text-muted">调整闪现节奏、音效、目标与账户</p>
        </div>
      </div>

      {/* ---------- 闪现速度 ---------- */}
      <SectionCard
        icon={<Zap size={16} aria-hidden />}
        title="闪现速度"
        desc="单词闪现停留的时长倍率；每个词还会根据熟练度自适应缩短。"
      >
        <div className="grid grid-cols-2 gap-2.5">
          {SPEED_OPTIONS.map((option) => {
            const selected = settings.flashSpeed === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => updateSettings({ flashSpeed: option.value })}
                className={`relative flex min-h-[68px] flex-col items-start rounded-lg border-2 px-3 py-2.5 text-left transition-colors ${
                  selected
                    ? 'border-primary-500 bg-primary-500/10'
                    : 'border-border bg-surface hover:bg-surface-2'
                }`}
              >
                <span className="flex w-full items-center justify-between">
                  <span className="text-sm font-bold">{FLASH_SPEED_LABEL[option.value]}</span>
                  <span className="text-[11px] font-semibold tabular-nums text-muted">
                    时长 ×{FLASH_SPEED_MULTIPLIER[option.value]}
                  </span>
                </span>
                <span className="mt-1 text-xs text-muted">{option.desc}</span>
                {selected && (
                  <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary-500 text-white">
                    <Check size={11} aria-hidden />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </SectionCard>

      {/* ---------- 音效与外观 ---------- */}
      <SectionCard icon={<Volume2 size={16} aria-hidden />} title="音效与外观">
        <div className="divide-y divide-border">
          <ToggleRow
            title="音效"
            desc="答对、答错与通关的合成提示音"
            checked={settings.soundEnabled}
            onChange={(next) => updateSettings({ soundEnabled: next })}
          />
          <ToggleRow
            title="深色模式"
            desc="夜间护眼，跟随手动切换"
            checked={settings.darkMode}
            onChange={(next) => updateSettings({ darkMode: next })}
          />
          <div className="flex min-h-[56px] items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-muted" aria-hidden />
              <div>
                <p className="text-sm font-semibold leading-tight">减少动效</p>
                <p className="mt-0.5 text-xs text-muted">跟随系统「减弱动态效果」设置自动生效</p>
              </div>
            </div>
            <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">
              自动
            </span>
          </div>
        </div>
      </SectionCard>

      {/* ---------- 每日目标 ---------- */}
      <SectionCard
        icon={<Target size={16} aria-hidden />}
        title="每日目标"
        desc="每天答对多少题算完成打卡，影响首页进度环。"
      >
        <div className="grid grid-cols-4 gap-2">
          {GOAL_OPTIONS.map((goal) => {
            const selected = progress.dailyGoal === goal
            return (
              <button
                key={goal}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  store.set(progressAtom, (prev) => ({
                    ...prev,
                    dailyGoal: goal,
                    updatedAt: Date.now(),
                  }))
                }}
                className={`min-h-[48px] rounded-lg border-2 text-sm font-bold tabular-nums transition-colors ${
                  selected
                    ? 'border-primary-500 bg-primary-500/10 text-primary-600 dark:text-primary-400'
                    : 'border-border bg-surface text-muted hover:bg-surface-2 hover:text-ink'
                }`}
              >
                {goal} 题
              </button>
            )
          })}
        </div>
      </SectionCard>

      {/* ---------- 账户与同步 ---------- */}
      <SectionCard
        icon={<User size={16} aria-hidden />}
        title="账户与同步"
        desc="登录后可跨设备同步进度与单词记忆状态"
      >
        <AccountCard />
      </SectionCard>

      {/* ---------- 订阅 ---------- */}
      <Link
        href="/subscribe"
        className="flex items-center gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 transition-colors hover:bg-warning/15"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-warning/20 text-warning">
          <Crown size={18} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">闪现单词 Pro</p>
          <p className="text-xs text-muted">
            {progress.pro ? '已开通 · 查看或管理订阅' : '解锁全部主题与无限极速挑战'}
          </p>
        </div>
        <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">查看 →</span>
      </Link>

      {/* ---------- 本地数据 ---------- */}
      <SectionCard
        icon={<Delete size={16} aria-hidden />}
        title="本地数据"
        desc="重置会清空本机的学习进度、SRS 记忆状态与设置（账户不会退出）。"
      >
        {resetNotice && (
          <p className="mb-3 rounded-md bg-success/10 px-3 py-2 text-xs font-medium text-success" role="status">
            {resetNotice}
          </p>
        )}
        {!confirmReset ? (
          <Button
            variant="secondary"
            className="w-full text-error"
            onClick={() => {
              setResetNotice(null)
              setConfirmReset(true)
            }}
          >
            <Delete size={15} aria-hidden />
            重置本地进度与设置
          </Button>
        ) : (
          <div className="flex flex-col gap-2.5">
            <p className="rounded-md bg-error/10 px-3 py-2 text-xs font-medium text-error" role="alert">
              确定要清空本机的学习进度、单词记忆状态和设置吗？此操作不可撤销。
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="danger" onClick={handleReset}>
                确认重置
              </Button>
              <Button variant="secondary" onClick={() => setConfirmReset(false)}>
                取消
              </Button>
            </div>
          </div>
        )}
      </SectionCard>

      {/* ---------- 关于 ---------- */}
      <SectionCard icon={<Info size={16} aria-hidden />} title="关于闪现单词">
        <ul className="flex flex-col gap-1.5 text-xs leading-relaxed text-muted">
          <li>版本 1.0.0 · 单词界的音游</li>
          <li>4 大主题 × 3 难度 × 15 词 = 180 个高频实用词</li>
          <li>SRS（SM-2）间隔重复 + 自适应闪现节奏，帮你真正记住</li>
          <li>本地优先：未登录时数据仅保存在此浏览器；登录后可云同步并参与周榜</li>
          <li>技术栈：Next.js · Tailwind CSS · Jotai · Framer Motion</li>
        </ul>
      </SectionCard>
    </div>
  )
}
