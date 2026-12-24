import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import pool from '@/lib/db'
import { createSession, encrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

async function ensureStudentAuthColumns() {
  await pool.query(`
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS password_hash TEXT;
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS class_name VARCHAR(100) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS section_name VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS contact VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS email VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS avatar TEXT;
  `)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const identifier = String(body.email || body.admissionNo || body.username || '').trim()
    const password = String(body.password || '')

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, error: 'Email/admission no. and password are required' },
        { status: 400 }
      )
    }

    await ensureStudentAuthColumns()

    const res = await pool.query(
      `SELECT id, institution_id, admission_no, roll_no, name, email, contact, class_name, section_name, status, avatar, password_hash
       FROM institute_students
       WHERE (LOWER(email) = LOWER($1) OR LOWER(admission_no) = LOWER($1))
       LIMIT 1`,
      [identifier]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    const student = res.rows[0]

    if (student.status && student.status.toLowerCase() !== 'active' && student.status.toLowerCase() !== 'paid') {
      return NextResponse.json(
        { success: false, error: 'Student account is inactive' },
        { status: 403 }
      )
    }

    const storedHash = student.password_hash as string | null
    let isValid = false
    if (storedHash) {
      isValid = storedHash.startsWith('$2')
        ? await bcrypt.compare(password, storedHash)
        : password === storedHash
    }

    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid credentials' },
        { status: 401 }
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
