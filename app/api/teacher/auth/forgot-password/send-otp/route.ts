import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { findTeacherForForgotPassword } from '@/lib/teacher-forgot-password'

/**
 * POST /api/teacher/auth/forgot-password/send-otp
 * Step 1: Request OTP by username/email/mobile + optional Other Details (registrationNo / dob)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const username = String(body.username || body.email || '').trim()
    const phone = String(body.phone || body.mobile || body.contact || '').trim()

    if (!username && !phone) {
      return NextResponse.json(
        { success: false, error: 'Username, email, or mobile number is required' },
        { status: 400 }
      )
    }

    const teacher = await findTeacherForForgotPassword({
      username,
      phone,
      detailType: body.detailType || body.otherDetailType,
      detailValue: body.detailValue || body.otherDetailValue,
      registrationNo: body.registrationNo,
      dob: body.dob,
    })

    if (!teacher) {
      return NextResponse.json(
        { success: false, error: 'No teacher found matching these details' },
        { status: 404 }
      )
    }

    if (teacher.status && teacher.status.toLowerCase() !== 'active') {
      return NextResponse.json(
        { success: false, error: 'Teacher account is inactive' },
        { status: 403 }
      )
    }

    const otpCode = '1234'
    const contactDigits = String(teacher.contact || '').replace(/\D/g, '')
    const maskedPhone = contactDigits.length >= 4 ? `******${contactDigits.slice(-4)}` : '+00-000-000-0000'

    await pool.query(
      `INSERT INTO teacher_forgot_password_otps (teacher_id, identifier, otp_code, expires_at)
       VALUES ($1::uuid, $2, $3, NOW() + INTERVAL '10 minutes')`,
      [teacher.id, username || phone, otpCode]
    )

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully',
      teacherId: teacher.id,
      username: username || phone,
      maskedPhone,
      otp: otpCode,
      expiresInMinutes: 10,
    })
  } catch (err: any) {
    console.error('POST /api/teacher/auth/forgot-password/send-otp error:', err)
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
