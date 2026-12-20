import pool from './db'

declare global {
  var _complaintsDbReady: Promise<void> | undefined
}

export async function ensureComplaintsTable(): Promise<void> {
  if (!globalThis._complaintsDbReady) {
    globalThis._complaintsDbReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS institute_complaints (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          institution_id VARCHAR(255) NOT NULL,
          complaint_code VARCHAR(50) NOT NULL,
          complaint_about VARCHAR(50) NOT NULL DEFAULT 'Student',
          class_name VARCHAR(100) DEFAULT '',
          section_name VARCHAR(50) DEFAULT '',
          student_id VARCHAR(255) DEFAULT '',
          student_name VARCHAR(255) DEFAULT '',
          roll_no VARCHAR(50) DEFAULT '',
          department_role VARCHAR(150) DEFAULT '',
          involved_person VARCHAR(255) DEFAULT '',
          subject VARCHAR(255) NOT NULL,
          details TEXT NOT NULL,
          attachment_name VARCHAR(255) DEFAULT '',
          attachment_url TEXT DEFAULT '',
          status VARCHAR(30) NOT NULL DEFAULT 'Open',
          resolution_notes TEXT DEFAULT '',
          reported_by VARCHAR(255) DEFAULT '',
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_inst_complaints_inst_status
          ON institute_complaints (institution_id, status);
      `)
    })().catch((err) => {
      globalThis._complaintsDbReady = undefined
      throw err
    })
  }
  await globalThis._complaintsDbReady
}
