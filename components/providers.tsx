'use client'

import { createStore, Provider, useStore } from 'jotai'
import { useEffect, useState, type ReactNode } from 'react'
import { authAtom } from '@/lib/atoms/auth'
import {
  hydratedAtom,
  progressAtom,
  settingsAtom,
  srsAtom,
  STORAGE_KEYS,
} from '@/lib/atoms/persist'
import { normalizeProgress, normalizeSettings } from '@/lib/progress'
import { safeGetItem, safeParseJson, safeSetItem, sanitizeSrs } from '@/lib/storage'
import { pushProgress, syncAfterAuth } from '@/lib/sync'
import type { ProgressState, SettingsState } from '@/lib/types'

function applyTheme(dark: boolean): void {
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
}

/**
 * 客户端启动桥：
 * 1. 从 localStorage 水合 progress / srs / settings（避免 SSR 与客户端存储不一致）
 * 2. 订阅变化写回 localStorage
 * 3. 探测登录态并按"较新/较完整"合并云端进度
 * 4. 登录后进度变化防抖 1.5s 自动推送云端
 */
function Bootstrap() {
  const store = useStore()

  useEffect(() => {
    let stopped = false
    let cleanupAutoPush: (() => void) | null = null

    // 1) 水合本地数据
    const savedProgress = safeParseJson<Partial<ProgressState>>(safeGetItem(STORAGE_KEYS.progress))
    const savedSettings = safeParseJson<Partial<SettingsState>>(safeGetItem(STORAGE_KEYS.settings))
    const savedSrs = safeParseJson<unknown>(safeGetItem(STORAGE_KEYS.srs))

    const progress = normalizeProgress(savedProgress)
    const settings = normalizeSettings(savedSettings)
    store.set(progressAtom, progress)
    store.set(settingsAtom, settings)
    store.set(srsAtom, sanitizeSrs(savedSrs))
    applyTheme(settings.darkMode)
    store.set(hydratedAtom, true)

    // 2) 持久化订阅
    const unsubProgress = store.sub(progressAtom, () => {
      safeSetItem(STORAGE_KEYS.progress, JSON.stringify(store.get(progressAtom)))
    })
    const unsubSrs = store.sub(srsAtom, () => {
      safeSetItem(STORAGE_KEYS.srs, JSON.stringify(store.get(srsAtom)))
    })
    const unsubSettings = store.sub(settingsAtom, () => {
      const next = store.get(settingsAtom)
      safeSetItem(STORAGE_KEYS.settings, JSON.stringify(next))
      applyTheme(next.darkMode)
    })

    // 3) 登录态探测 + 云同步
    void (async () => {
      await syncAfterAuth(store)
      if (stopped) return

      // 4) 登录后自动推送（防抖）
      let timer: ReturnType<typeof setTimeout> | null = null
      const schedulePush = () => {
        if (!store.get(authAtom).user) return
        if (timer) clearTimeout(timer)
        timer = setTimeout(() => {
          timer = null
          void pushProgress(store)
        }, 1500)
      }
      const unsubAutoProgress = store.sub(progressAtom, schedulePush)
      const unsubAutoSrs = store.sub(srsAtom, schedulePush)
      cleanupAutoPush = () => {
        unsubAutoProgress()
        unsubAutoSrs()
        if (timer) clearTimeout(timer)
      }

      // 若本次水合时尚未登录（syncAfterAuth 在挂载时进行），订阅已覆盖之后所有变化
    })()

    return () => {
      stopped = true
      unsubProgress()
      unsubSrs()
      unsubSettings()
      cleanupAutoPush?.()
    }
  }, [store])

  return null
}

export function Providers({ children }: { children: ReactNode }) {
  const [store] = useState(() => createStore())

  return (
    <Provider store={store}>
      <Bootstrap />
      {children}
    </Provider>
  )
}
