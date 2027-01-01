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

    const [classRes, hwRes] = await Promise.all([
      pool.query(
        `SELECT DISTINCT
          LOWER(TRIM(COALESCE(class_name, ''))) AS cls,
          LOWER(TRIM(COALESCE(section_name, 'A'))) AS sec
         FROM institute_students
         WHERE institution_id::text = $1 AND COALESCE(class_name, '') <> ''`,
        [institutionId]
      ),
      pool.query(
        `SELECT
          TO_CHAR(homework_date, 'YYYY-MM-DD') AS dt,
          LOWER(TRIM(class_name)) AS cls,
          LOWER(TRIM(COALESCE(section_name, 'A'))) AS sec
         FROM institute_homeworks
         WHERE institution_id = $1
           AND TO_CHAR(homework_date, 'YYYY-MM') = $2`,
        [institutionId, month]
      ).catch(() => ({ rows: [] as any[] })),
    ])

    const totalClasses = classRes.rows.length
    const assignedByDate = new Map<string, Set<string>>()
    for (const r of hwRes.rows) {
      if (!assignedByDate.has(r.dt)) assignedByDate.set(r.dt, new Set())
      assignedByDate.get(r.dt)!.add(`${r.cls}__${r.sec}`)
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

      const assignedCount = assignedByDate.get(iso)?.size ?? 0
      const pendingClassesCount = Math.max(0, totalClasses - assignedCount)
      if (totalClasses === 0 || pendingClassesCount > 0) {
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
