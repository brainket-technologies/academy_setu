import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'

/**
 * GET /api/student/school
 * Student School Details (Student profile badges + full School Information from institutions)
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - institutionId (optional)
 */
export async function GET(req: NextRequest) {
  try {
    await pool.query(`
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS phone_no VARCHAR(50) DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS whatsapp_no VARCHAR(50) DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS affiliated_to VARCHAR(100) DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS affiliation_code VARCHAR(100) DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS contact_person VARCHAR(255) DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS email_id VARCHAR(255) DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS mobile_no VARCHAR(50) DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS address TEXT DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS pincode VARCHAR(20) DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS district VARCHAR(100) DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS state VARCHAR(100) DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS principal_name VARCHAR(255) DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS director_name VARCHAR(255) DEFAULT '';
      ALTER TABLE institutions ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active';
      ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS gender VARCHAR(50) DEFAULT '';
      ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS student_type VARCHAR(50) DEFAULT 'Old';
      ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT '';
      ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS rte_student VARCHAR(20) DEFAULT 'NO';
    `)

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student

    const [stRes, instRes] = await Promise.all([
      pool.query(
        `SELECT
           COALESCE(avatar, '') AS avatar,
           COALESCE(gender, '') AS gender,
           COALESCE(student_type, 'Old') AS student_type,
           COALESCE(category, '') AS category,
           COALESCE(rte_student, 'NO') AS rte_student
         FROM institute_students
         WHERE id::text = $1
         LIMIT 1`,
        [student.id]
      ),
      pool.query(
        `SELECT
           id::text AS id,
           COALESCE(name, '') AS name,
           COALESCE(code, '') AS code,
           COALESCE(affiliated_to, '') AS affiliated_to,
           COALESCE(affiliation_code, '') AS affiliation_code,
           COALESCE(contact_person, '') AS contact_person,
           COALESCE(email_id, '') AS email_id,
           COALESCE(phone_no, '') AS phone_no,
           COALESCE(mobile_no, '') AS mobile_no,
           COALESCE(whatsapp_no, '') AS whatsapp_no,
           COALESCE(address, '') AS address,
           COALESCE(pincode, '') AS pincode,
           COALESCE(district, '') AS district,
           COALESCE(state, '') AS state,
           COALESCE(principal_name, '') AS principal_name,
           COALESCE(director_name, '') AS director_name,
           COALESCE(status, 'Active') AS status
         FROM institutions
         WHERE id::text = $1
         LIMIT 1`,
        [student.institution_id]
      ),
    ])

    const stExtra = stRes.rows[0] || {}
    const inst = instRes.rows[0]

    if (!inst) {
      return NextResponse.json({ error: 'School / Institution not found' }, { status: 404 })
    }

    const schoolInfo = {
      id: inst.id,
      name: inst.name,
      affiliatedTo: inst.affiliated_to,
      schoolCode: inst.code,
      affiliationCode: inst.affiliation_code,
      contactPerson: inst.contact_person,
      email: inst.email_id,
      phoneNo: inst.phone_no || inst.mobile_no,
      mobileNo: inst.mobile_no,
      whatsappNo: inst.whatsapp_no || inst.mobile_no,
      address: inst.address,
      pincode: inst.pincode,
      city: inst.district,
      state: inst.state,
      country: 'India',
      principalName: inst.principal_name,
      directorName: inst.director_name,
      status: inst.status,
    }

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        rollNo: student.roll_no || '',
        admissionNo: student.admission_no || '',
        classId: student.class_id,
        sectionId: student.section_id,
        className: student.class_name || '',
        sectionName: student.section_name || '',
        avatar: stExtra.avatar || null,
        studentType: stExtra.student_type || 'Old',
        gender: stExtra.gender || '',
        category: stExtra.category || '',
        rteStudent: stExtra.rte_student || 'NO',
      },
      data: schoolInfo,
      school: schoolInfo,
    })
  } catch (err: any) {
    console.error('GET /api/student/school error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load school details' }, { status: 500 })
  }
}
