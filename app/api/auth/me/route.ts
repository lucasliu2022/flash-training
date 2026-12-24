import { NextResponse } from 'next/server'
import { getUserByToken } from '@/lib/server/db'
import { readSessionToken } from '@/lib/server/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const token = await readSessionToken()
  const user = await getUserByToken(token)
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 })
  }
  return NextResponse.json({ user })
}
