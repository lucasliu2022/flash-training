import type { createStore } from 'jotai'
import { authAtom, syncStatusAtom } from '@/lib/atoms/auth'
import { progressAtom, srsAtom } from '@/lib/atoms/persist'
import { normalizeProgress } from '@/lib/progress'
import type { AuthUser, ProgressState, SrsMap, SyncPayload } from '@/lib/types'

export type AppStore = ReturnType<typeof createStore>

function hasMeaningfulProgress(p: ProgressState): boolean {
  return (
    p.totalAnswered > 0 ||
    Object.keys(p.levelStars).length > 0 ||
    p.streakDays > 0 ||
    p.achievements.length > 0
  )
}

/** 推送本地进度与服务端 SRS 到云端（需已登录） */
export async function pushProgress(store: AppStore): Promise<boolean> {
  if (!store.get(authAtom).user) return false
  store.set(syncStatusAtom, 'syncing')
  try {
    const res = await fetch('/api/progress', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        progress: store.get(progressAtom),
        srs: store.get(srsAtom),
      }),
    })
    if (!res.ok) throw new Error(`push failed: ${res.status}`)
    store.set(syncStatusAtom, 'synced')
    return true
  } catch {
    store.set(syncStatusAtom, 'error')
    return false
  }
}

/**
 * 登录/启动后同步：
 * 1. 读取 /api/auth/me
 * 2. 拉取云端进度，按"较新 / 较完整"合并：
 *    - 云端有数据而本地为空 → 采用云端
 *    - 双端都有数据 → updatedAt 较新者胜出
 *    - 本地有数据而云端为空 → 推送本地
 * 3. 更新 authAtom / syncStatusAtom
 */
export async function syncAfterAuth(
  store: AppStore,
  opts?: { skipPull?: boolean },
): Promise<AuthUser | null> {
  store.set(syncStatusAtom, 'syncing')
  try {
    const meRes = await fetch('/api/auth/me', { cache: 'no-store' })
    if (!meRes.ok) {
      store.set(authAtom, { user: null, ready: true })
      store.set(syncStatusAtom, 'guest')
      return null
    }
    const { user } = (await meRes.json()) as { user: AuthUser }
    store.set(authAtom, { user, ready: true })

    if (!opts?.skipPull) {
      const res = await fetch('/api/progress', { cache: 'no-store' })
      if (res.ok) {
        const payload = (await res.json()) as { data: SyncPayload | null }
        const localP = normalizeProgress(store.get(progressAtom))
        const localSrs = store.get(srsAtom)
        const server = payload.data
        const localHas = hasMeaningfulProgress(localP)
        const remoteHas = server ? hasMeaningfulProgress(normalizeProgress(server.progress)) : false

        if (server && remoteHas) {
          const remoteP = normalizeProgress(server.progress)
          const remoteSrs: SrsMap = server.srs && typeof server.srs === 'object' ? server.srs : {}
          const useRemote = !localHas || remoteP.updatedAt > localP.updatedAt
          if (useRemote) {
            store.set(progressAtom, remoteP)
            store.set(srsAtom, remoteSrs)
          } else {
            await pushProgress(store)
            return user
          }
        } else if (localHas) {
          await pushProgress(store)
          return user
        }
      }
    }

    store.set(syncStatusAtom, 'synced')
    return user
  } catch {
    store.set(authAtom, (a) => ({ ...a, ready: true }))
    store.set(syncStatusAtom, 'error')
    return null
  }
}

export async function logoutRequest(store: AppStore): Promise<void> {
  try {
    await fetch('/api/auth/logout', { method: 'POST' })
  } catch {
    // 忽略网络错误：本地仍退出登录
  }
  store.set(authAtom, (a) => ({ ...a, user: null, ready: true }))
  store.set(syncStatusAtom, 'guest')
}
