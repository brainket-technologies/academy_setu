import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import pool from '@/lib/db'

async function ensureTables() {
  await pool.query(`
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS password_hash TEXT;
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
    const identifier = String(body.email || body.username || body.phone || body.mobile || body.contact || '').trim()
    const registrationNo = String(body.registrationNo || body.otherDetailValue || '').trim()
    const otp = body.otp ? String(body.otp).trim() : ''
    const newPassword = body.newPassword ? String(body.newPassword) : ''

    if (!identifier) {
      return NextResponse.json(
        { success: false, error: 'Mobile number, email, or username is required' },
        { status: 400 }
      )
    }

    await ensureTables()

    const digits = identifier.replace(/\D/g, '')
    const last10 = digits.length >= 10 ? digits.slice(-10) : ''

    const teacherRes = await pool.query(
      `SELECT id, name, email, contact, username, details, status
       FROM institute_teachers
       WHERE (
         LOWER(email) = LOWER($1)
         OR LOWER(username) = LOWER($1)
         OR ($2 <> '' AND REGEXP_REPLACE(COALESCE(contact, ''), '\\D', '', 'g') LIKE '%' || $2)
       )
       AND (
         $3 = ''
         OR LOWER(COALESCE(username, '')) = LOWER($3)
         OR LOWER(COALESCE(email, '')) = LOWER($3)
         OR LOWER(COALESCE(details->>'registrationNo', '')) = LOWER($3)
         OR LOWER(COALESCE(details->>'employeeId', '')) = LOWER($3)
         OR id::text = $3
       )
       LIMIT 1`,
      [identifier, last10, registrationNo]
    )

    if (teacherRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No teacher found with this email, username, or phone' },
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

    const contactKey = last10 || (teacher.email || teacher.id).toLowerCase()

    // Step 1: Request reset OTP
    if (!otp && !newPassword) {
      const otpCode = String(Math.floor(1000 + Math.random() * 9000))
      await pool.query(
        `INSERT INTO teacher_otps (teacher_id, contact, otp_code, expires_at)
         VALUES ($1, $2, $3, NOW() + INTERVAL '10 minutes')`,
        [teacher.id, contactKey, otpCode]
      )

      return NextResponse.json({
        success: true,
        message: 'Password reset OTP sent successfully',
        expiresInMinutes: 10,
        ...(process.env.NODE_ENV !== 'production' ? { otp: otpCode } : {}),
      })
    }

    // Step 2: Verify OTP & update password
    if (!otp || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'Both otp and newPassword are required to reset password' },
        { status: 400 }
      )
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: 'New password must be at least 6 characters' },
        { status: 400 }
      )
    }

    const otpRes = await pool.query(
      `SELECT id
       FROM teacher_otps
       WHERE teacher_id = $1
         AND otp_code = $2
         AND verified = FALSE
         AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [teacher.id, otp]
    )

    if (otpRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired OTP' },
        { status: 401 }
      )
    }

    const hashed = await bcrypt.hash(newPassword, 10)

    await pool.query(`ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW()`)
    await pool.query(`UPDATE teacher_otps SET verified = TRUE WHERE id = $1`, [otpRes.rows[0].id])
    await pool.query(
      `UPDATE institute_teachers SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
      [hashed, teacher.id]
    )

    return NextResponse.json({
      success: true,
      message: 'Password reset successfully. You can now login with your new password.',
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
