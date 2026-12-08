import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import pool from '@/lib/db'

async function ensureTables() {
  await pool.query(`
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS password_hash TEXT;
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
    const identifier = String(body.email || body.admissionNo || body.phone || body.mobile || body.contact || '').trim()
    const registrationNo = String(body.registrationNo || body.admissionNo || body.otherDetailValue || '').trim()
    const otp = body.otp ? String(body.otp).trim() : ''
    const newPassword = body.newPassword ? String(body.newPassword) : ''

    if (!identifier) {
      return NextResponse.json(
        { success: false, error: 'Mobile number, email, or admission no. is required' },
        { status: 400 }
      )
    }

    await ensureTables()

    const digits = identifier.replace(/\D/g, '')
    const last10 = digits.length >= 10 ? digits.slice(-10) : ''

    const studentRes = await pool.query(
      `SELECT id, name, email, contact, admission_no, roll_no, status
       FROM institute_students
       WHERE (
         LOWER(email) = LOWER($1)
         OR LOWER(admission_no) = LOWER($1)
         OR ($2 <> '' AND REGEXP_REPLACE(COALESCE(contact, ''), '\\D', '', 'g') LIKE '%' || $2)
       )
       AND (
         $3 = ''
         OR LOWER(COALESCE(admission_no, '')) = LOWER($3)
         OR LOWER(COALESCE(roll_no::text, '')) = LOWER($3)
         OR LOWER(COALESCE(email, '')) = LOWER($3)
         OR id::text = $3
       )
       LIMIT 1`,
      [identifier, last10, registrationNo]
    )

    if (studentRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No student found matching these details' },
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

    const contactKey = last10 || (student.email || student.id).toLowerCase()

    if (!otp && !newPassword) {
      const otpCode = String(Math.floor(1000 + Math.random() * 9000))
      await pool.query(
        `INSERT INTO student_otps (student_id, contact, otp_code, expires_at)
         VALUES ($1, $2, $3, NOW() + INTERVAL '10 minutes')`,
        [student.id, contactKey, otpCode]
      )

      return NextResponse.json({
        success: true,
        message: 'Password reset OTP sent successfully',
        expiresInMinutes: 10,
        ...(process.env.NODE_ENV !== 'production' ? { otp: otpCode } : {}),
      })
    }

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
       FROM student_otps
       WHERE student_id = $1
         AND otp_code = $2
         AND verified = FALSE
         AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [student.id, otp]
    )

    if (otpRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired OTP' },
        { status: 401 }
      )
    }

    const hashed = await bcrypt.hash(newPassword, 10)

    await pool.query(`UPDATE student_otps SET verified = TRUE WHERE id = $1`, [otpRes.rows[0].id])
    await pool.query(
      `UPDATE institute_students SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
      [hashed, student.id]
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
