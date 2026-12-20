import pool from './db'

declare global {
  var _feedbackDbReady: Promise<void> | undefined
}

export async function ensureFeedbackTable(): Promise<void> {
  if (!globalThis._feedbackDbReady) {
    globalThis._feedbackDbReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS institute_feedbacks (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          institution_id VARCHAR(255) NOT NULL,
          feedback_code VARCHAR(50) NOT NULL,
          feedback_about VARCHAR(60) NOT NULL DEFAULT 'Organization / Facility',
          employee_role VARCHAR(100) DEFAULT '',
          staff_id VARCHAR(255) DEFAULT '',
          staff_name VARCHAR(255) DEFAULT '',
          department_area VARCHAR(150) DEFAULT '',
          subject VARCHAR(255) NOT NULL,
          details TEXT NOT NULL,
          rating INT NOT NULL DEFAULT 5,
          attachment_name VARCHAR(255) DEFAULT '',
          attachment_url TEXT DEFAULT '',
          status VARCHAR(30) NOT NULL DEFAULT 'Open',
          resolution_notes TEXT DEFAULT '',
          submitted_by VARCHAR(255) DEFAULT '',
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_inst_feedback_inst_status
          ON institute_feedbacks (institution_id, status);
      `)
    })().catch((err) => {
      globalThis._feedbackDbReady = undefined
      throw err
    })
  }
  await globalThis._feedbackDbReady
}
