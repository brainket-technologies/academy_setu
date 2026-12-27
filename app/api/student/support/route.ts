import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { buildFullAttachmentUrl, resolveStudentFromRequest } from '@/lib/student-homework'

/**
 * GET /api/student/support
 * Student Help & Support — Contact Support details from the student's institution
 */
export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const origin = new URL(req.url).origin

    await pool.query(`ALTER TABLE institutions ADD COLUMN IF NOT EXISTS website VARCHAR(255) DEFAULT ''`).catch(() => {})

    const [stRes, instRes] = await Promise.all([
      pool.query(
        `SELECT
           COALESCE(avatar, '') AS avatar,
           COALESCE(student_type, 'Old') AS student_type,
           COALESCE(gender, '') AS gender,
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
           COALESCE(contact_person, '') AS contact_person,
           COALESCE(email_id, '') AS email_id,
           COALESCE(phone_no, '') AS phone_no,
           COALESCE(mobile_no, '') AS mobile_no,
           COALESCE(whatsapp_no, '') AS whatsapp_no,
           COALESCE(website, '') AS website,
           COALESCE(address, '') AS address,
           COALESCE(pincode, '') AS pincode,
           COALESCE(district, '') AS district,
           COALESCE(state, '') AS state
         FROM institutions
         WHERE id::text = $1
         LIMIT 1`,
        [student.institution_id]
      ),
    ])

    const stExtra = stRes.rows[0] || {}
    const inst = instRes.rows[0]

    if (!inst) {
      return NextResponse.json({ error: 'Institution support details not found' }, { status: 404 })
    }

    const contactSupport = {
      institutionId: inst.id,
      schoolName: inst.name,
      contactPerson: inst.contact_person || '',
      email: inst.email_id || '',
      phoneNo: inst.phone_no || inst.mobile_no || '',
      mobileNo: inst.mobile_no || inst.phone_no || '',
      whatsappNo: inst.whatsapp_no || inst.mobile_no || '',
      website: inst.website || 'academysetu.com',
      address: inst.address || '',
      pincode: inst.pincode || '',
      city: inst.district || '',
      state: inst.state || '',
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
        avatar: stExtra.avatar ? buildFullAttachmentUrl(stExtra.avatar, origin) : null,
        studentType: stExtra.student_type || 'Old',
        gender: stExtra.gender || '',
        category: stExtra.category || '',
        rteStudent: stExtra.rte_student || 'NO',
      },
      data: contactSupport,
      support: contactSupport,
    })
  } catch (err: any) {
    console.error('GET /api/student/support error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load contact support details' }, { status: 500 })
  }
}
