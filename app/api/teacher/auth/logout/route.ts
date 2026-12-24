import { NextRequest, NextResponse } from 'next/server'
import { decrypt } from '@/lib/session'

/**
 * POST /api/teacher/auth/logout
 * Logs out the teacher, clears the teacher_session cookie, and acknowledges token sign-out.
 */
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || ''
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
    const cookieToken = req.cookies.get('teacher_session')?.value || ''
    const token = bearer || cookieToken

    let teacherId: string | null = null
    if (token) {
      const payload = await decrypt(token)
      if (payload?.userId) {
        teacherId = String(payload.userId)
      }
    }

    const res = NextResponse.json({
      success: true,
      message: 'Teacher logged out successfully',
      teacherId,
    })

    res.cookies.set('teacher_session', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    })

    return res
  } catch (err: any) {
    console.error('POST /api/teacher/auth/logout error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to logout' },
      { status: 500 }
    )
  }
}
