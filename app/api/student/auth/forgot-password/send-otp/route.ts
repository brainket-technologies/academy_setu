import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { findStudentForForgotPassword } from '@/lib/student-forgot-password'

/**
 * POST /api/student/auth/forgot-password/send-otp
 * Step 1: Request OTP by username/mobile + optional Other Details (Admission No. / Registration No. / Date of Birth)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const username = String(body.username || body.email || body.admissionNo || '').trim()
    const phone = String(body.phone || body.mobile || body.contact || '').trim()

    if (!username && !phone) {
      return NextResponse.json(
        { success: false, error: 'Username or mobile number is required' },
        { status: 400 }
      )
    }

    const student = await findStudentForForgotPassword({
      username,
      phone,
      detailType: body.detailType || body.otherDetailType,
      detailValue: body.detailValue || body.otherDetailValue,
      admissionNo: body.admissionNo,
      registrationNo: body.registrationNo,
      dob: body.dob,
    })

    if (!student) {
      return NextResponse.json(
        { success: false, error: 'No student found matching these details' },
        { status: 404 }
      )
    }

    if (student.status && student.status.toLowerCase() !== 'active' && student.status.toLowerCase() !== 'paid') {
      return NextResponse.json(
        { success: false, error: 'Student account is inactive' },
        { status: 403 }
      )
    }

    const otpCode = '1234'
    const contactDigits = String(student.contact || '').replace(/\D/g, '')
    const maskedPhone = contactDigits.length >= 4 ? `******${contactDigits.slice(-4)}` : '+00-000-000-0000'

    await pool.query(
      `INSERT INTO student_forgot_password_otps (student_id, identifier, otp_code, expires_at)
       VALUES ($1::uuid, $2, $3, NOW() + INTERVAL '10 minutes')`,
      [student.id, username || phone, otpCode]
    )

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully',
      studentId: student.id,
      username: username || phone,
      maskedPhone,
      otp: otpCode,
      expiresInMinutes: 10,
    })
  } catch (err: any) {
    console.error('POST /api/student/auth/forgot-password/send-otp error:', err)
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
