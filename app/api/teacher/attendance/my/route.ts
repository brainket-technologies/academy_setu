import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function resolveTeacherId(req: NextRequest): Promise<string> {
  const qTeacherId = req.nextUrl.searchParams.get('teacherId')
  if (qTeacherId) return qTeacherId

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) return payload.userId
  }
  return ''
}

export async function GET(req: NextRequest) {
  try {
    const teacherId = await resolveTeacherId(req)
    if (!teacherId) {
      return NextResponse.json(
        { success: false, error: 'Teacher Bearer token (or teacherId query param) is required' },
        { status: 401 }
      )
    }

    const month = (req.nextUrl.searchParams.get('month') || new Date().toISOString().slice(0, 7)).trim()

    const res = await pool.query(
      `SELECT
        TO_CHAR(attendance_date, 'YYYY-MM-DD') as date,
        COALESCE(status, 'Present') as status,
        COALESCE(punch_in_time, '') as "punchInTime",
        COALESCE(punch_out_time, '') as "punchOutTime",
        COALESCE(verification_mode, 'Manual') as "verificationMode",
        COALESCE(device_name, '') as "deviceName",
        COALESCE(remark, '') as remark
       FROM institute_staff_attendance
       WHERE staff_id = $1
         AND TO_CHAR(attendance_date, 'YYYY-MM') = $2
       ORDER BY attendance_date ASC`,
      [teacherId, month]
    ).catch(() => ({ rows: [] as any[] }))

    let present = 0
    let absent = 0
    let leave = 0
    let halfDay = 0
    let holidays = 0

    for (const r of res.rows) {
      const st = String(r.status || '').toLowerCase()
      if (st === 'present') present += 1
      else if (st === 'absent') absent += 1
      else if (st === 'leave') leave += 1
      else if (st === 'half day' || st === 'half_day') halfDay += 1
      else if (st === 'holiday') holidays += 1
    }

    return NextResponse.json({
      success: true,
      teacherId,
      month,
      summary: {
        present,
        absent,
        leave,
        halfDay,
        holidays,
      },
      records: res.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
