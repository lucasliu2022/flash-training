import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { normalizeProgress } from '@/lib/progress'
import { sanitizeSrs } from '@/lib/storage'
import type { AuthUser, ProgressState, SrsMap } from '@/lib/types'

/**
 * 演示用本地 JSON 文件存储（.data/db.json，已 gitignore）。
 * - 密码：scrypt(salt) 哈希，从不存明文
 * - 会话：30 天有效期的不透明随机 token（HttpOnly cookie 承载）
 * - 进度：服务端统一 normalize 后保存，时间戳由服务端写入
 */

export interface DbUser {
  id: string
  email: string
  passwordHash: string
  passwordSalt: string
  createdAt: number
  updatedAt: number
  progress: ProgressState | null
  srs: SrsMap
}

interface DbSession {
  userId: string
  expiresAt: number
}

export interface DbShape {
  users: DbUser[]
  sessions: Record<string, DbSession>
}

export interface LeaderboardUserRow {
  id: string
  email: string
  weekKey: string | null
  weekScore: number
}

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000

function dbPath(): string {
  return process.env.FT_DB_PATH || path.join(process.cwd(), '.data', 'db.json')
}

function emptyDb(): DbShape {
  return { users: [], sessions: {} }
}

async function readDbFile(): Promise<DbShape> {
  let raw: string
  try {
    raw = await fs.readFile(/* turbopackIgnore: true */ dbPath(), 'utf8')
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return emptyDb()
    throw err
  }
  const parsed = JSON.parse(raw) as Partial<DbShape> | null
  return {
    users: Array.isArray(parsed?.users) ? (parsed.users as DbUser[]) : [],
    sessions:
      parsed?.sessions && typeof parsed.sessions === 'object'
        ? (parsed.sessions as Record<string, DbSession>)
        : {},
  }
}

async function writeDbFile(db: DbShape): Promise<void> {
  const target = dbPath()
  await fs.mkdir(path.dirname(target), { recursive: true })
  const tmp = `${target}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), 'utf8')
  await fs.rename(tmp, target)
}

/** 进程内串行化读-改-写，避免同一进程内的并发请求互相覆盖 */
let lockChain: Promise<void> = Promise.resolve()

export async function mutateDb<T>(mutator: (db: DbShape) => T | Promise<T>): Promise<T> {
  const previous = lockChain
  let release!: () => void
  lockChain = new Promise<void>((resolve) => {
    release = resolve
  })
  await previous
  try {
    const db = await readDbFile()
    const result = await mutator(db)
    await writeDbFile(db)
    return result
  } finally {
    release()
  }
}

export async function readDb(): Promise<DbShape> {
  return readDbFile()
}

/* ---------- 密码与用户 ---------- */

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex')
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  try {
    const actual = crypto.scryptSync(password, salt, 64)
    const expected = Buffer.from(expectedHex, 'hex')
    if (actual.length !== expected.length) return false
    return crypto.timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

function publicUser(user: DbUser): AuthUser {
  return { id: user.id, email: user.email }
}

function createSession(db: DbShape, userId: string, now: number): string {
  for (const [token, session] of Object.entries(db.sessions)) {
    if (session.expiresAt <= now) delete db.sessions[token]
  }
  const token = crypto.randomBytes(32).toString('hex')
  db.sessions[token] = { userId, expiresAt: now + SESSION_TTL_MS }
  return token
}

export type AuthSuccess = { ok: true; user: AuthUser; token: string }

export async function registerUser(
  email: string,
  password: string,
): Promise<AuthSuccess | { ok: false; error: 'exists' }> {
  return mutateDb((db) => {
    if (db.users.some((u) => u.email === email)) {
      return { ok: false as const, error: 'exists' as const }
    }
    const salt = crypto.randomBytes(16).toString('hex')
    const now = Date.now()
    const user: DbUser = {
      id: crypto.randomUUID(),
      email,
      passwordSalt: salt,
      passwordHash: hashPassword(password, salt),
      createdAt: now,
      updatedAt: now,
      progress: null,
      srs: {},
    }
    db.users.push(user)
    const token = createSession(db, user.id, now)
    return { ok: true as const, user: publicUser(user), token }
  })
}

export async function loginUser(
  email: string,
  password: string,
): Promise<AuthSuccess | { ok: false }> {
  return mutateDb((db) => {
    const user = db.users.find((u) => u.email === email)
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      return { ok: false as const }
    }
    const token = createSession(db, user.id, Date.now())
    return { ok: true as const, user: publicUser(user), token }
  })
}

export async function getUserByToken(token: string | null): Promise<AuthUser | null> {
  if (!token) return null
  const db = await readDbFile()
  const session = db.sessions[token]
  if (!session || session.expiresAt <= Date.now()) return null
  const user = db.users.find((u) => u.id === session.userId)
  return user ? publicUser(user) : null
}

export async function destroySession(token: string | null): Promise<void> {
  if (!token) return
  await mutateDb((db) => {
    delete db.sessions[token]
  })
}

/* ---------- 进度同步 ---------- */

export interface UserSyncRecord {
  progress: ProgressState
  srs: SrsMap
  updatedAt: number
}

export async function getUserSync(userId: string): Promise<UserSyncRecord | null> {
  const db = await readDbFile()
  const user = db.users.find((u) => u.id === userId)
  if (!user || !user.progress) return null
  return {
    progress: user.progress,
    srs: sanitizeSrs(user.srs),
    updatedAt: user.updatedAt,
  }
}

export async function saveUserSync(
  userId: string,
  progress: Partial<ProgressState>,
  srs: unknown,
): Promise<number | null> {
  return mutateDb((db) => {
    const user = db.users.find((u) => u.id === userId)
    if (!user) return null
    const now = Date.now()
    const normalized = normalizeProgress(progress, now)
    normalized.updatedAt = now
    user.progress = normalized
    user.srs = sanitizeSrs(srs)
    user.updatedAt = now
    return now
  })
}

/* ---------- 排行榜数据 ---------- */

export async function listLeaderboardUsers(): Promise<LeaderboardUserRow[]> {
  const db = await readDbFile()
  return db.users.map((u) => ({
    id: u.id,
    email: u.email,
    weekKey: u.progress?.weekKey ?? null,
    weekScore: u.progress?.weekScore ?? 0,
  }))
}
