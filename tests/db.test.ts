import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test, { after, before } from 'node:test'

let tmpDir = ''
let originalDbPath: string | undefined

before(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'flash-training-db-'))
  originalDbPath = process.env.FT_DB_PATH
  process.env.FT_DB_PATH = path.join(tmpDir, 'db.json')
})

after(async () => {
  if (originalDbPath === undefined) delete process.env.FT_DB_PATH
  else process.env.FT_DB_PATH = originalDbPath
  await fs.rm(tmpDir, { recursive: true, force: true })
})

// 延迟导入，确保 FT_DB_PATH 在模块使用前已设置（db 在调用时读取环境变量）
async function db() {
  return import('@/lib/server/db')
}

test('注册、重复注册、登录校验与会话生命周期', async () => {
  const {
    registerUser,
    loginUser,
    getUserByToken,
    destroySession,
    readDb,
  } = await db()

  const reg = await registerUser('alice@example.com', 'secret123')
  assert.equal(reg.ok, true)
  if (!reg.ok) return
  assert.equal(reg.user.email, 'alice@example.com')
  assert.ok(reg.user.id.length > 0)
  assert.ok(reg.token.length > 0)

  // 数据库中不保存明文密码
  const raw = await readDb()
  const stored = raw.users.find((u) => u.email === 'alice@example.com')!
  assert.ok(stored)
  assert.notEqual(stored.passwordHash, 'secret123')
  assert.ok(!JSON.stringify(raw).includes('secret123'))
  assert.ok(stored.passwordSalt.length > 0)

  // 重复注册
  const dup = await registerUser('alice@example.com', 'another123')
  assert.deepEqual(dup, { ok: false, error: 'exists' })

  // 错误密码 / 不存在用户
  assert.deepEqual(await loginUser('alice@example.com', 'wrong-pass'), { ok: false })
  assert.deepEqual(await loginUser('nobody@example.com', 'secret123'), { ok: false })

  // 正确密码登录 → 新 token，旧会话仍有效
  const login = await loginUser('alice@example.com', 'secret123')
  assert.equal(login.ok, true)
  if (!login.ok) return
  assert.notEqual(login.token, reg.token)
  assert.deepEqual(login.user, reg.user)

  assert.deepEqual(await getUserByToken(reg.token), reg.user)
  assert.deepEqual(await getUserByToken(login.token), reg.user)
  assert.equal(await getUserByToken(null), null)
  assert.equal(await getUserByToken('not-a-real-token'), null)

  // 销毁会话后 token 失效
  await destroySession(login.token)
  assert.equal(await getUserByToken(login.token), null)
  assert.deepEqual(await getUserByToken(reg.token), reg.user)
  // 销毁空 token 安全
  await destroySession(null)
  await destroySession('unknown')
})

test('进度同步：保存时归一化 progress 与清理 srs，读取返回持久化结果', async () => {
  const { registerUser, saveUserSync, getUserSync, listLeaderboardUsers } = await db()
  const reg = await registerUser('bob@example.com', 'password66')
  assert.equal(reg.ok, true)
  if (!reg.ok) return

  // 未同步时无数据
  assert.equal(await getUserSync(reg.user.id), null)
  assert.equal(await saveUserSync('missing-user', {}, {}), null)

  const before = Date.now()
  const updatedAt = await saveUserSync(
    reg.user.id,
    {
      levelStars: { 'daily-beginner': 3 },
      totalAnswered: 20,
      totalCorrect: 17,
      todayCorrect: 12,
      dailyGoal: 20,
      weekScore: 420,
      streakDays: 4,
      pro: true,
      achievements: ['first_clear', 'three_stars'],
      bestSpeedScore: 310,
      // 非法/缺失字段应被归一化
      dailyGoal2: 999,
    } as never,
    {
      apple: {
        repetition: 2,
        interval: 6,
        easeFactor: 2.5,
        dueAt: before + 1000,
        lapses: 0,
        reps: 2,
        lastReviewedAt: before,
        correctStreak: 2,
        learned: true,
        mastered: true,
        extra: 'dropped',
      },
      broken: 'not-an-object',
      negative: { repetition: -5, easeFactor: 0.2, interval: -3, learned: 1, mastered: 0 },
    },
  )

  assert.notEqual(updatedAt, null)
  assert.ok(typeof updatedAt === 'number' && updatedAt >= before)

  const sync = await getUserSync(reg.user.id)
  assert.ok(sync)
  assert.equal(sync.updatedAt, updatedAt)
  assert.equal(sync.progress.totalAnswered, 20)
  assert.equal(sync.progress.totalCorrect, 17)
  assert.equal(sync.progress.todayCorrect, 12)
  assert.equal(sync.progress.weekScore, 420)
  assert.equal(sync.progress.streakDays, 4)
  assert.equal(sync.progress.pro, true)
  assert.deepEqual(sync.progress.achievements, ['first_clear', 'three_stars'])
  assert.equal(sync.progress.levelStars['daily-beginner'], 3)
  assert.equal(sync.progress.bestSpeedScore, 310)
  // normalizeProgress 补齐默认字段并写入服务端 updatedAt
  assert.equal(sync.progress.version, 1)
  assert.equal(sync.progress.updatedAt, updatedAt)
  assert.equal(sync.progress.bestSpellScore, 0)
  assert.equal(sync.progress.speedRunsToday, 0)

  // SRS 清洗：合法字段保留，非法条目被丢弃/纠正
  assert.equal(sync.srs.apple?.learned, true)
  assert.equal(sync.srs.apple?.mastered, true)
  assert.equal(sync.srs.apple?.correctStreak, 2)
  assert.equal((sync.srs.apple as unknown as { extra?: string }).extra, undefined)
  assert.equal(sync.srs.broken, undefined)
  assert.ok(sync.srs.negative)
  assert.equal(sync.srs.negative?.repetition, 0)
  assert.equal(sync.srs.negative?.interval, 0)
  assert.equal(sync.srs.negative?.easeFactor, 1.3)
  assert.equal(sync.srs.negative?.learned, true)
  assert.equal(sync.srs.negative?.mastered, false)

  // 非对象 srs 被清洗为空对象
  await saveUserSync(reg.user.id, { totalAnswered: 5 }, 'garbage')
  const sync2 = await getUserSync(reg.user.id)
  assert.ok(sync2)
  assert.deepEqual(sync2.srs, {})
  assert.equal(sync2.progress.totalAnswered, 5)

  // 排行榜原始行：返回周键与周分
  const rows = await listLeaderboardUsers()
  const bobRow = rows.find((r) => r.id === reg.user.id)
  assert.ok(bobRow)
  assert.equal(bobRow?.email, 'bob@example.com')
  assert.equal(typeof bobRow?.weekScore, 'number')
  assert.equal(typeof bobRow?.weekKey, 'string')
})

test('落盘文件为合法 JSON（原子写）', async () => {
  const file = process.env.FT_DB_PATH!
  const raw = await fs.readFile(file, 'utf8')
  const parsed = JSON.parse(raw) as { users: unknown[]; sessions: Record<string, unknown> }
  assert.ok(Array.isArray(parsed.users))
  assert.ok(parsed.users.length >= 2)
  assert.ok(parsed.sessions && typeof parsed.sessions === 'object')
})
