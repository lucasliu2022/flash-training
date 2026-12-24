import assert from 'node:assert/strict'
import test from 'node:test'
import { DAY_MS, dateStr, formatDuration, todayStr, weekKey, yesterdayStr } from '@/lib/date'

function localTime(y: number, m: number, d: number, h = 12): number {
  return new Date(y, m - 1, d, h, 0, 0, 0).getTime()
}

test('dateStr：本地时区 YYYY-MM-DD 补零', () => {
  assert.equal(dateStr(new Date(2026, 0, 5, 8, 30)), '2026-01-05')
  assert.equal(dateStr(new Date(2026, 11, 31, 23, 59)), '2026-12-31')
  assert.equal(dateStr(new Date(2024, 1, 29)), '2024-02-29')
  assert.equal(DAY_MS, 86_400_000)
})

test('todayStr / yesterdayStr：含跨月与跨年边界', () => {
  assert.equal(todayStr(localTime(2026, 3, 15)), '2026-03-15')
  assert.equal(yesterdayStr(localTime(2026, 3, 1)), '2026-02-28')
  assert.equal(yesterdayStr(localTime(2024, 3, 1)), '2024-02-29')
  assert.equal(yesterdayStr(localTime(2026, 1, 1)), '2025-12-31')
})

test('weekKey：ISO 8601 周编号（周一为一周开始）', () => {
  assert.equal(weekKey(localTime(2026, 1, 1)), '2026-W01') // 周四
  assert.equal(weekKey(localTime(2026, 1, 4)), '2026-W01') // 周日仍属第 1 周
  assert.equal(weekKey(localTime(2026, 1, 5)), '2026-W02') // 周一进入第 2 周
  assert.equal(weekKey(localTime(2025, 12, 29)), '2026-W01') // 周一，跨年周归下一年
  assert.equal(weekKey(localTime(2024, 12, 30)), '2025-W01')
  assert.equal(weekKey(localTime(2021, 1, 1)), '2020-W53') // 2020 年有 53 周
  assert.equal(weekKey(localTime(2026, 12, 31)), '2026-W53')
  // 同一周内任意一天结果相同
  assert.equal(weekKey(localTime(2026, 6, 8, 0)), weekKey(localTime(2026, 6, 14, 23)))
})

test('formatDuration：秒与分秒格式化', () => {
  assert.equal(formatDuration(0), '0秒')
  assert.equal(formatDuration(-500), '0秒')
  assert.equal(formatDuration(800), '1秒')
  assert.equal(formatDuration(59_000), '59秒')
  assert.equal(formatDuration(60_000), '1分00秒')
  assert.equal(formatDuration(125_000), '2分05秒')
})
