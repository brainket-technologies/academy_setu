import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'

/**
 * POST / PATCH /api/student/auth/change-password
 * Updates the logged-in student's password (New Password + Confirm New Password).
 */
async function handleChangePassword(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const reqUrl = new URL(req.url)
    if (body.studentId && !reqUrl.searchParams.get('studentId')) {
      reqUrl.searchParams.set('studentId', String(body.studentId))
    }
    if (body.institutionId && !reqUrl.searchParams.get('institutionId')) {
      reqUrl.searchParams.set('institutionId', String(body.institutionId))
    }
    const syntheticReq = new NextRequest(reqUrl.toString(), { headers: req.headers })
    const resolved = await resolveStudentFromRequest(syntheticReq)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const newPassword = String(body.newPassword || body.password || '').trim()
    const confirmPassword =
      body.confirmPassword !== undefined
        ? String(body.confirmPassword).trim()
        : body.confirmNewPassword !== undefined
          ? String(body.confirmNewPassword).trim()
          : newPassword

    if (!newPassword) {
      return NextResponse.json(
        { success: false, error: 'newPassword is required' },
        { status: 400 }
      )
    }

    if (newPassword.length < 4) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 4 characters' },
        { status: 400 }
      )
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: 'New password and confirm password do not match' },
        { status: 400 }
      )
    }

    const hashed = await bcrypt.hash(newPassword, 10)
    await pool.query(
      `UPDATE institute_students SET password_hash = $1 WHERE id::text = $2`,
      [hashed, student.id]
    )

    return NextResponse.json({
      success: true,
      message: 'Password updated successfully',
      studentId: student.id,
    })
  } catch (err: any) {
    console.error('POST /api/student/auth/change-password error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update password' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  return handleChangePassword(req)
}

export async function PATCH(req: NextRequest) {
  return handleChangePassword(req)
}
