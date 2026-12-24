import pool from '@/lib/db'

export async function ensureTeacherForgotPasswordTables() {
  await pool.query(`
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS password_hash TEXT;
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS contact VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS email VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS username VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS registration_no VARCHAR(100) DEFAULT '';
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS dob VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_teachers ADD COLUMN IF NOT EXISTS details JSONB DEFAULT '{}'::jsonb;

    CREATE TABLE IF NOT EXISTS teacher_forgot_password_otps (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      teacher_id UUID NOT NULL,
      identifier VARCHAR(255) NOT NULL,
      otp_code VARCHAR(10) NOT NULL,
      reset_token UUID,
      verified BOOLEAN DEFAULT FALSE,
      used BOOLEAN DEFAULT FALSE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_tfp_teacher ON teacher_forgot_password_otps(teacher_id);
    CREATE INDEX IF NOT EXISTS idx_tfp_reset_token ON teacher_forgot_password_otps(reset_token);
  `)
}

export async function findTeacherForForgotPassword(input: {
  username?: string
  phone?: string
  detailType?: string
  detailValue?: string
  registrationNo?: string
  dob?: string
}) {
  await ensureTeacherForgotPasswordTables()

  const rawIdentifier = (input.username || input.phone || '').trim()
  if (!rawIdentifier) return null

  const digits = rawIdentifier.replace(/\D/g, '')
  const last10 = digits.length >= 10 ? digits.slice(-10) : ''

  const detailType = (input.detailType || '').trim().toLowerCase()
  const detailValue = (input.detailValue || input.registrationNo || input.dob || '').trim()

  const params: any[] = [rawIdentifier, last10]
  const conds: string[] = [
    `(
      LOWER(COALESCE(email, '')) = LOWER($1)
      OR LOWER(COALESCE(username, '')) = LOWER($1)
      OR LOWER(COALESCE(registration_no, '')) = LOWER($1)
      OR LOWER(TRIM(COALESCE(name, ''))) = LOWER($1)
      OR ($2 <> '' AND REGEXP_REPLACE(COALESCE(contact, ''), '\\D', '', 'g') LIKE '%' || $2)
    )`,
  ]

  if (detailValue) {
    params.push(detailValue)
    const idx = params.length
    if (detailType.includes('dob') || detailType.includes('birth')) {
      conds.push(
        `(LOWER(TRIM(COALESCE(dob, ''))) = LOWER(TRIM($${idx})) OR LOWER(TRIM(COALESCE(details->>'dob', ''))) = LOWER(TRIM($${idx})))`
      )
    } else {
      conds.push(
        `(
          LOWER(COALESCE(registration_no, '')) = LOWER($${idx})
          OR LOWER(COALESCE(username, '')) = LOWER($${idx})
          OR LOWER(COALESCE(details->>'employeeId', '')) = LOWER($${idx})
          OR LOWER(COALESCE(details->>'registrationNo', '')) = LOWER($${idx})
          OR id::text = $${idx}
        )`
      )
    }
  }

  const res = await pool.query(
    `SELECT id::text AS id, name, email, contact, username, registration_no, dob, status
     FROM institute_teachers
     WHERE ${conds.join(' AND ')}
     LIMIT 1`,
    params
  )

  return res.rows[0] || null
}
