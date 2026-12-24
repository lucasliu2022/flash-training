'use client'

import { useAtomValue, useStore } from 'jotai'
import {
  Cloud,
  CloudOff,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  UserPlus,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { authAtom, syncStatusAtom } from '@/lib/atoms/auth'
import { logoutRequest, pushProgress, syncAfterAuth } from '@/lib/sync'
import type { AuthUser, SyncStatus } from '@/lib/types'

const SYNC_LABEL: Record<SyncStatus, string> = {
  guest: '未登录',
  idle: '已登录',
  syncing: '同步中…',
  synced: '已同步',
  error: '同步失败',
}

const SYNC_TONE: Record<SyncStatus, string> = {
  guest: 'text-muted',
  idle: 'text-muted',
  syncing: 'text-primary-600 dark:text-primary-400',
  synced: 'text-success',
  error: 'text-error',
}

function SyncIcon({ status }: { status: SyncStatus }) {
  if (status === 'syncing') return <Loader2 size={13} className="animate-spin" aria-hidden />
  if (status === 'synced' || status === 'idle') return <Cloud size={13} aria-hidden />
  if (status === 'error') return <CloudOff size={13} aria-hidden />
  return <CloudOff size={13} aria-hidden />
}

/** 账户卡片：登录/注册表单（访客）或账户信息 + 手动同步 + 退出（已登录） */
export function AccountCard() {
  const store = useStore()
  const auth = useAtomValue(authAtom)
  const syncStatus = useAtomValue(syncStatusAtom)

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        error?: string
        user?: AuthUser
      }
      if (!res.ok || !data.user) {
        setError(data.error ?? '操作失败，请稍后重试')
        return
      }
      const user = await syncAfterAuth(store)
      setPassword('')
      if (user) {
        setNotice(mode === 'register' ? '注册成功，已登录并开始同步' : '登录成功，进度已同步')
      } else {
        setNotice('已登录，但云端同步暂时失败，稍后可手动同步')
      }
    } catch {
      setError('网络异常，请稍后重试')
    } finally {
      setBusy(false)
    }
  }

  const handleSync = async () => {
    if (busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    const ok = await pushProgress(store)
    setBusy(false)
    if (ok) setNotice('已同步到云端')
    else setError('同步失败，请稍后重试')
  }

  const handleLogout = async () => {
    if (busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    await logoutRequest(store)
    setBusy(false)
    setNotice('已退出登录，本机进度仍然保留')
  }

  if (auth.user) {
    const initial = auth.user.email.charAt(0).toUpperCase()
    return (
      <div>
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-500/15 text-lg font-bold text-primary-600 dark:text-primary-400"
            aria-hidden
          >
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{auth.user.email}</p>
            <p className={`mt-0.5 inline-flex items-center gap-1 text-xs font-medium ${SYNC_TONE[syncStatus]}`}>
              <SyncIcon status={syncStatus} />
              {SYNC_LABEL[syncStatus]}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={handleSync}
            disabled={busy || syncStatus === 'syncing'}
          >
            {busy ? (
              <Loader2 size={15} className="animate-spin" aria-hidden />
            ) : (
              <RefreshCw size={15} aria-hidden />
            )}
            立即同步
          </Button>
          <Button variant="ghost" size="sm" className="w-full" onClick={handleLogout} disabled={busy}>
            <LogOut size={15} aria-hidden />
            退出登录
          </Button>
        </div>

        {notice && (
          <p className="mt-2.5 text-xs font-medium text-success" role="status">
            {notice}
          </p>
        )}
        {error && (
          <p className="mt-2.5 text-xs font-medium text-error" role="alert">
            {error}
          </p>
        )}
        <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
          登录后进度变化会自动推送到云端（防抖 1.5 秒），也可随时手动同步。
        </p>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1" role="tablist" aria-label="登录或注册">
        {(['login', 'register'] as const).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={mode === item}
            onClick={() => {
              setMode(item)
              setError(null)
              setNotice(null)
            }}
            className={`min-h-[40px] rounded-md px-3 text-sm font-semibold transition-colors ${
              mode === item ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            {item === 'login' ? '登录' : '注册'}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex flex-col gap-3">
        <div>
          <label htmlFor="account-email" className="mb-1 block text-xs font-medium text-muted">
            邮箱
          </label>
          <input
            id="account-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-md border-2 border-border bg-surface px-3.5 py-2.5 text-base outline-none transition-colors placeholder:text-muted/50 focus:border-primary-500"
          />
        </div>
        <div>
          <label htmlFor="account-password" className="mb-1 block text-xs font-medium text-muted">
            密码（至少 6 位）
          </label>
          <input
            id="account-password"
            type="password"
            required
            minLength={6}
            maxLength={128}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••"
            className="w-full rounded-md border-2 border-border bg-surface px-3.5 py-2.5 text-base outline-none transition-colors placeholder:text-muted/50 focus:border-primary-500"
          />
        </div>

        {error && (
          <p className="rounded-md bg-error/10 px-3 py-2 text-xs font-medium text-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="rounded-md bg-success/10 px-3 py-2 text-xs font-medium text-success" role="status">
            {notice}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? (
            <Loader2 size={17} className="animate-spin" aria-hidden />
          ) : mode === 'login' ? (
            <LogIn size={17} aria-hidden />
          ) : (
            <UserPlus size={17} aria-hidden />
          )}
          {busy ? '请稍候…' : mode === 'login' ? '登录并同步' : '注册并同步'}
        </Button>
      </form>

      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        登录后自动合并本机与云端进度（以更新时间较新的为准），并在多设备间同步；同时参与本周排行榜。
      </p>
    </div>
  )
}
