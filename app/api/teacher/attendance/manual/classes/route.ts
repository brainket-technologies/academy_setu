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
    const date = (sp.get('date') || new Date().toISOString().split('T')[0]).trim()
    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })

    const params: any[] = [institutionId, date]
    const conditions: string[] = ['s.institution_id::text = $1']

    if (resolvedCS.className && resolvedCS.className.toLowerCase() !== 'all classes') {
      params.push(resolvedCS.className)
      conditions.push(`LOWER(COALESCE(s.class_name, '')) = LOWER($${params.length})`)
    }
    if (resolvedCS.sectionName && resolvedCS.sectionName.toLowerCase() !== 'all sections') {
      params.push(resolvedCS.sectionName)
      conditions.push(`LOWER(COALESCE(s.section_name, '')) = LOWER($${params.length})`)
    }

    const stuRes = await pool.query(
      `SELECT
        c.id::text AS "classId",
        sec.id::text AS "sectionId",
        COALESCE(s.class_name, 'Unassigned') AS "className",
        COALESCE(s.section_name, 'A') AS "sectionName",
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
        isMarked: boolean
        markedBy: string
      }
    >()

    for (const r of stuRes.rows) {
      const key = `${r.classId || r.className}__${r.sectionId || r.sectionName}`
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
          isMarked: false,
          markedBy: '',
        })
      }
      const entry = map.get(key)!
      entry.totalStudents += 1
      const st = String(r.status || '').toLowerCase()
      if (st === 'present') {
        entry.presentCount += 1
        entry.isMarked = true
      } else if (st === 'absent') {
        entry.absentCount += 1
        entry.isMarked = true
      } else if (st === 'leave') {
        entry.leaveCount += 1
        entry.isMarked = true
      } else {
        entry.notMarkedCount += 1
      }
      if (!entry.markedBy && r.markedBy) entry.markedBy = r.markedBy
    }

    const classes = Array.from(map.values())
    const markedClasses = classes.filter(c => c.isMarked).length

    return NextResponse.json({
      success: true,
      date,
      summary: {
        totalClasses: classes.length,
        markedClasses,
        notMarkedClasses: classes.length - markedClasses,
      },
      count: classes.length,
      data: classes,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
