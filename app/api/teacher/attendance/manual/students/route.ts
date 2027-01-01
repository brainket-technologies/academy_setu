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

function toStatusCode(status: string): 'P' | 'A' | 'L' | null {
  const s = status.toLowerCase()
  if (s === 'present') return 'P'
  if (s === 'absent') return 'A'
  if (s === 'leave') return 'L'
  return null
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
    const classIdParam = (sp.get('classId') || '').trim()
    const sectionIdParam = (sp.get('sectionId') || '').trim()
    const statusFilter = (sp.get('status') || 'all').trim().toLowerCase()
    const search = (sp.get('search') || '').trim()

    if (!classIdParam && !sp.get('className')) {
      return NextResponse.json(
        { success: false, error: 'classId is required' },
        { status: 400 }
      )
    }

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: classIdParam,
      sectionId: sectionIdParam,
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
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(COALESCE(s.name, '') ILIKE $${idx} OR COALESCE(s.roll_no::text, '') ILIKE $${idx} OR COALESCE(s.admission_no, '') ILIKE $${idx})`
      )
    }

    const res = await pool.query(
      `SELECT
        s.id::text AS id,
        s.id::text AS "studentId",
        COALESCE(s.name, '') AS name,
        COALESCE(s.gender, '') AS gender,
        s.roll_no AS "rollNo",
        s.admission_no AS "admissionNo",
        COALESCE(s.contact, '') AS mobile,
        c.id::text AS "classId",
        sec.id::text AS "sectionId",
        COALESCE(s.class_name, '') AS "className",
        COALESCE(s.section_name, 'A') AS "sectionName",
        s.avatar,
        COALESCE(a.status, 'Not Marked') AS status,
        COALESCE(a.marked_by, '') AS "markedBy",
        COALESCE(a.remark, '') AS remark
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
       ORDER BY s.roll_no ASC, s.name ASC`,
      params
    )

    const allStudents = res.rows.map(r => ({
      ...r,
      statusCode: toStatusCode(r.status),
    }))

    const presentCount = allStudents.filter(s => s.status.toLowerCase() === 'present').length
    const absentCount = allStudents.filter(s => s.status.toLowerCase() === 'absent').length
    const leaveCount = allStudents.filter(s => s.status.toLowerCase() === 'leave').length
    const notMarkedCount = allStudents.length - (presentCount + absentCount + leaveCount)

    const filtered = allStudents.filter(s => {
      if (!statusFilter || statusFilter === 'all') return true
      return s.status.toLowerCase() === statusFilter
    })

    return NextResponse.json({
      success: true,
      date,
      classId: resolvedCS.classId || null,
      sectionId: resolvedCS.sectionId || null,
      className: resolvedCS.className,
      sectionName: resolvedCS.sectionName || 'A',
      summary: {
        totalStudents: allStudents.length,
        presentCount,
        absentCount,
        leaveCount,
        notMarkedCount,
      },
      count: filtered.length,
      data: filtered,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
