import pool from '@/lib/db'

export async function ensureOtherFeedbackTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_other_feedbacks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      user_type VARCHAR(30) NOT NULL DEFAULT 'student', -- 'teacher' | 'student'
      user_id VARCHAR(255) NOT NULL DEFAULT '',
      user_name VARCHAR(255) NOT NULL DEFAULT '',
      title VARCHAR(255) NOT NULL,
      description TEXT DEFAULT '',
      category VARCHAR(150) DEFAULT '',
      priority VARCHAR(50) DEFAULT 'Normal',
      attachment_name VARCHAR(255) DEFAULT '',
      attachment_url TEXT DEFAULT '',
      status VARCHAR(50) NOT NULL DEFAULT 'In Review', -- 'In Review' | 'Resolved'
      reply_count INT NOT NULL DEFAULT 0,
      replies JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE institute_other_feedbacks ADD COLUMN IF NOT EXISTS category VARCHAR(150) DEFAULT '';
    ALTER TABLE institute_other_feedbacks ADD COLUMN IF NOT EXISTS priority VARCHAR(50) DEFAULT 'Normal';
    ALTER TABLE institute_other_feedbacks ADD COLUMN IF NOT EXISTS attachment_name VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_other_feedbacks ADD COLUMN IF NOT EXISTS attachment_url TEXT DEFAULT '';
    CREATE INDEX IF NOT EXISTS idx_iof_inst_user ON institute_other_feedbacks(institution_id, user_type, user_id);
  `)
}

export function mapOtherFeedbackRow(row: any) {
  const replies = Array.isArray(row.replies) ? row.replies : []
  return {
    id: row.id,
    institutionId: row.institution_id,
    userType: row.user_type,
    userId: row.user_id,
    userName: row.user_name,
    title: row.title,
    subject: row.title,
    description: row.description || '',
    category: row.category || '',
    concernCategory: row.category || '',
    priority: row.priority || 'Normal',
    priorityLevel: row.priority || 'Normal',
    attachmentName: row.attachment_name || '',
    attachmentUrl: row.attachment_url || '',
    status: row.status || 'In Review',
    replyCount: Number(row.reply_count ?? replies.length ?? 0),
    replies,
    date: row.created_date || '',
    createdDate: row.created_date || '',
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  }
}
