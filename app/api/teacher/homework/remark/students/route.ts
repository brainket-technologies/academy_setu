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

async function ensureRemarksTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_homework_remarks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      homework_id UUID NOT NULL,
      student_id UUID NOT NULL,
      status VARCHAR(30) NOT NULL DEFAULT 'Pending',
      remark TEXT DEFAULT '',
      remarked_by VARCHAR(255) DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (homework_id, student_id)
    );
    ALTER TABLE institute_homework_remarks ADD COLUMN IF NOT EXISTS remark TEXT DEFAULT '';
    ALTER TABLE institute_homework_remarks ADD COLUMN IF NOT EXISTS remarked_by VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_homework_remarks ADD COLUMN IF NOT EXISTS rating INT DEFAULT 5;
    ALTER TABLE institute_homework_remarks ADD COLUMN IF NOT EXISTS reschedule_date DATE;
    ALTER TABLE institute_homework_remarks ADD COLUMN IF NOT EXISTS attachment_name VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_homework_remarks ADD COLUMN IF NOT EXISTS attachment_url TEXT DEFAULT '';
    ALTER TABLE institute_homework_remarks ADD COLUMN IF NOT EXISTS teacher_id VARCHAR(255) DEFAULT '';
  `)
}

export async function GET(req: NextRequest) {
  try {
    await ensureRemarksTable()
    const institutionId = await resolveInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const sp = req.nextUrl.searchParams
    const homeworkId = (sp.get('homeworkId') || '').trim()
    const statusFilter = (sp.get('status') || 'all').trim().toLowerCase()
    const search = (sp.get('search') || '').trim()

    if (!homeworkId) {
      return NextResponse.json(
        { success: false, error: 'homeworkId is required' },
        { status: 400 }
      )
    }

    const hwRes = await pool.query(
      `SELECT
        id::text AS "homeworkId",
        title,
        class_id AS "classId",
        section_id AS "sectionId",
        subject_id AS "subjectId",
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

    const task = hwRes.rows[0]
    const specificStudentIds: string[] =
      task.assignTo === 'Specific Students' && Array.isArray(task.studentIds)
        ? task.studentIds.map((x: unknown) => String(x))
        : []

    const params: any[] = [institutionId, homeworkId]
    const conditions: string[] = ['s.institution_id::text = $1']

    if (specificStudentIds.length > 0) {
      params.push(specificStudentIds)
      conditions.push(`s.id::text = ANY($${params.length}::text[])`)
    } else {
      params.push(task.className)
      conditions.push(`LOWER(TRIM(COALESCE(s.class_name, ''))) = LOWER(TRIM($${params.length}))`)
      params.push(task.sectionName)
      conditions.push(`LOWER(TRIM(COALESCE(s.section_name, 'A'))) = LOWER(TRIM($${params.length}))`)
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
        COALESCE(s.gender, '') AS gender,
        s.roll_no AS "rollNo",
        s.admission_no AS "admissionNo",
        s.avatar,
        COALESCE(r.status, 'Pending') AS status,
        COALESCE(r.rating, 0)::int AS rating,
        COALESCE(r.remark, '') AS review,
        TO_CHAR(r.reschedule_date, 'YYYY-MM-DD') AS "rescheduleDate",
        COALESCE(r.attachment_name, '') AS "attachmentName",
        COALESCE(r.attachment_url, '') AS "attachmentUrl",
        COALESCE(r.remarked_by, '') AS "remarkedBy"
       FROM institute_students s
       LEFT JOIN institute_homework_remarks r
         ON r.student_id::text = s.id::text
        AND r.homework_id::text = $2
       WHERE ${conditions.join(' AND ')}
       ORDER BY s.roll_no ASC, s.name ASC`,
      params
    )

    const all = stuRes.rows
    const completedCount = all.filter(s => s.status.toLowerCase() === 'completed').length
    const notCompletedCount = all.filter(s => s.status.toLowerCase() === 'not completed').length
    const rescheduledCount = all.filter(s => s.status.toLowerCase() === 'rescheduled').length
    const pendingCount = all.filter(s => s.status.toLowerCase() === 'pending').length

    const filtered = all.filter(s => {
      if (!statusFilter || statusFilter === 'all') return true
      const norm = statusFilter.replace(/_/g, ' ')
      return s.status.toLowerCase() === norm
    })

    return NextResponse.json({
      success: true,
      task,
      summary: {
        totalStudents: all.length,
        completedCount,
        notCompletedCount,
        rescheduledCount,
        pendingCount,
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
