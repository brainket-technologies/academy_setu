import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function resolveTeacherAuth(req: NextRequest, body: any) {
  let institutionId = String(body.institutionId || req.nextUrl.searchParams.get('institutionId') || '').trim()
  let teacherId = String(body.teacherId || '').trim()
  let teacherName = String(body.remarkedBy || '').trim()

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

function normalizeStatus(raw: unknown): 'Completed' | 'Not Completed' | 'Rescheduled' {
  const s = String(raw || '').trim().toLowerCase()
  if (s === 'not complete' || s === 'not completed' || s === 'not_completed') return 'Not Completed'
  if (s === 'reschedule' || s === 'rescheduled') return 'Rescheduled'
  return 'Completed'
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

    const homeworkId = String(body.homeworkId || '').trim()
    if (!institutionId || !homeworkId) {
      return NextResponse.json(
        { success: false, error: 'institutionId and homeworkId are required' },
        { status: 400 }
      )
    }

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

    const status = normalizeStatus(body.status || body.action)
    const rating = Math.min(5, Math.max(1, Number(body.rating || 5)))
    const review = String(body.review || body.remark || body.description || '').trim()
    const rescheduleDate = status === 'Rescheduled' ? normalizeDate(body.rescheduleDate) : null
    const attachmentName = String(body.attachmentName || body.fileName || '').trim()
    const attachmentUrl = String(body.attachmentUrl || body.fileUrl || '').trim()

    if (status === 'Rescheduled' && !rescheduleDate) {
      return NextResponse.json(
        { success: false, error: 'rescheduleDate is required when status/action is Rescheduled' },
        { status: 400 }
      )
    }

    let studentIds: string[] = []
    if (Array.isArray(body.studentIds) && body.studentIds.length > 0) {
      studentIds = Array.from(new Set(body.studentIds.map((x: unknown) => String(x).trim()).filter(Boolean)))
    } else if (body.studentId) {
      studentIds = [String(body.studentId).trim()]
    } else if (body.applyToAll) {
      const hwRes = await pool.query(
        `SELECT class_name, COALESCE(section_name, 'A') AS section_name
         FROM institute_homeworks WHERE id::text = $1 AND institution_id = $2 LIMIT 1`,
        [homeworkId, institutionId]
      )
      if (hwRes.rows.length > 0) {
        const stuRes = await pool.query(
          `SELECT id::text AS id FROM institute_students
           WHERE institution_id::text = $1
             AND LOWER(TRIM(COALESCE(class_name, ''))) = LOWER(TRIM($2))
             AND LOWER(TRIM(COALESCE(section_name, 'A'))) = LOWER(TRIM($3))`,
          [institutionId, hwRes.rows[0].class_name, hwRes.rows[0].section_name]
        )
        studentIds = stuRes.rows.map(r => r.id)
      }
    }

    if (studentIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'studentId, studentIds[], or applyToAll: true is required' },
        { status: 400 }
      )
    }

    for (const sid of studentIds) {
      await pool.query(
        `INSERT INTO institute_homework_remarks (
           institution_id, homework_id, student_id, status, rating,
           remark, reschedule_date, attachment_name, attachment_url, teacher_id, remarked_by
         ) VALUES (
           $1, $2::uuid, $3::uuid, $4, $5,
           $6, $7::date, $8, $9, $10, $11
         )
         ON CONFLICT (homework_id, student_id)
         DO UPDATE SET
           status = EXCLUDED.status,
           rating = EXCLUDED.rating,
           remark = EXCLUDED.remark,
           reschedule_date = EXCLUDED.reschedule_date,
           attachment_name = EXCLUDED.attachment_name,
           attachment_url = EXCLUDED.attachment_url,
           teacher_id = EXCLUDED.teacher_id,
           remarked_by = EXCLUDED.remarked_by,
           updated_at = NOW()`,
        [
          institutionId,
          homeworkId,
          sid,
          status,
          rating,
          review,
          rescheduleDate,
          attachmentName,
          attachmentUrl,
          teacherId,
          teacherName,
        ]
      )
    }

    return NextResponse.json({
      success: true,
      message: `Homework remark (${status}) saved for ${studentIds.length} student(s)`,
      homeworkId,
      status,
      rating,
      review,
      rescheduleDate,
      attachmentName,
      attachmentUrl,
      remarkedBy: teacherName,
      updatedCount: studentIds.length,
      studentIds,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
