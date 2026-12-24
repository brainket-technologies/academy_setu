import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import pool from '@/lib/db'
import { ensureTeacherForgotPasswordTables } from '@/lib/teacher-forgot-password'

/**
 * POST /api/teacher/auth/forgot-password/reset-password
 * Step 3: Set New Password using resetToken from Verify OTP
 */
export async function POST(req: NextRequest) {
  try {
    await ensureTeacherForgotPasswordTables()

    const body = await req.json().catch(() => ({}))
    const resetToken = String(body.resetToken || '').trim()
    const newPassword = String(body.newPassword || '').trim()
    const confirmPassword = body.confirmPassword !== undefined ? String(body.confirmPassword).trim() : newPassword

    if (!resetToken || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'resetToken and newPassword are required' },
        { status: 400 }
      )
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: 'New password and confirm password do not match' },
        { status: 400 }
      )
    }

    if (newPassword.length < 4) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 4 characters' },
        { status: 400 }
      )
    }

    const tokenRes = await pool.query(
      `SELECT id::text AS id, teacher_id::text AS teacher_id
       FROM teacher_forgot_password_otps
       WHERE reset_token::text = $1
         AND verified = TRUE
         AND used = FALSE
         AND expires_at > NOW()
       LIMIT 1`,
      [resetToken]
    )

    if (tokenRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired reset token' },
        { status: 401 }
      )
    }

    const row = tokenRes.rows[0]
    const hashed = await bcrypt.hash(newPassword, 10)

    await pool.query(
      `UPDATE institute_teachers SET password_hash = $1 WHERE id::text = $2`,
      [hashed, row.teacher_id]
    )

    await pool.query(
      `UPDATE teacher_forgot_password_otps SET used = TRUE WHERE id::text = $1`,
      [row.id]
    )

    return NextResponse.json({
      success: true,
      message: 'Password reset successfully',
      teacherId: row.teacher_id,
    })
  } catch (err: any) {
    console.error('POST /api/teacher/auth/forgot-password/reset-password error:', err)
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
