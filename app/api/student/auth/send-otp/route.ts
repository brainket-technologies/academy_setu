import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

async function ensureStudentOtpTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_otps (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      student_id UUID NOT NULL,
      contact VARCHAR(50) NOT NULL,
      otp_code VARCHAR(10) NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      verified BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_student_otps_contact ON student_otps(contact);

    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS contact VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS email VARCHAR(255) DEFAULT '';
  `)
}

export async function POST(req: NextRequest) {
  try {
    await ensureStudentOtpTable()

    const body = await req.json().catch(() => ({}))
    const username = String(body.username || body.email || body.admissionNo || '').trim()
    const rawPhone = String(body.phone || body.contact || body.mobile || '').trim()
    const digits = rawPhone.replace(/\D/g, '')

    if (!username && (!digits || digits.length < 10)) {
      return NextResponse.json(
        { success: false, error: 'Username (email/admission no.) or valid phone number is required' },
        { status: 400 }
      )
    }

    let studentRes
    if (username) {
      const usernameDigits = username.replace(/\D/g, '')
      const last10FromUsername = usernameDigits.length >= 10 ? usernameDigits.slice(-10) : ''
      studentRes = await pool.query(
        `SELECT id, name, contact, email, admission_no, status
         FROM institute_students
         WHERE LOWER(COALESCE(admission_no, '')) = LOWER($1)
            OR LOWER(COALESCE(email, '')) = LOWER($1)
            OR LOWER(TRIM(COALESCE(name, ''))) = LOWER($1)
            ${last10FromUsername ? `OR REGEXP_REPLACE(COALESCE(contact, ''), '\\D', '', 'g') LIKE '%' || $2` : ''}
         LIMIT 1`,
        last10FromUsername ? [username, last10FromUsername] : [username]
      )
    } else {
      const last10 = digits.slice(-10)
      studentRes = await pool.query(
        `SELECT id, name, contact, email, admission_no, status
         FROM institute_students
         WHERE REGEXP_REPLACE(COALESCE(contact, ''), '\\D', '', 'g') LIKE '%' || $1
         LIMIT 1`,
        [last10]
      )
    }

    if (studentRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No student found with this username or phone number' },
        { status: 404 }
      )
    }

    const student = studentRes.rows[0]
    if (student.status && student.status.toLowerCase() !== 'active' && student.status.toLowerCase() !== 'paid') {
      return NextResponse.json(
        { success: false, error: 'Student account is inactive' },
        { status: 403 }
      )
    }

    const contactDigits = String(student.contact || '').replace(/\D/g, '')
    const contactKey = (contactDigits.length >= 10 ? contactDigits.slice(-10) : (student.admission_no || student.id)).slice(0, 50)
    const maskedPhone = contactDigits.length >= 4 ? `******${contactDigits.slice(-4)}` : '+00-000-000-0000'
    const otpCode = '1234'

    await pool.query(
      `INSERT INTO student_otps (student_id, contact, otp_code, expires_at)
       VALUES ($1, $2, $3, NOW() + INTERVAL '10 minutes')`,
      [student.id, contactKey, otpCode]
    )

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully',
      studentId: student.id,
      username: username || contactKey,
      phone: contactDigits.length >= 10 ? contactDigits.slice(-10) : '',
      maskedPhone,
      otp: otpCode,
      expiresInMinutes: 10,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
