import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { createSession, encrypt } from '@/lib/session'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const rawPhone = String(body.phone || body.contact || body.mobile || '').trim()
    const otp = String(body.otp || '').trim()
    const digits = rawPhone.replace(/\D/g, '')

    if (!digits || digits.length < 10 || !otp) {
      return NextResponse.json(
        { success: false, error: 'Phone number and OTP are required' },
        { status: 400 }
      )
    }

    const last10 = digits.slice(-10)

    const otpRes = await pool.query(
      `SELECT id, teacher_id
       FROM teacher_otps
       WHERE contact = $1
         AND otp_code = $2
         AND verified = FALSE
         AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [last10, otp]
    )

    if (otpRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired OTP' },
        { status: 401 }
      )
    }

    const otpRecord = otpRes.rows[0]

    await pool.query(
      `UPDATE teacher_otps SET verified = TRUE WHERE id = $1`,
      [otpRecord.id]
    )

    const teacherRes = await pool.query(
      `SELECT id, institution_id, username, name, email, contact, assigned_classes, status, avatar
       FROM institute_teachers
       WHERE id = $1
       LIMIT 1`,
      [otpRecord.teacher_id]
    )

    if (teacherRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Teacher not found' },
        { status: 404 }
      )
    }

    const teacher = teacherRes.rows[0]

    if (teacher.status && teacher.status.toLowerCase() !== 'active') {
      return NextResponse.json(
        { success: false, error: 'Teacher account is inactive' },
        { status: 403 }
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
