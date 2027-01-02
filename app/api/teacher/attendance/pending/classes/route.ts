import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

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
    const rawDate = (sp.get('date') || '').trim()
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? rawDate
      : new Date().toISOString().split('T')[0]

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })

    const params: any[] = [institutionId, date]
    const conditions: string[] = ['s.institution_id::text = $1', "COALESCE(s.class_name, '') <> ''"]

    if (resolvedCS.className && resolvedCS.className.toLowerCase() !== 'all classes') {
      params.push(resolvedCS.className)
      conditions.push(`LOWER(TRIM(COALESCE(s.class_name, ''))) = LOWER(TRIM($${params.length}))`)
    }
    if (resolvedCS.sectionName && resolvedCS.sectionName.toLowerCase() !== 'all sections') {
      params.push(resolvedCS.sectionName)
      conditions.push(`LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A'))) = LOWER(TRIM($${params.length}))`)
    }

    const stuRes = await pool.query(
      `SELECT
        c.id::text AS "classId",
        sec.id::text AS "sectionId",
        COALESCE(s.class_name, 'Unassigned') AS "className",
        COALESCE(NULLIF(s.section_name, ''), 'A') AS "sectionName",
        COALESCE(a.status, 'Not Marked') AS status,
        COALESCE(a.marked_by, '') AS "markedBy"
       FROM institute_students s
       LEFT JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = s.institution_id::text
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
       LEFT JOIN institute_student_attendance a
         ON a.student_id::text = s.id::text
        AND a.institution_id::text = $1
        AND a.attendance_date = $2::date
       WHERE ${conditions.join(' AND ')}
       ORDER BY "className" ASC, "sectionName" ASC`,
      params
    )

    const map = new Map<
      string,
      {
        classId: string | null
        sectionId: string | null
        className: string
        sectionName: string
        totalStudents: number
        presentCount: number
        absentCount: number
        leaveCount: number
        notMarkedCount: number
        markedBy: string
      }
    >()

    for (const r of stuRes.rows) {
      const key = `${r.className}__${r.sectionName}`
      if (!map.has(key)) {
        map.set(key, {
          classId: r.classId || null,
          sectionId: r.sectionId || null,
          className: r.className,
          sectionName: r.sectionName,
          totalStudents: 0,
          presentCount: 0,
          absentCount: 0,
          leaveCount: 0,
          notMarkedCount: 0,
          markedBy: '',
        })
      }
      const entry = map.get(key)!
      entry.totalStudents++
      const st = String(r.status || '').toLowerCase()
      if (st === 'present') entry.presentCount++
      else if (st === 'absent') entry.absentCount++
      else if (st === 'leave') entry.leaveCount++
      else entry.notMarkedCount++
      if (!entry.markedBy && r.markedBy) entry.markedBy = r.markedBy
    }

    const data = Array.from(map.values()).filter(c => c.notMarkedCount > 0)

    const dtObj = new Date(`${date}T00:00:00Z`)
    const displayDate = Number.isNaN(dtObj.getTime())
      ? date
      : `${String(dtObj.getUTCDate()).padStart(2, '0')} ${dtObj.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })} ${dtObj.getUTCFullYear()} (${dtObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })})`

    return NextResponse.json({
      success: true,
      date,
      displayDate,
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
