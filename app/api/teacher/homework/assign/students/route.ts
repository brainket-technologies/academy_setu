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
    const homeworkId = (sp.get('homeworkId') || '').trim()
    const search = (sp.get('search') || '').trim()

    let task: any = null
    let className = ''
    let sectionName = ''
    let specificStudentIds: string[] = []

    if (homeworkId) {
      const hwRes = await pool.query(
        `SELECT
          id::text AS "homeworkId",
          title,
          class_id AS "classId",
          section_id AS "sectionId",
          class_name AS "className",
          COALESCE(section_name, 'A') AS "sectionName",
          subject AS "subjectName",
          TO_CHAR(homework_date, 'YYYY-MM-DD') AS "assignDate",
          TO_CHAR(COALESCE(due_date, homework_date), 'YYYY-MM-DD') AS "submissionDate",
          COALESCE(assign_to, 'Entire Class') AS "assignTo",
          COALESCE(student_ids, '[]'::jsonb) AS "studentIds"
         FROM institute_homeworks
         WHERE id::text = $1 AND institution_id = $2
         LIMIT 1`,
        [homeworkId, institutionId]
      )
      if (hwRes.rows.length === 0) {
        return NextResponse.json({ success: false, error: 'Homework task not found' }, { status: 404 })
      }
      task = hwRes.rows[0]
      className = task.className
      sectionName = task.sectionName
      if (task.assignTo === 'Specific Students' && Array.isArray(task.studentIds)) {
        specificStudentIds = task.studentIds.map((x: unknown) => String(x))
      }
    } else {
      const resolvedCS = await resolveClassAndSection(institutionId, {
        classId: sp.get('classId'),
        sectionId: sp.get('sectionId'),
        className: sp.get('className'),
        sectionName: sp.get('sectionName'),
      })
      className = resolvedCS.className
      sectionName = resolvedCS.sectionName
    }

    const params: any[] = [institutionId]
    const conditions: string[] = ['s.institution_id::text = $1']

    if (specificStudentIds.length > 0) {
      params.push(specificStudentIds)
      conditions.push(`s.id::text = ANY($${params.length}::text[])`)
    } else {
      if (className) {
        params.push(className)
        conditions.push(`LOWER(TRIM(COALESCE(s.class_name, ''))) = LOWER(TRIM($${params.length}))`)
      }
      if (sectionName) {
        params.push(sectionName)
        conditions.push(`LOWER(TRIM(COALESCE(s.section_name, 'A'))) = LOWER(TRIM($${params.length}))`)
      }
    }

    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(COALESCE(s.name, '') ILIKE $${idx} OR COALESCE(s.roll_no::text, '') ILIKE $${idx} OR COALESCE(s.admission_no, '') ILIKE $${idx})`
      )
    }

    const stuRes = await pool.query(
      `SELECT
        s.id::text AS id,
        s.id::text AS "studentId",
        COALESCE(s.name, '') AS name,
        s.roll_no AS "rollNo",
        s.admission_no AS "admissionNo",
        s.avatar,
        c.id::text AS "classId",
        sec.id::text AS "sectionId",
        COALESCE(s.class_name, '') AS "className",
        COALESCE(s.section_name, 'A') AS "sectionName"
       FROM institute_students s
       LEFT JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = s.institution_id::text
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
       WHERE ${conditions.join(' AND ')}
       ORDER BY s.roll_no ASC, s.name ASC`,
      params
    )

    return NextResponse.json({
      success: true,
      task: task || null,
      count: stuRes.rows.length,
      data: stuRes.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
