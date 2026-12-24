import pool from '@/lib/db'

export async function ensureStudentForgotPasswordTables() {
  await pool.query(`
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS password_hash TEXT;
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS contact VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS email VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS registration_no VARCHAR(100) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS dob VARCHAR(50) DEFAULT '';

    CREATE TABLE IF NOT EXISTS student_forgot_password_otps (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      student_id UUID NOT NULL,
      identifier VARCHAR(255) NOT NULL,
      otp_code VARCHAR(10) NOT NULL,
      reset_token UUID,
      verified BOOLEAN DEFAULT FALSE,
      used BOOLEAN DEFAULT FALSE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_sfp_student ON student_forgot_password_otps(student_id);
    CREATE INDEX IF NOT EXISTS idx_sfp_reset_token ON student_forgot_password_otps(reset_token);
  `)
}

export async function findStudentForForgotPassword(input: {
  username?: string
  phone?: string
  detailType?: string
  detailValue?: string
  admissionNo?: string
  registrationNo?: string
  dob?: string
}) {
  await ensureStudentForgotPasswordTables()

  const rawIdentifier = (input.username || input.phone || '').trim()
  if (!rawIdentifier) return null

  const digits = rawIdentifier.replace(/\D/g, '')
  const last10 = digits.length >= 10 ? digits.slice(-10) : ''

  const detailType = (input.detailType || '').trim().toLowerCase()
  const detailValue = (input.detailValue || input.admissionNo || input.registrationNo || input.dob || '').trim()

  const params: any[] = [rawIdentifier, last10]
  const conds: string[] = [
    `(
      LOWER(COALESCE(email, '')) = LOWER($1)
      OR LOWER(COALESCE(admission_no, '')) = LOWER($1)
      OR LOWER(COALESCE(registration_no, '')) = LOWER($1)
      OR LOWER(TRIM(COALESCE(name, ''))) = LOWER($1)
      OR ($2 <> '' AND REGEXP_REPLACE(COALESCE(contact, ''), '\\D', '', 'g') LIKE '%' || $2)
    )`,
  ]

  if (detailValue) {
    params.push(detailValue)
    const idx = params.length
    if (detailType.includes('dob') || detailType.includes('birth')) {
      conds.push(`LOWER(TRIM(COALESCE(dob, ''))) = LOWER(TRIM($${idx}))`)
    } else if (detailType.includes('reg')) {
      conds.push(`(LOWER(COALESCE(registration_no, '')) = LOWER($${idx}) OR LOWER(COALESCE(admission_no, '')) = LOWER($${idx}))`)
    } else {
      conds.push(
        `(LOWER(COALESCE(admission_no, '')) = LOWER($${idx}) OR LOWER(COALESCE(registration_no, '')) = LOWER($${idx}) OR LOWER(COALESCE(roll_no::text, '')) = LOWER($${idx}))`
      )
    }
  }

  const res = await pool.query(
    `SELECT id::text AS id, name, email, contact, admission_no, registration_no, dob, status
     FROM institute_students
     WHERE ${conds.join(' AND ')}
     LIMIT 1`,
    params
  )

  return res.rows[0] || null
}
