import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

async function resolveInstitutionId(req: NextRequest): Promise<string> {
  const qInst = req.nextUrl.searchParams.get('institutionId')
  if (qInst) return qInst

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      const tRes = await pool.query(
        `SELECT institution_id FROM institute_teachers WHERE id = $1 LIMIT 1`,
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

    const date = (req.nextUrl.searchParams.get('date') || new Date().toISOString().split('T')[0]).trim()
    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: req.nextUrl.searchParams.get('classId'),
      sectionId: req.nextUrl.searchParams.get('sectionId'),
      className: req.nextUrl.searchParams.get('className'),
      sectionName: req.nextUrl.searchParams.get('sectionName'),
    })
    const className = resolvedCS.className
    const sectionName = resolvedCS.sectionName
    const status = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = [institutionId, date]
    const conditions: string[] = ['s.institution_id::text = $1']

    if (className && className.toLowerCase() !== 'all classes') {
      params.push(className)
      conditions.push(`LOWER(COALESCE(s.class_name, '')) = LOWER($${params.length})`)
    }
    if (sectionName && sectionName.toLowerCase() !== 'all sections') {
      params.push(sectionName)
      conditions.push(`LOWER(COALESCE(s.section_name, '')) = LOWER($${params.length})`)
    }
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(COALESCE(s.name, '') ILIKE $${idx} OR COALESCE(s.roll_no::text, '') ILIKE $${idx} OR COALESCE(s.admission_no, '') ILIKE $${idx})`
      )
    }

    const res = await pool.query(
      `SELECT
        s.id,
        s.id::text as "studentId",
        COALESCE(s.name, '') as name,
        COALESCE(s.gender, '') as gender,
        s.roll_no as "rollNo",
        s.admission_no as "admissionNo",
        COALESCE(s.contact, '') as contact,
        c.id::text as "classId",
        sec.id::text as "sectionId",
        COALESCE(s.class_name, 'Unassigned') as "className",
        COALESCE(s.section_name, 'A') as "sectionName",
        s.avatar,
        COALESCE(a.status, 'Not Marked') as status,
        COALESCE(a.marked_by, 'Manual') as "markedBy",
        COALESCE(a.remark, '') as remark
       FROM institute_students s
       LEFT JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = s.institution_id::text
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
       LEFT JOIN institute_student_attendance a
         ON a.student_id = s.id
         AND a.institution_id = $1
         AND a.attendance_date = $2::date
       WHERE ${conditions.join(' AND ')}
       ORDER BY s.class_name ASC, s.section_name ASC, s.roll_no ASC, s.name ASC`,
      params
    ).catch(async () => {
      // Fallback if institute_student_attendance table hasn't been created yet
      const fallbackParams = [institutionId, ...params.slice(2)]
      const fallbackConditions = conditions.map(c => c.replace(/\$(\d+)/g, (_, n) => `$${Number(n) > 2 ? Number(n) - 1 : n}`))
      return pool.query(
        `SELECT
          s.id,
          s.id::text as "studentId",
          COALESCE(s.name, '') as name,
          COALESCE(s.gender, '') as gender,
          s.roll_no as "rollNo",
          s.admission_no as "admissionNo",
          COALESCE(s.contact, '') as contact,
          c.id::text as "classId",
          sec.id::text as "sectionId",
          COALESCE(s.class_name, 'Unassigned') as "className",
          COALESCE(s.section_name, 'A') as "sectionName",
          s.avatar,
          'Not Marked' as status,
          '' as "markedBy",
          '' as remark
         FROM institute_students s
         LEFT JOIN institute_classes c
           ON c.institution_id = s.institution_id::text
          AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
         LEFT JOIN institute_sections sec
           ON sec.institution_id = s.institution_id::text
          AND sec.class_id = c.id
          AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
         WHERE ${fallbackConditions.join(' AND ')}
         ORDER BY s.class_name ASC, s.section_name ASC, s.roll_no ASC, s.name ASC`,
        fallbackParams
      )
    })

    const classMap = new Map<
      string,
      { className: string; sectionName: string; totalStudents: number; presentCount: number; absentCount: number; leaveCount: number }
    >()

    const filteredStudents = res.rows.filter(row => {
      if (!status || status === 'all') return true
      return String(row.status).toLowerCase() === status
    })

    for (const row of res.rows) {
      const key = `${row.className}__${row.sectionName}`
      let entry = classMap.get(key)
      if (!entry) {
        entry = {
          className: row.className,
          sectionName: row.sectionName,
          totalStudents: 0,
          presentCount: 0,
          absentCount: 0,
          leaveCount: 0,
        }
        classMap.set(key, entry)
      }
      entry.totalStudents += 1
      const st = String(row.status).toLowerCase()
      if (st === 'present') entry.presentCount += 1
      else if (st === 'absent') entry.absentCount += 1
      else if (st === 'leave') entry.leaveCount += 1
    }

    return NextResponse.json({
      success: true,
      date,
      classes: Array.from(classMap.values()),
      students: filteredStudents,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
