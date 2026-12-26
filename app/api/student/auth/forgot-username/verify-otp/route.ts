import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { findStudentForForgotPassword } from '@/lib/student-forgot-password'

/**
 * POST /api/student/auth/forgot-username/verify-otp
 * Step 2 & 3: Verify OTP (1234) and return the student's username (email / admissionNo)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const phone = String(body.phone || body.mobile || body.contact || '').trim()
    const otp = String(body.otp || '').trim()

    if (!phone || !otp) {
      return NextResponse.json(
        { success: false, error: 'Mobile number and OTP are required' },
        { status: 400 }
      )
    }

    const student = await findStudentForForgotPassword({ phone })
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

    await pool.query(
      `UPDATE student_forgot_password_otps
       SET verified = TRUE, used = TRUE
       WHERE id::text = $1`,
      [otpRes.rows[0].id]
    )

    return NextResponse.json({
      success: true,
      message: 'OTP verified successfully',
      studentId: student.id,
      name: student.name,
      username: student.email || student.admission_no || '',
      email: student.email || '',
      admissionNo: student.admission_no || '',
      registrationNo: student.registration_no || '',
    })
  } catch (err: any) {
    console.error('POST /api/student/auth/forgot-username/verify-otp error:', err)
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
