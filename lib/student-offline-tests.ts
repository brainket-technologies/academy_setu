import pool from '@/lib/db'
import { ResolvedStudent } from '@/lib/student-homework'

export async function ensureOfflineTestTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_offline_tests (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id UUID NOT NULL,
      title VARCHAR(255) NOT NULL,
      class_name VARCHAR(100) NOT NULL,
      subject VARCHAR(100) NOT NULL,
      test_date DATE NOT NULL,
      marks VARCHAR(50) DEFAULT '100',
      status VARCHAR(50) DEFAULT 'Scheduled',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS section_name VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS start_time VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS end_time VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS duration VARCHAR(100) DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS room_no VARCHAR(100) DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS evaluator_name VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS syllabus TEXT DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS max_marks NUMERIC DEFAULT 100;

    CREATE TABLE IF NOT EXISTS institute_offline_test_results (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id UUID NOT NULL,
      test_id UUID NOT NULL,
      student_id UUID NOT NULL,
      marks_obtained NUMERIC NOT NULL DEFAULT 0,
      max_marks NUMERIC NOT NULL DEFAULT 100,
      percentage NUMERIC(5, 2),
      grade VARCHAR(20) DEFAULT '',
      rank INT,
      teacher_remarks TEXT DEFAULT '',
      status VARCHAR(50) DEFAULT 'Result Out',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (test_id, student_id)
    );
  `)
}

export function computeGrade(percentage: number): string {
  if (percentage >= 90) return 'A+'
  if (percentage >= 80) return 'A'
  if (percentage >= 70) return 'B+'
  if (percentage >= 60) return 'B'
  if (percentage >= 50) return 'C'
  if (percentage >= 33) return 'D'
  return 'F'
}

export interface StudentOfflineTestItem {
  id: string
  title: string
  subject: string
  className: string
  sectionName: string
  testDate: string
  startTime: string
  endTime: string
  timing: string
  duration: string
  room: string
  evaluator: string
  syllabus: string
  status: 'Completed' | 'Scheduled'
  resultStatus: string
  maxMarks: number
  marksObtained: number | null
  marksDisplay: string | null
  percentage: number | null
  grade: string | null
  rank: number | null
  highestMarks: number | null
  classAverage: number | null
  teacherRemarks: string | null
}

export async function getStudentOfflineTestsList(
  student: ResolvedStudent,
  filters?: { subject?: string; search?: string }
): Promise<StudentOfflineTestItem[]> {
  await ensureOfflineTestTables()

  const params: any[] = [student.institution_id, student.class_name, student.section_name, student.id]
  const extraConds: string[] = []

  if (filters?.subject) {
    params.push(filters.subject)
    extraConds.push(`LOWER(TRIM(t.subject)) = LOWER(TRIM($${params.length}))`)
  }

  if (filters?.search) {
    params.push(`%${filters.search}%`)
    const idx = params.length
    extraConds.push(`(t.title ILIKE $${idx} OR t.subject ILIKE $${idx} OR COALESCE(t.syllabus, '') ILIKE $${idx})`)
  }

  const extraSql = extraConds.length > 0 ? ` AND ${extraConds.join(' AND ')}` : ''

  const res = await pool.query(
    `SELECT
       t.id::text AS id,
       t.title,
       t.subject,
       t.class_name,
       COALESCE(t.section_name, '') AS section_name,
       TO_CHAR(t.test_date, 'YYYY-MM-DD') AS test_date,
       COALESCE(t.start_time, '') AS start_time,
       COALESCE(t.end_time, '') AS end_time,
       COALESCE(t.duration, '') AS duration,
       COALESCE(t.room_no, '') AS room_no,
       COALESCE(t.evaluator_name, '') AS evaluator_name,
       COALESCE(t.syllabus, '') AS syllabus,
       COALESCE(t.status, 'Scheduled') AS test_status,
       COALESCE(NULLIF(t.max_marks, 0), NULLIF(regexp_replace(COALESCE(t.marks, ''), '[^0-9.]', '', 'g'), '')::numeric, 100) AS resolved_max_marks,
       r.marks_obtained,
       r.max_marks AS result_max_marks,
       r.percentage,
       r.grade,
       r.rank,
       r.teacher_remarks,
       r.status AS result_status,
       (SELECT MAX(r2.marks_obtained) FROM institute_offline_test_results r2 WHERE r2.test_id = t.id) AS highest_marks,
       (SELECT ROUND(AVG(r2.marks_obtained)::numeric, 1) FROM institute_offline_test_results r2 WHERE r2.test_id = t.id) AS class_avg
     FROM institute_offline_tests t
     LEFT JOIN institute_offline_test_results r
       ON r.test_id = t.id
      AND r.student_id::text = $4
     WHERE t.institution_id::text = $1
       AND LOWER(TRIM(t.class_name)) = LOWER(TRIM($2))
       AND (LOWER(TRIM(COALESCE(t.section_name, ''))) = LOWER(TRIM($3)) OR LOWER(TRIM(COALESCE(t.section_name, ''))) IN ('all', 'all sections', ''))
       ${extraSql}
     ORDER BY t.test_date DESC, t.created_at DESC`,
    params
  )

  return res.rows.map((row) => {
    const hasResult = row.marks_obtained !== null && row.marks_obtained !== undefined
    const rawStatus = (row.test_status || '').trim().toLowerCase()
    const isCompleted = hasResult || rawStatus === 'completed' || rawStatus === 'result out'

    const maxMarks = Number(row.result_max_marks ?? row.resolved_max_marks ?? 100)
    const marksObtained = hasResult ? Number(row.marks_obtained) : null
    const percentage =
      hasResult && row.percentage !== null && row.percentage !== undefined
        ? Number(row.percentage)
        : hasResult && maxMarks > 0
          ? Number(((marksObtained! / maxMarks) * 100).toFixed(1))
          : null
    const grade = hasResult ? (row.grade || (percentage !== null ? computeGrade(percentage) : null)) : null

    const timing =
      row.start_time && row.end_time
        ? `${row.start_time} - ${row.end_time}`
        : row.start_time || ''

    const roomLabel = row.room_no
      ? `${row.room_no} · ${row.class_name}${row.section_name ? `-${row.section_name}` : ''}`
      : `${row.class_name}${row.section_name ? `-${row.section_name}` : ''}`

    return {
      id: row.id,
      title: row.title,
      subject: row.subject,
      className: row.class_name,
      sectionName: row.section_name,
      testDate: row.test_date || '',
      startTime: row.start_time || '',
      endTime: row.end_time || '',
      timing,
      duration: row.duration || '',
      room: roomLabel,
      evaluator: row.evaluator_name || 'Subject Teacher',
      syllabus: row.syllabus || '',
      status: isCompleted ? 'Completed' : 'Scheduled',
      resultStatus: hasResult ? (row.result_status || 'Result Out') : (isCompleted ? 'Completed' : 'Scheduled'),
      maxMarks,
      marksObtained,
      marksDisplay: hasResult ? `${marksObtained}/${maxMarks}` : null,
      percentage,
      grade,
      rank: row.rank !== null && row.rank !== undefined ? Number(row.rank) : null,
      highestMarks: row.highest_marks !== null && row.highest_marks !== undefined ? Number(row.highest_marks) : null,
      classAverage: row.class_avg !== null && row.class_avg !== undefined ? Number(row.class_avg) : null,
      teacherRemarks: row.teacher_remarks || null,
    }
  })
}
