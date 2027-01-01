import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection, resolveSubjectByIdOrName } from '@/lib/class-section-resolver'

async function resolveTeacherAuth(req: NextRequest, body: any) {
  let institutionId = String(body.institutionId || req.nextUrl.searchParams.get('institutionId') || '').trim()
  let teacherId = String(body.teacherId || '').trim()
  let teacherName = String(body.assignedBy || '').trim()

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      if (!teacherId) teacherId = String(payload.userId)
      if (!teacherName) teacherName = String(payload.name || '')
    }
  }

  if (teacherId) {
    const tRes = await pool.query(
      `SELECT institution_id, COALESCE(name, '') AS name FROM institute_teachers WHERE id::text = $1 LIMIT 1`,
      [teacherId]
    ).catch(() => ({ rows: [] as any[] }))
    if (tRes.rows.length > 0) {
      if (!institutionId) institutionId = tRes.rows[0].institution_id
      if (!teacherName) teacherName = tRes.rows[0].name || ''
    }
  }

  return { institutionId, teacherId, teacherName: teacherName || 'Teacher' }
}

function normalizeDate(raw: unknown): string | null {
  const s = String(raw || '').trim()
  if (!s) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  const dmy = /^(\d{2})-(\d{2})-(\d{4})$/.exec(s)
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`
  return s
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { institutionId, teacherId, teacherName } = await resolveTeacherAuth(req, body)

    await pool.query(`
      CREATE TABLE IF NOT EXISTS institute_homeworks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        institution_id VARCHAR(255) NOT NULL,
        class_name VARCHAR(100) NOT NULL,
        section_name VARCHAR(50) DEFAULT 'A',
        subject VARCHAR(100) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT DEFAULT '',
        homework_date DATE NOT NULL DEFAULT CURRENT_DATE,
        due_date DATE,
        attachment_url TEXT DEFAULT '',
        created_by UUID,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS class_id VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS section_id VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS subject_id VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS teacher_id VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS assigned_by_name VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS attachment_name VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS assign_to VARCHAR(50) DEFAULT 'Entire Class';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS student_ids JSONB DEFAULT '[]'::jsonb;
    `)

    const resolvedCS = institutionId
      ? await resolveClassAndSection(institutionId, {
          classId: body.classId,
          sectionId: body.sectionId,
          className: body.className,
          sectionName: body.sectionName,
        })
      : { classId: '', sectionId: '', className: '', sectionName: 'A' }

    const resolvedSub = institutionId
      ? await resolveSubjectByIdOrName(institutionId, {
          subjectId: body.subjectId,
          subjectName: body.subject || body.subjectName,
        })
      : { subjectId: '', subjectName: String(body.subject || body.subjectName || '').trim() }

    const title = String(body.title || '').trim()
    const submissionDate = normalizeDate(body.submissionDate || body.dueDate)
    const homeworkDate = normalizeDate(body.homeworkDate)

    if (!institutionId || !resolvedCS.className || !resolvedSub.subjectName || !title) {
      return NextResponse.json(
        { success: false, error: 'institutionId, classId, subjectId, and title are required' },
        { status: 400 }
      )
    }

    const assignToRaw = String(body.assignTo || 'Entire Class').trim().toLowerCase()
    const assignTo = assignToRaw.includes('specific') ? 'Specific Students' : 'Entire Class'
    const studentIds: string[] = Array.isArray(body.studentIds)
      ? Array.from(new Set(body.studentIds.map((x: unknown) => String(x).trim()).filter(Boolean)))
      : []

    const attachmentName = String(body.attachmentName || body.fileName || '').trim()
    const attachmentUrl = String(body.attachmentUrl || body.fileUrl || '').trim()

    const res = await pool.query(
      `INSERT INTO institute_homeworks (
         institution_id, class_id, section_id, subject_id, teacher_id, assigned_by_name,
         class_name, section_name, subject, title, description,
         homework_date, due_date, attachment_name, attachment_url,
         assign_to, student_ids
       ) VALUES (
         $1, $2, $3, $4, $5, $6,
         $7, $8, $9, $10, $11,
         COALESCE($12::date, CURRENT_DATE), $13::date, $14, $15,
         $16, $17::jsonb
       )
       RETURNING
         id::text AS id,
         id::text AS "homeworkId",
         institution_id AS "institutionId",
         class_id AS "classId",
         section_id AS "sectionId",
         subject_id AS "subjectId",
         teacher_id AS "teacherId",
         assigned_by_name AS "assignedBy",
         class_name AS "className",
         section_name AS "sectionName",
         subject AS "subjectName",
         title,
         description,
         TO_CHAR(homework_date, 'YYYY-MM-DD') AS "assignDate",
         TO_CHAR(due_date, 'YYYY-MM-DD') AS "submissionDate",
         attachment_name AS "attachmentName",
         attachment_url AS "attachmentUrl",
         assign_to AS "assignTo",
         student_ids AS "studentIds",
         created_at AS "createdAt"`,
      [
        institutionId,
        resolvedCS.classId || '',
        resolvedCS.sectionId || '',
        resolvedSub.subjectId || '',
        teacherId,
        teacherName,
        resolvedCS.className,
        resolvedCS.sectionName || 'A',
        resolvedSub.subjectName,
        title,
        String(body.description || '').trim(),
        homeworkDate,
        submissionDate,
        attachmentName,
        attachmentUrl,
        assignTo,
        JSON.stringify(studentIds),
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Homework assigned successfully',
        data: res.rows[0],
      },
      { status: 201 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
