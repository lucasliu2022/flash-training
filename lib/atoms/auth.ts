import { atom } from 'jotai'
import type { AuthState, SyncStatus } from '@/lib/types'

export const authAtom = atom<AuthState>({ user: null, ready: false })

export const syncStatusAtom = atom<SyncStatus>('guest')
