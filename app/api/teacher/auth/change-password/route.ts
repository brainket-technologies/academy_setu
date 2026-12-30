import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function resolveTeacherId(req: NextRequest, bodyTeacherId?: string): Promise<string> {
  if (bodyTeacherId) return bodyTeacherId
  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) return payload.userId
  }
  return ''
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const teacherId = await resolveTeacherId(req, body.teacherId)
    const newPassword = String(body.newPassword || '')
    const confirmPassword = String(body.confirmPassword || '')

    if (!teacherId) {
      return NextResponse.json(
        { success: false, error: 'Teacher Bearer token (or teacherId) is required' },
        { status: 401 }
      )
    }

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: 'New password must be at least 6 characters' },
        { status: 400 }
      )
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: 'New password and confirm password do not match' },
        { status: 400 }
      )
    }

    await pool.query(`
      ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS password_hash TEXT;
      ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
    `)

    const hashed = await bcrypt.hash(newPassword, 10)
    const res = await pool.query(
      `UPDATE institute_teachers
       SET password_hash = $1, updated_at = NOW()
       WHERE id::text = $2
       RETURNING id, name`,
      [hashed, teacherId]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Teacher not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Password updated successfully',
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
