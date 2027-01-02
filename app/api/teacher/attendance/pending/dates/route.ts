import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function resolveInstitutionId(req: NextRequest): Promise<string> {
  const qInst = req.nextUrl.searchParams.get('institutionId')
  if (qInst) return qInst.trim()

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      const tRes = await pool.query(
        `SELECT institution_id FROM institute_teachers WHERE id::text = $1 LIMIT 1`,
        [payload.userId]
      )
      if (tRes.rows.length > 0) return tRes.rows[0].institution_id
    }
  }
  return ''
}

export async function GET(req: NextRequest) {
  try {
    const institutionId = await resolveInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const sp = req.nextUrl.searchParams
    const rawMonth = (sp.get('month') || '').trim()
    const now = new Date()
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : defaultMonth

    const [yearNum, monthNum] = month.split('-').map(Number)
    const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate()

    const [classRes, attRes] = await Promise.all([
      pool.query(
        `SELECT
          LOWER(TRIM(COALESCE(class_name, ''))) AS cls,
          LOWER(TRIM(COALESCE(NULLIF(section_name, ''), 'A'))) AS sec,
          COUNT(*)::int AS total_students
         FROM institute_students
         WHERE institution_id::text = $1 AND COALESCE(class_name, '') <> ''
         GROUP BY 1, 2`,
        [institutionId]
      ),
      pool.query(
        `SELECT
          TO_CHAR(a.attendance_date, 'YYYY-MM-DD') AS dt,
          LOWER(TRIM(COALESCE(s.class_name, ''))) AS cls,
          LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A'))) AS sec,
          COUNT(DISTINCT a.student_id)::int AS marked_count
         FROM institute_student_attendance a
         JOIN institute_students s ON s.id::text = a.student_id::text
         WHERE a.institution_id::text = $1
           AND TO_CHAR(a.attendance_date, 'YYYY-MM') = $2
           AND LOWER(COALESCE(a.status, '')) IN ('present', 'absent', 'leave')
         GROUP BY 1, 2, 3`,
        [institutionId, month]
      ).catch(() => ({ rows: [] as any[] })),
    ])

    const classTotals = new Map<string, number>()
    for (const r of classRes.rows) {
      classTotals.set(`${r.cls}__${r.sec}`, r.total_students)
    }

    const markedByDate = new Map<string, Map<string, number>>()
    for (const r of attRes.rows) {
      if (!markedByDate.has(r.dt)) markedByDate.set(r.dt, new Map())
      markedByDate.get(r.dt)!.set(`${r.cls}__${r.sec}`, r.marked_count)
    }

    const todayStr = now.toISOString().slice(0, 10)
    const dates: Array<{
      date: string
      monthName: string
      day: string
      dayShort: string
      displayDate: string
      pendingClassesCount: number
    }> = []

    for (let d = daysInMonth; d >= 1; d--) {
      const iso = `${month}-${String(d).padStart(2, '0')}`
      if (iso > todayStr) continue
      const dtObj = new Date(`${iso}T00:00:00Z`)
      if (dtObj.getUTCDay() === 0) continue // skip Sundays

      const dateMap = markedByDate.get(iso)
      let pendingClassesCount = 0
      for (const [key, totalStu] of classTotals.entries()) {
        const marked = dateMap?.get(key) ?? 0
        if (marked < totalStu) pendingClassesCount++
      }

      if (classTotals.size === 0 || pendingClassesCount > 0) {
        const monthName = dtObj.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })
        const dayShort = dtObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })
        const day = String(d).padStart(2, '0')
        dates.push({
          date: iso,
          monthName,
          day,
          dayShort,
          displayDate: `${day} ${monthName} ${yearNum} (${dayShort})`,
          pendingClassesCount,
        })
      }
    }

    return NextResponse.json({
      success: true,
      month,
      count: dates.length,
      data: dates,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
