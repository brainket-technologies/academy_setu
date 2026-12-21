import pool from './db'

declare global {
  var _suggestionsDbReady: Promise<void> | undefined
}

export async function ensureSuggestionsTable(): Promise<void> {
  if (!globalThis._suggestionsDbReady) {
    globalThis._suggestionsDbReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS institute_suggestions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          institution_id VARCHAR(255) NOT NULL,
          suggestion_code VARCHAR(50) NOT NULL,
          category VARCHAR(150) NOT NULL DEFAULT 'Academic & Curriculum',
          title VARCHAR(255) NOT NULL,
          details TEXT NOT NULL,
          attachment_name VARCHAR(255) DEFAULT '',
          attachment_url TEXT DEFAULT '',
          status VARCHAR(30) NOT NULL DEFAULT 'Open',
          resolution_notes TEXT DEFAULT '',
          submitted_by VARCHAR(255) DEFAULT '',
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_inst_suggestions_inst_status
          ON institute_suggestions (institution_id, status);
      `)
    })().catch((err) => {
      globalThis._suggestionsDbReady = undefined
      throw err
    })
  }
  await globalThis._suggestionsDbReady
}
