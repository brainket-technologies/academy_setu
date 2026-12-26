import pool from '@/lib/db'
import { ResolvedStudent } from '@/lib/student-homework'

export async function ensureOnlineTestTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_online_quizzes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id UUID NOT NULL,
      title VARCHAR(255) NOT NULL,
      class_name VARCHAR(100) NOT NULL,
      subject VARCHAR(100) NOT NULL,
      quiz_date DATE NOT NULL,
      duration VARCHAR(50) DEFAULT '30 mins',
      status VARCHAR(50) DEFAULT 'Pending',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    ALTER TABLE institute_online_quizzes ADD COLUMN IF NOT EXISTS section_name VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_online_quizzes ADD COLUMN IF NOT EXISTS test_type VARCHAR(50) DEFAULT 'online';
    ALTER TABLE institute_online_quizzes ADD COLUMN IF NOT EXISTS start_time VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_online_quizzes ADD COLUMN IF NOT EXISTS passing_marks NUMERIC DEFAULT 40;
    ALTER TABLE institute_online_quizzes ADD COLUMN IF NOT EXISTS total_marks NUMERIC DEFAULT 100;
    ALTER TABLE institute_online_quizzes ADD COLUMN IF NOT EXISTS instructions TEXT DEFAULT '';
    ALTER TABLE institute_online_quizzes ADD COLUMN IF NOT EXISTS evaluator_name VARCHAR(255) DEFAULT '';

    CREATE TABLE IF NOT EXISTS institute_online_quiz_questions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id UUID NOT NULL,
      quiz_id UUID NOT NULL,
      question_text TEXT NOT NULL,
      options JSONB NOT NULL DEFAULT '[]'::jsonb,
      correct_option VARCHAR(255) NOT NULL,
      marks NUMERIC DEFAULT 1,
      negative_marks NUMERIC DEFAULT 0,
      explanation TEXT DEFAULT '',
      sort_order INT DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS institute_online_quiz_results (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id UUID NOT NULL,
      quiz_id UUID NOT NULL,
      student_id UUID NOT NULL,
      marks_obtained NUMERIC NOT NULL DEFAULT 0,
      total_marks NUMERIC NOT NULL DEFAULT 100,
      correct_count INT NOT NULL DEFAULT 0,
      incorrect_count INT NOT NULL DEFAULT 0,
      skipped_count INT NOT NULL DEFAULT 0,
      total_questions INT NOT NULL DEFAULT 0,
      accuracy NUMERIC(5, 2) DEFAULT 0,
      percentage NUMERIC(5, 2) DEFAULT 0,
      taken_time_seconds INT DEFAULT 0,
      taken_time_display VARCHAR(50) DEFAULT '00:00',
      passed BOOLEAN DEFAULT FALSE,
      answers JSONB DEFAULT '[]'::jsonb,
      submitted_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (quiz_id, student_id)
    );
  `)
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export async function getStudentOnlineTestsList(
  student: ResolvedStudent,
  filters?: { testType?: string; subject?: string; search?: string }
) {
  await ensureOnlineTestTables()

  const params: any[] = [student.institution_id, student.class_name, student.section_name, student.id]
  const conds: string[] = []

  if (filters?.testType && filters.testType.toLowerCase() !== 'all') {
    params.push(filters.testType.toLowerCase())
    conds.push(`LOWER(COALESCE(q.test_type, 'online')) = $${params.length}`)
  }

  if (filters?.subject) {
    params.push(filters.subject)
    conds.push(`LOWER(TRIM(q.subject)) = LOWER(TRIM($${params.length}))`)
  }

  if (filters?.search) {
    params.push(`%${filters.search}%`)
    const idx = params.length
    conds.push(`(q.title ILIKE $${idx} OR q.subject ILIKE $${idx})`)
  }

  const extraSql = conds.length > 0 ? ` AND ${conds.join(' AND ')}` : ''

  const res = await pool.query(
    `SELECT
       q.id::text AS id,
       q.title,
       q.subject,
       q.class_name,
       COALESCE(q.section_name, '') AS section_name,
       COALESCE(q.test_type, 'online') AS test_type,
       TO_CHAR(q.quiz_date, 'YYYY-MM-DD') AS quiz_date,
       COALESCE(q.start_time, '') AS start_time,
       COALESCE(q.duration, '30 mins') AS duration,
       COALESCE(q.passing_marks, 40) AS passing_marks,
       COALESCE(q.total_marks, 100) AS total_marks,
       COALESCE(q.instructions, '') AS instructions,
       COALESCE(q.evaluator_name, '') AS evaluator_name,
       COALESCE(q.status, 'Pending') AS quiz_status,
       (SELECT COUNT(*)::int FROM institute_online_quiz_questions qq WHERE qq.quiz_id = q.id) AS total_questions,
       r.id::text AS result_id,
       r.marks_obtained,
       r.percentage,
       r.passed,
       r.submitted_at
     FROM institute_online_quizzes q
     LEFT JOIN institute_online_quiz_results r
       ON r.quiz_id = q.id
      AND r.student_id::text = $4
     WHERE q.institution_id::text = $1
       AND LOWER(TRIM(q.class_name)) = LOWER(TRIM($2))
       AND (LOWER(TRIM(COALESCE(q.section_name, ''))) = LOWER(TRIM($3)) OR LOWER(TRIM(COALESCE(q.section_name, ''))) IN ('all', 'all sections', ''))
       ${extraSql}
     ORDER BY q.quiz_date DESC, q.created_at DESC`,
    params
  )

  const todayIso = new Date().toISOString().slice(0, 10)

  return res.rows.map((row) => {
    const hasResult = Boolean(row.result_id)
    const rawQuizStatus = (row.quiz_status || '').trim().toLowerCase()
    const quizDate = row.quiz_date || ''

    let examStatus: 'Completed' | 'Ongoing' | 'Upcoming' | 'Closed'
    if (hasResult) {
      examStatus = 'Completed'
    } else if (rawQuizStatus === 'closed' || rawQuizStatus === 'expired' || rawQuizStatus === 'cancelled') {
      examStatus = 'Closed'
    } else if (quizDate && quizDate > todayIso) {
      examStatus = 'Upcoming'
    } else if (quizDate && quizDate < todayIso) {
      examStatus = 'Closed'
    } else {
      examStatus = 'Ongoing'
    }

    return {
      id: row.id,
      title: row.title,
      subject: row.subject,
      className: row.class_name,
      sectionName: row.section_name,
      testType: row.test_type === 'practice' ? 'practice' : 'online',
      quizDate,
      startTime: row.start_time || '',
      duration: row.duration || '30 mins',
      passingMarks: Number(row.passing_marks ?? 40),
      totalMarks: Number(row.total_marks ?? 100),
      totalQuestions: Number(row.total_questions ?? 0),
      instructions: row.instructions || '',
      evaluatorName: row.evaluator_name || '',
      status: examStatus,
      examStatus,
      canStart: examStatus === 'Ongoing',
      canViewResult: hasResult,
      hasResult,
      marksObtained: hasResult ? Number(row.marks_obtained) : null,
      percentage: hasResult ? Number(row.percentage) : null,
      passed: hasResult ? Boolean(row.passed) : null,
      submittedAt: row.submitted_at ? new Date(row.submitted_at).toISOString() : null,
    }
  })
}
