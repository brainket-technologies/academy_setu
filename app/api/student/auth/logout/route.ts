import { NextRequest, NextResponse } from 'next/server'
import { decrypt } from '@/lib/session'

/**
 * POST /api/student/auth/logout
 * Logs out the student, clears the student_session cookie, and returns logout confirmation.
 */
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || ''
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
    const cookieToken = req.cookies.get('student_session')?.value || ''
    const token = bearer || cookieToken

    let studentId: string | null = null
    if (token) {
      const payload = await decrypt(token)
      if (payload?.userId && payload.role === 'student') {
        studentId = String(payload.userId)
      }
    }

    const res = NextResponse.json({
      success: true,
      message: 'Student logged out successfully',
      studentId,
    })

    res.cookies.set('student_session', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    })

    return res
  } catch (err: any) {
    console.error('POST /api/student/auth/logout error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to logout' },
      { status: 500 }
    )
  }
}
