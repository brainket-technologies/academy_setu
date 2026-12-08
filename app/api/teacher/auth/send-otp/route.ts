import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

async function ensureTeacherOtpTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS teacher_otps (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      teacher_id UUID NOT NULL,
      contact VARCHAR(50) NOT NULL,
      otp_code VARCHAR(10) NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      verified BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_teacher_otps_contact ON teacher_otps(contact);
  `)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const rawPhone = String(body.phone || body.contact || body.mobile || '').trim()
    const digits = rawPhone.replace(/\D/g, '')

    if (!digits || digits.length < 10) {
      return NextResponse.json(
        { success: false, error: 'Valid phone number is required' },
        { status: 400 }
      )
    }

    const last10 = digits.slice(-10)

    const teacherRes = await pool.query(
      `SELECT id, name, contact, status
       FROM institute_teachers
       WHERE REGEXP_REPLACE(COALESCE(contact, ''), '\\D', '', 'g') LIKE '%' || $1
       LIMIT 1`,
      [last10]
    )

    if (teacherRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No teacher found with this phone number' },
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

    await ensureTeacherOtpTable()

    const otpCode = String(Math.floor(1000 + Math.random() * 9000))

    await pool.query(
      `INSERT INTO teacher_otps (teacher_id, contact, otp_code, expires_at)
       VALUES ($1, $2, $3, NOW() + INTERVAL '10 minutes')`,
      [teacher.id, last10, otpCode]
    )

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully',
      phone: last10,
      expiresInMinutes: 10,
      ...(process.env.NODE_ENV !== 'production' ? { otp: otpCode } : {}),
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
