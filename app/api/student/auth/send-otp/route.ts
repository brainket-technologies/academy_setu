import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

async function ensureStudentOtpTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_otps (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      student_id UUID NOT NULL,
      contact VARCHAR(50) NOT NULL,
      otp_code VARCHAR(10) NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      verified BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_student_otps_contact ON student_otps(contact);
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

    const studentRes = await pool.query(
      `SELECT id, name, contact, status
       FROM institute_students
       WHERE REGEXP_REPLACE(COALESCE(contact, ''), '\\D', '', 'g') LIKE '%' || $1
       LIMIT 1`,
      [last10]
    )

    if (studentRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No student found with this phone number' },
        { status: 404 }
      )
    }

    const student = studentRes.rows[0]
    if (student.status && student.status.toLowerCase() !== 'active' && student.status.toLowerCase() !== 'paid') {
      return NextResponse.json(
        { success: false, error: 'Student account is inactive' },
        { status: 403 }
      )
    }

    await ensureStudentOtpTable()

    const otpCode = String(Math.floor(1000 + Math.random() * 9000))

    await pool.query(
      `INSERT INTO student_otps (student_id, contact, otp_code, expires_at)
       VALUES ($1, $2, $3, NOW() + INTERVAL '10 minutes')`,
      [student.id, last10, otpCode]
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
