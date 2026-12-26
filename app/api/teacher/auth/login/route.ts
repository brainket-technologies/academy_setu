import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import pool from '@/lib/db'
import { createSession, encrypt } from '@/lib/session'

async function ensureTeacherAuthColumns() {
  await pool.query(`
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS password_hash TEXT;
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS username VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS email VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS contact VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS avatar TEXT;
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS details JSONB DEFAULT '{}'::jsonb;
  `)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const identifier = String(body.email || body.username || '').trim()
    const password = String(body.password || '')

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, error: 'Email/username and password are required' },
        { status: 400 }
      )
    }

    await ensureTeacherAuthColumns()

    const res = await pool.query(
      `SELECT id, institution_id, username, name, email, contact, assigned_classes, status, avatar, password_hash, details
       FROM institute_teachers
       WHERE (
         LOWER(COALESCE(email, '')) = LOWER($1)
         OR LOWER(COALESCE(username, '')) = LOWER($1)
         OR LOWER(COALESCE(details->'personal'->>'email', '')) = LOWER($1)
         OR LOWER(COALESCE(details->'personal'->>'username', '')) = LOWER($1)
       )
       LIMIT 1`,
      [identifier]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    const teacher = res.rows[0]

    if (teacher.status && teacher.status.toLowerCase() !== 'active') {
      return NextResponse.json(
        { success: false, error: 'Teacher account is inactive' },
        { status: 403 }
      )
    }

    const storedHash = teacher.password_hash as string | null
    const detailsPassword = (teacher.details?.personal?.password || teacher.details?.password) as string | undefined

    let isValid = false
    if (storedHash) {
      isValid = storedHash.startsWith('$2')
        ? await bcrypt.compare(password, storedHash)
        : password === storedHash
    }
    if (!isValid && detailsPassword) {
      isValid = detailsPassword.startsWith('$2')
        ? await bcrypt.compare(password, detailsPassword)
        : password === detailsPassword
    }

    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    const sessionPayload = {
      userId: teacher.id,
      role: 'teacher',
      name: teacher.name,
      email: teacher.email || '',
    }

    const token = await encrypt({
      ...sessionPayload,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    })

    await createSession(sessionPayload, 'teacher_session')

    return NextResponse.json({
      success: true,
      token,
      teacher: {
        id: teacher.id,
        institutionId: teacher.institution_id,
        username: teacher.username,
        name: teacher.name,
        email: teacher.email,
        contact: teacher.contact,
        assignedClasses: teacher.assigned_classes || [],
        avatar: teacher.avatar || null,
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
