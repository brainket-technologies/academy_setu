import { NextRequest } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

export async function resolveTeacherInstitutionId(req: NextRequest): Promise<{
  institutionId: string
  teacherId: string
}> {
  const qInst = (req.nextUrl.searchParams.get('institutionId') || '').trim()
  const qTeacher = (req.nextUrl.searchParams.get('teacherId') || '').trim()

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''

  let tokenTeacherId = ''
  let tokenInstId = ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      tokenTeacherId = String(payload.userId)
      const tRes = await pool.query(
        `SELECT institution_id FROM institute_teachers WHERE id::text = $1 LIMIT 1`,
        [tokenTeacherId]
      )
      if (tRes.rows.length > 0) {
        tokenInstId = String(tRes.rows[0].institution_id || '')
      }
    }
  }

  return {
    institutionId: qInst || tokenInstId,
    teacherId: qTeacher || tokenTeacherId,
  }
}

export async function ensureMarksheetTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_examinations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      name VARCHAR(255) NOT NULL,
      session VARCHAR(30) NOT NULL DEFAULT '2026-27',
      exam_type VARCHAR(50) NOT NULL DEFAULT 'Term',
      max_marks NUMERIC(10,2) NOT NULL DEFAULT 100,
      passing_marks NUMERIC(10,2) NOT NULL DEFAULT 33,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_inst_exams_inst ON institute_examinations(institution_id);

    CREATE TABLE IF NOT EXISTS institute_exam_marks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      examination_id UUID NOT NULL,
      class_id VARCHAR(255) DEFAULT '',
      section_id VARCHAR(255) DEFAULT '',
      subject_id VARCHAR(255) NOT NULL,
      student_id VARCHAR(255) NOT NULL,
      max_marks NUMERIC(10,2) NOT NULL DEFAULT 100,
      passing_marks NUMERIC(10,2) NOT NULL DEFAULT 33,
      obtained_marks NUMERIC(10,2) NOT NULL DEFAULT 0,
      teacher_id VARCHAR(255) DEFAULT '',
      is_generated BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (examination_id, subject_id, student_id)
    );
    CREATE INDEX IF NOT EXISTS idx_iem_exam_sub ON institute_exam_marks(institution_id, examination_id, subject_id);

    CREATE TABLE IF NOT EXISTS student_marksheets (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      student_id VARCHAR(255) NOT NULL,
      session VARCHAR(30) NOT NULL DEFAULT '2026-27',
      exam_name VARCHAR(255) NOT NULL,
      marksheet_no VARCHAR(100) NOT NULL,
      issued_date VARCHAR(50) DEFAULT '',
      subjects JSONB NOT NULL DEFAULT '[]'::jsonb,
      overall_marks NUMERIC(10,2) DEFAULT 0,
      max_marks NUMERIC(10,2) DEFAULT 0,
      percentage NUMERIC(5,2) DEFAULT 0,
      rank INT DEFAULT 1,
      grade VARCHAR(20) DEFAULT 'A1',
      performance VARCHAR(50) DEFAULT 'Excellent',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `)
}

export async function seedDefaultExaminations(institutionId: string) {
  await ensureMarksheetTables()
  const existing = await pool.query(
    `SELECT COUNT(*)::int AS cnt FROM institute_examinations WHERE institution_id = $1`,
    [institutionId]
  )
  if ((existing.rows[0]?.cnt ?? 0) > 0) return

  await pool.query(
    `INSERT INTO institute_examinations (institution_id, name, session, exam_type, max_marks, passing_marks)
     VALUES
       ($1, 'Term 1 Exam (2026-27)', '2026-27', 'Term', 100, 33),
       ($1, 'Half Yearly Exam (2026-27)', '2026-27', 'Half Yearly', 100, 33),
       ($1, 'Unit Test 2 (2026-27)', '2026-27', 'Unit Test', 50, 17),
       ($1, 'Annual / Final Exam (2026-27)', '2026-27', 'Annual', 100, 33)`,
    [institutionId]
  )
}

export function computeGrade(percentage: number): { grade: string; performance: string } {
  if (percentage >= 91) return { grade: 'A1', performance: 'Outstanding' }
  if (percentage >= 81) return { grade: 'A2', performance: 'Excellent' }
  if (percentage >= 71) return { grade: 'B1', performance: 'Very Good' }
  if (percentage >= 61) return { grade: 'B2', performance: 'Good' }
  if (percentage >= 51) return { grade: 'C1', performance: 'Above Average' }
  if (percentage >= 41) return { grade: 'C2', performance: 'Average' }
  if (percentage >= 33) return { grade: 'D', performance: 'Pass' }
  return { grade: 'E', performance: 'Needs Improvement' }
}

export async function findClassTeacherFor(
  institutionId: string,
  className: string,
  sectionName: string
): Promise<{ id: string | null; name: string }> {
  const tRes = await pool.query(
    `SELECT id::text AS id, COALESCE(name, '') AS name, COALESCE(assigned_classes::text, '') AS "assignedClasses"
     FROM institute_teachers
     WHERE institution_id::text = $1
     ORDER BY created_at ASC`,
    [institutionId]
  ).catch(() => ({ rows: [] as any[] }))

  const clsLower = (className || '').toLowerCase()
  const secLower = (sectionName || 'A').toLowerCase()
  const exact = tRes.rows.find(t => {
    const ac = String(t.assignedClasses || '').toLowerCase()
    return (
      ac.includes(clsLower) &&
      (ac.includes(`section ${secLower}`) ||
        ac.includes(`${clsLower} ${secLower}`) ||
        ac.includes(`${clsLower}-${secLower}`))
    )
  })
  if (exact) return { id: exact.id, name: exact.name }
  const byClass = tRes.rows.find(t => String(t.assignedClasses || '').toLowerCase().includes(clsLower))
  if (byClass) return { id: byClass.id, name: byClass.name }
  return tRes.rows[0] ? { id: tRes.rows[0].id, name: tRes.rows[0].name } : { id: null, name: '' }
}
