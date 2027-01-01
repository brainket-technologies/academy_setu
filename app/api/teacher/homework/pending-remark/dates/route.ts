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

    const res = await pool.query(
      `WITH stu_counts AS (
        SELECT
          LOWER(TRIM(COALESCE(class_name, ''))) AS cls,
          LOWER(TRIM(COALESCE(NULLIF(section_name, ''), 'A'))) AS sec,
          COUNT(*)::int AS cnt
        FROM institute_students
        WHERE institution_id::text = $1 AND COALESCE(class_name, '') <> ''
        GROUP BY 1, 2
      ),
      hw_status AS (
        SELECT
          TO_CHAR(h.homework_date, 'YYYY-MM-DD') AS dt,
          h.id::text AS hw_id,
          LOWER(TRIM(h.class_name)) AS cls,
          LOWER(TRIM(COALESCE(NULLIF(h.section_name, ''), 'A'))) AS sec,
          CASE
            WHEN LOWER(COALESCE(h.assign_to, '')) = 'specific students'
                 AND jsonb_typeof(COALESCE(h.student_ids, '[]'::jsonb)) = 'array'
                 AND jsonb_array_length(COALESCE(h.student_ids, '[]'::jsonb)) > 0
            THEN jsonb_array_length(h.student_ids)
            ELSE COALESCE(sc.cnt, 0)
          END AS target_students,
          COUNT(DISTINCT r.student_id)::int AS remarked_count
        FROM institute_homeworks h
        LEFT JOIN stu_counts sc
          ON sc.cls = LOWER(TRIM(h.class_name))
         AND sc.sec = LOWER(TRIM(COALESCE(NULLIF(h.section_name, ''), 'A')))
        LEFT JOIN institute_homework_remarks r
          ON r.homework_id::text = h.id::text
        WHERE h.institution_id = $1
          AND TO_CHAR(h.homework_date, 'YYYY-MM') = $2
        GROUP BY h.id, h.homework_date, h.class_name, h.section_name, h.assign_to, h.student_ids, sc.cnt
      )
      SELECT
        dt AS date,
        COUNT(*)::int AS "pendingHomeworkCount",
        COUNT(DISTINCT cls || '__' || sec)::int AS "pendingClassesCount"
      FROM hw_status
      WHERE (target_students = 0 AND remarked_count = 0)
         OR (target_students > 0 AND remarked_count < target_students)
      GROUP BY dt
      ORDER BY dt DESC`,
      [institutionId, month]
    ).catch(() => ({ rows: [] as any[] }))

    const data = res.rows.map(row => {
      const dtObj = new Date(`${row.date}T00:00:00Z`)
      const yearNum = dtObj.getUTCFullYear()
      const monthName = dtObj.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })
      const dayShort = dtObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })
      const day = String(dtObj.getUTCDate()).padStart(2, '0')
      return {
        date: row.date,
        monthName,
        day,
        dayShort,
        displayDate: `${day} ${monthName} ${yearNum} (${dayShort})`,
        pendingHomeworkCount: row.pendingHomeworkCount,
        pendingClassesCount: row.pendingClassesCount,
      }
    })

    return NextResponse.json({
      success: true,
      month,
      count: data.length,
      data,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
