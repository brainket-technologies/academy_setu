import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { createSession, encrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

export async function POST(req: NextRequest) {
  try {
    await pool.query(`
      ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS class_name VARCHAR(100) DEFAULT '';
      ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS section_name VARCHAR(50) DEFAULT '';
      ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS contact VARCHAR(50) DEFAULT '';
      ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS email VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS avatar TEXT;
    `)

    const body = await req.json().catch(() => ({}))
    const username = String(body.username || body.email || body.admissionNo || '').trim()
    const rawPhone = String(body.phone || body.contact || body.mobile || '').trim()
    const otp = String(body.otp || '').trim()
    const digits = rawPhone.replace(/\D/g, '')

    if ((!username && (!digits || digits.length < 10)) || !otp) {
      return NextResponse.json(
        { success: false, error: 'Username (or phone number) and OTP are required' },
        { status: 400 }
      )
    }

    let otpRes
    if (username) {
      const usernameDigits = username.replace(/\D/g, '')
      const last10FromUsername = usernameDigits.length >= 10 ? usernameDigits.slice(-10) : ''
      otpRes = await pool.query(
        `SELECT o.id, o.student_id
         FROM student_otps o
         JOIN institute_students s ON s.id = o.student_id
         WHERE (
           LOWER(COALESCE(s.admission_no, '')) = LOWER($1)
           OR LOWER(COALESCE(s.email, '')) = LOWER($1)
           OR LOWER(TRIM(COALESCE(s.name, ''))) = LOWER($1)
           ${last10FromUsername ? `OR REGEXP_REPLACE(COALESCE(s.contact, ''), '\\D', '', 'g') LIKE '%' || $3` : ''}
         )
           AND o.otp_code = $2
           AND o.verified = FALSE
           AND o.expires_at > NOW()
         ORDER BY o.created_at DESC
         LIMIT 1`,
        last10FromUsername ? [username, otp, last10FromUsername] : [username, otp]
      )
    } else {
      const last10 = digits.slice(-10)
      otpRes = await pool.query(
        `SELECT id, student_id
         FROM student_otps
         WHERE contact = $1
           AND otp_code = $2
           AND verified = FALSE
           AND expires_at > NOW()
         ORDER BY created_at DESC
         LIMIT 1`,
        [last10, otp]
      )
    }

    if (otpRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired OTP' },
        { status: 401 }
      )
    }

    const otpRecord = otpRes.rows[0]

    await pool.query(
      `UPDATE student_otps SET verified = TRUE WHERE id = $1`,
      [otpRecord.id]
    )

    const studentRes = await pool.query(
      `SELECT id, institution_id, admission_no, roll_no, name, email, contact, class_name, section_name, status, avatar
       FROM institute_students
       WHERE id = $1
       LIMIT 1`,
      [otpRecord.student_id]
    )

    if (studentRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Student not found' },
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

    const sessionPayload = {
      userId: student.id,
      role: 'student',
      name: student.name,
      email: student.email || '',
    }

    const token = await encrypt({
      ...sessionPayload,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    })

    await createSession(sessionPayload, 'student_session')

    const resolvedCS = await resolveClassAndSection(student.institution_id, {
      className: student.class_name,
      sectionName: student.section_name,
    })

    return NextResponse.json({
      success: true,
      token,
      student: {
        id: student.id,
        studentId: student.id,
        institutionId: student.institution_id,
        admissionNo: student.admission_no,
        rollNo: student.roll_no,
        name: student.name,
        email: student.email,
        contact: student.contact,
        classId: resolvedCS.classId,
        sectionId: resolvedCS.sectionId,
        avatar: student.avatar || null,
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
