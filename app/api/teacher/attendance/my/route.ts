import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function resolveTeacherAuth(req: NextRequest): Promise<{
  teacherId: string
  institutionId: string
}> {
  const qTeacherId = (req.nextUrl.searchParams.get('teacherId') || '').trim()
  const qInstId = (req.nextUrl.searchParams.get('institutionId') || '').trim()

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''

  let tokenTeacherId = ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) tokenTeacherId = String(payload.userId)
  }

  const teacherId = qTeacherId || tokenTeacherId
  let institutionId = qInstId

  if (teacherId && !institutionId) {
    const tRes = await pool.query(
      `SELECT institution_id FROM institute_teachers WHERE id::text = $1 LIMIT 1`,
      [teacherId]
    ).catch(() => ({ rows: [] as any[] }))
    if (tRes.rows.length > 0) institutionId = String(tRes.rows[0].institution_id || '')
  }

  return { teacherId, institutionId }
}

async function ensureStaffAttendanceTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_staff_attendance (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL DEFAULT '',
      staff_id VARCHAR(255) NOT NULL,
      attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
      status VARCHAR(30) NOT NULL DEFAULT 'Present',
      punch_in_time VARCHAR(30) DEFAULT '',
      punch_out_time VARCHAR(30) DEFAULT '',
      verification_mode VARCHAR(50) DEFAULT 'Manual',
      device_name VARCHAR(100) DEFAULT '',
      remark TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (staff_id, attendance_date)
    );
    ALTER TABLE institute_staff_attendance ADD COLUMN IF NOT EXISTS institution_id VARCHAR(255) NOT NULL DEFAULT '';
    ALTER TABLE institute_staff_attendance ADD COLUMN IF NOT EXISTS punch_in_time VARCHAR(30) DEFAULT '';
    ALTER TABLE institute_staff_attendance ADD COLUMN IF NOT EXISTS punch_out_time VARCHAR(30) DEFAULT '';
    ALTER TABLE institute_staff_attendance ADD COLUMN IF NOT EXISTS verification_mode VARCHAR(50) DEFAULT 'Manual';
    ALTER TABLE institute_staff_attendance ADD COLUMN IF NOT EXISTS device_name VARCHAR(100) DEFAULT '';
    ALTER TABLE institute_staff_attendance ADD COLUMN IF NOT EXISTS remark TEXT DEFAULT '';
  `)
}

function formatDisplayDate(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(dt.getTime())) return isoDate
  const day = dt.getUTCDate()
  const month = dt.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })
  const year = dt.getUTCFullYear()
  return `${day} ${month}, ${year}`
}

export async function GET(req: NextRequest) {
  try {
    const { teacherId, institutionId } = await resolveTeacherAuth(req)
    if (!teacherId) {
      return NextResponse.json(
        { success: false, error: 'Teacher Bearer token (or teacherId query param) is required' },
        { status: 401 }
      )
    }

    await ensureStaffAttendanceTable()

    const sp = req.nextUrl.searchParams
    const rawMonth = (sp.get('month') || '').trim()
    const now = new Date()
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : defaultMonth

    const [yearNum, monthNum] = month.split('-').map(Number)
    const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate()
    const session = (sp.get('session') || `${yearNum}-${String((yearNum + 1) % 100).padStart(2, '0')}`).trim()

    const [attRes, holRes] = await Promise.all([
      pool.query(
        `SELECT
          TO_CHAR(attendance_date, 'YYYY-MM-DD') AS date,
          COALESCE(status, 'Present') AS status,
          COALESCE(punch_in_time, '') AS "punchInTime",
          COALESCE(punch_out_time, '') AS "punchOutTime",
          COALESCE(verification_mode, 'Manual') AS "verificationMode",
          COALESCE(device_name, '') AS "deviceName",
          COALESCE(remark, '') AS remark
         FROM institute_staff_attendance
         WHERE staff_id = $1
           AND TO_CHAR(attendance_date, 'YYYY-MM') = $2
         ORDER BY attendance_date ASC`,
        [teacherId, month]
      ).catch(() => ({ rows: [] as any[] })),
      institutionId
        ? pool.query(
            `SELECT
              TO_CHAR(event_date, 'YYYY-MM-DD') AS date,
              COALESCE(title, 'Holiday') AS title
             FROM institute_academic_calendar
             WHERE institution_id = $1
               AND TO_CHAR(event_date, 'YYYY-MM') = $2
               AND LOWER(COALESCE(event_type, '')) IN ('holiday', 'festival')`,
            [institutionId, month]
          ).catch(() => ({ rows: [] as any[] }))
        : Promise.resolve({ rows: [] as any[] }),
    ])

    const attMap = new Map<string, any>()
    for (const r of attRes.rows) attMap.set(r.date, r)

    const holMap = new Map<string, string>()
    for (const h of holRes.rows) holMap.set(h.date, h.title)

    let present = 0
    let absent = 0
    let leave = 0
    let halfDay = 0
    let holidays = 0

    const calendar: Array<{
      date: string
      day: number
      dayShort: string
      displayDate: string
      status: string
      statusLabel: string
      punchInTime: string
      punchOutTime: string
      isOnTime: boolean
      verificationMode: string
      remark: string
    }> = []

    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${month}-${String(d).padStart(2, '0')}`
      const dtObj = new Date(`${iso}T00:00:00Z`)
      const dayShort = dtObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })
      const rec = attMap.get(iso)
      const calHol = holMap.get(iso)

      let status = 'Unmarked'
      let punchInTime = ''
      let punchOutTime = ''
      let verificationMode = ''
      let remark = ''

      if (rec) {
        status = rec.status
        punchInTime = rec.punchInTime || ''
        punchOutTime = rec.punchOutTime || ''
        verificationMode = rec.verificationMode || 'Manual'
        remark = rec.remark || ''
      } else if (calHol || dtObj.getUTCDay() === 0) {
        status = 'Holiday'
        remark = calHol || 'Sunday'
      }

      const stLower = status.toLowerCase()
      if (stLower === 'present') present++
      else if (stLower === 'absent') absent++
      else if (stLower === 'leave') leave++
      else if (stLower === 'half day' || stLower === 'half_day') halfDay++
      else if (stLower === 'holiday') holidays++

      const isOnTime = stLower === 'present'
      const statusLabel =
        stLower === 'present'
          ? 'Present · On Time'
          : remark
            ? `${status} · ${remark}`
            : status

      calendar.push({
        date: iso,
        day: d,
        dayShort,
        displayDate: formatDisplayDate(iso),
        status,
        statusLabel,
        punchInTime,
        punchOutTime,
        isOnTime,
        verificationMode,
        remark,
      })
    }

    const reqDate = (sp.get('date') || '').trim()
    const todayIso = now.toISOString().slice(0, 10)
    const selectedDay =
      calendar.find(c => c.date === reqDate) ||
      calendar.find(c => c.date === todayIso) ||
      [...calendar].reverse().find(c => c.status !== 'Unmarked') ||
      calendar[0] ||
      null

    return NextResponse.json({
      success: true,
      teacherId,
      session,
      month,
      monthLabel: new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }),
      totalDays: daysInMonth,
      summary: {
        present,
        absent,
        leave,
        halfDay,
        holidays,
        totalDays: daysInMonth,
      },
      selectedDay,
      calendar,
      records: attRes.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await resolveTeacherAuth(req)
    const body = await req.json().catch(() => ({}))

    const teacherId = String(body.teacherId || auth.teacherId || '').trim()
    const institutionId = String(body.institutionId || auth.institutionId || '').trim()
    if (!teacherId) {
      return NextResponse.json(
        { success: false, error: 'teacherId (or Teacher Bearer token) is required' },
        { status: 400 }
      )
    }

    await ensureStaffAttendanceTable()

    const rawDate = String(body.date || '').trim()
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? rawDate
      : new Date().toISOString().slice(0, 10)
    const status = String(body.status || 'Present').trim()
    const punchInTime = String(body.punchInTime || '08:45 AM').trim()
    const punchOutTime = String(body.punchOutTime || '').trim()
    const verificationMode = String(body.verificationMode || 'Manual').trim()
    const deviceName = String(body.deviceName || '').trim()
    const remark = String(body.remark || '').trim()

    const tRes = await pool.query(
      `SELECT COALESCE(name, 'Teacher') AS name FROM institute_teachers WHERE id::text = $1 LIMIT 1`,
      [teacherId]
    ).catch(() => ({ rows: [] as any[] }))
    const staffName = String(body.staffName || tRes.rows[0]?.name || 'Teacher').trim()

    const existing = await pool.query(
      `SELECT id FROM institute_staff_attendance
       WHERE staff_id = $1 AND attendance_date = $2::date
       LIMIT 1`,
      [teacherId, date]
    )

    if (existing.rows.length > 0) {
      await pool.query(
        `UPDATE institute_staff_attendance
         SET
           staff_name = COALESCE(NULLIF(staff_name, ''), $1),
           status = $2,
           punch_in_time = COALESCE(NULLIF($3, ''), punch_in_time),
           punch_out_time = COALESCE(NULLIF($4, ''), punch_out_time),
           verification_mode = $5,
           device_name = $6,
           remark = $7,
           updated_at = NOW()
         WHERE id = $8`,
        [staffName, status, punchInTime, punchOutTime, verificationMode, deviceName, remark, existing.rows[0].id]
      )
    } else {
      await pool.query(
        `INSERT INTO institute_staff_attendance (
           institution_id, staff_id, staff_name, attendance_date, status,
           punch_in_time, punch_out_time, verification_mode, device_name, remark, updated_at
         ) VALUES ($1, $2, $3, $4::date, $5, $6, $7, $8, $9, $10, NOW())`,
        [institutionId, teacherId, staffName, date, status, punchInTime, punchOutTime, verificationMode, deviceName, remark]
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Teacher attendance marked successfully',
      data: {
        teacherId,
        date,
        displayDate: formatDisplayDate(date),
        status,
        punchInTime,
        punchOutTime,
        verificationMode,
        remark,
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
