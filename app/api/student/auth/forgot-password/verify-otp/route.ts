import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import pool from '@/lib/db'
import { findStudentForForgotPassword } from '@/lib/student-forgot-password'

/**
 * POST /api/student/auth/forgot-password/verify-otp
 * Step 2: Verify OTP (1234) and issue a resetToken for Step 3
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const username = String(body.username || body.email || body.admissionNo || '').trim()
    const phone = String(body.phone || body.mobile || body.contact || '').trim()
    const otp = String(body.otp || '').trim()

    if ((!username && !phone) || !otp) {
      return NextResponse.json(
        { success: false, error: 'Username (or mobile number) and OTP are required' },
        { status: 400 }
      )
    }

    const student = await findStudentForForgotPassword({ username, phone })
    if (!student) {
      return NextResponse.json(
        { success: false, error: 'Student not found' },
        { status: 404 }
      )
    }

    const otpRes = await pool.query(
      `SELECT id::text AS id
       FROM student_forgot_password_otps
       WHERE student_id::text = $1
         AND otp_code = $2
         AND verified = FALSE
         AND used = FALSE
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

    const resetToken = randomUUID()
    await pool.query(
      `UPDATE student_forgot_password_otps
       SET verified = TRUE, reset_token = $2::uuid
       WHERE id::text = $1`,
      [otpRes.rows[0].id, resetToken]
    )

    return NextResponse.json({
      success: true,
      message: 'OTP verified successfully',
      studentId: student.id,
      resetToken,
    })
  } catch (err: any) {
    console.error('POST /api/student/auth/forgot-password/verify-otp error:', err)
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
