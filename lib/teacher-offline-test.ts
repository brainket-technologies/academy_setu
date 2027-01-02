import pool from '@/lib/db'

export async function ensureOfflineTestTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_offline_tests (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      class_id VARCHAR(255) NOT NULL DEFAULT '',
      section_id VARCHAR(255) NOT NULL DEFAULT '',
      class_name VARCHAR(100) NOT NULL DEFAULT '',
      section_name VARCHAR(50) NOT NULL DEFAULT 'A',
      subject_id VARCHAR(255) NOT NULL DEFAULT '',
      subject_name VARCHAR(150) NOT NULL DEFAULT '',
      teacher_id VARCHAR(255) DEFAULT '',
      title VARCHAR(255) NOT NULL,
      exam_date DATE NOT NULL,
      start_time VARCHAR(30) DEFAULT '09:30 AM',
      end_time VARCHAR(30) DEFAULT '11:00 AM',
      max_marks NUMERIC(10,2) NOT NULL DEFAULT 50,
      pass_marks NUMERIC(10,2) NOT NULL DEFAULT 18,
      room VARCHAR(100) DEFAULT '',
      invigilator_name VARCHAR(255) DEFAULT '',
      syllabus TEXT DEFAULT '',
      question_paper_name VARCHAR(255) DEFAULT '',
      question_paper_url TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS class_id VARCHAR(255) NOT NULL DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS section_id VARCHAR(255) NOT NULL DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS class_name VARCHAR(100) NOT NULL DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS section_name VARCHAR(50) NOT NULL DEFAULT 'A';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS subject_id VARCHAR(255) NOT NULL DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS subject_name VARCHAR(150) NOT NULL DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS teacher_id VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS title VARCHAR(255) NOT NULL DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS exam_date DATE NOT NULL DEFAULT CURRENT_DATE;
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS start_time VARCHAR(30) DEFAULT '09:30 AM';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS end_time VARCHAR(30) DEFAULT '11:00 AM';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS max_marks NUMERIC(10,2) NOT NULL DEFAULT 50;
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS pass_marks NUMERIC(10,2) NOT NULL DEFAULT 18;
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS room VARCHAR(100) DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS invigilator_name VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS syllabus TEXT DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS question_paper_name VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS question_paper_url TEXT DEFAULT '';
    ALTER TABLE institute_offline_tests ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
    CREATE INDEX IF NOT EXISTS idx_iot_inst_cls ON institute_offline_tests(institution_id, class_id, section_id, subject_id);

    CREATE TABLE IF NOT EXISTS institute_offline_test_marks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      test_id UUID NOT NULL,
      student_id VARCHAR(255) NOT NULL,
      obtained_marks NUMERIC(10,2) NOT NULL DEFAULT 0,
      max_marks NUMERIC(10,2) NOT NULL DEFAULT 50,
      remark TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (test_id, student_id)
    );
  `)
}

export function computeOfflineTestStatus(
  examDateIso: string,
  marksEnteredCount: number
): 'Result Declared' | 'Upcoming' | 'Marks Pending' {
  if (marksEnteredCount > 0) return 'Result Declared'
  const todayIso = new Date().toISOString().slice(0, 10)
  if (examDateIso > todayIso) return 'Upcoming'
  return 'Marks Pending'
}

export function formatDisplayDate(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(dt.getTime())) return isoDate
  const day = String(dt.getUTCDate()).padStart(2, '0')
  const month = dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
  const year = dt.getUTCFullYear()
  return `${day} ${month}, ${year}`
}
