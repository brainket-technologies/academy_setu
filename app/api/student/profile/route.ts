import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { buildFullAttachmentUrl, resolveStudentFromRequest } from '@/lib/student-homework'

async function ensureStudentProfileColumns() {
  await pool.query(`
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS profile_details JSONB DEFAULT '{}'::jsonb;
  `)
}

/**
 * GET /api/student/profile
 * Student Profile Details:
 *   - Header & Badges (name, rollNo, classId, sectionId, studentType, gender, category, rteStudent, avatar)
 *   - Attendance Details (percentage, presentCount, absentCount, badgeLabel)
 *   - Admission Details (academicYear, admissionNo, admissionDate, classId, sectionId, medium, stream, house)
 *   - Student Details (mobileNo, email, dob, bloodGroup, nationality, religion, category)
 *   - Parents Details (fatherName, fatherMobile, motherName, motherMobile, guardianName, guardianMobile)
 *   - Address Details (country, state, district, pincode, address)
 *   - Documents (Transfer Certificate, etc. with full URL)
 */
export async function GET(req: NextRequest) {
  try {
    await ensureStudentProfileColumns()

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const origin = new URL(req.url).origin
    const nowYear = new Date().getFullYear()
    const defaultSession = `${nowYear}-${String((nowYear + 1) % 100).padStart(2, '0')}`

    const [stRes, attRes, instRes] = await Promise.all([
      pool.query(
        `SELECT
           COALESCE(contact, '') AS contact,
           COALESCE(email, '') AS email,
           COALESCE(dob, '') AS dob,
           COALESCE(avatar, '') AS avatar,
           COALESCE(student_type, 'Old') AS student_type,
           COALESCE(gender, '') AS gender,
           COALESCE(category, '') AS category,
           COALESCE(rte_student, 'NO') AS rte_student,
           COALESCE(profile_details, '{}'::jsonb) AS profile_details,
           created_at
         FROM institute_students
         WHERE id::text = $1
         LIMIT 1`,
        [student.id]
      ),
      pool.query(
        `SELECT
           COUNT(CASE WHEN LOWER(COALESCE(status, '')) IN ('present', 'p', 'late', 'half day', 'half-day') THEN 1 END)::int AS present_count,
           COUNT(CASE WHEN LOWER(COALESCE(status, '')) IN ('absent', 'a') THEN 1 END)::int AS absent_count
         FROM institute_attendance
         WHERE institution_id::text = $1
           AND (
             student_id::text = $2
             OR ($3 <> '' AND admission_no = $3)
             OR LOWER(TRIM(student_name)) = LOWER(TRIM($4))
           )`,
        [student.institution_id, student.id, student.admission_no || '', student.name]
      ).catch(() => ({ rows: [{ present_count: 0, absent_count: 0 }] })),
      pool.query(
        `SELECT COALESCE(state, '') AS state, COALESCE(district, '') AS district
         FROM institutions
         WHERE id::text = $1
         LIMIT 1`,
        [student.institution_id]
      ).catch(() => ({ rows: [{}] })),
    ])

    const row = stRes.rows[0] || {}
    const extra: Record<string, any> =
      row.profile_details && typeof row.profile_details === 'object' ? row.profile_details : {}
    const inst = instRes.rows[0] || {}

    const presentCount = Number(attRes.rows[0]?.present_count ?? 0)
    const absentCount = Number(attRes.rows[0]?.absent_count ?? 0)
    const totalMarked = presentCount + absentCount
    const attendancePercentage =
      totalMarked > 0 ? Number(((presentCount / totalMarked) * 100).toFixed(1)) : 0
    const attendanceBadge =
      attendancePercentage >= 90
        ? 'Excellent Student'
        : attendancePercentage >= 75
          ? 'Good Attendance'
          : totalMarked === 0
            ? 'No Attendance Marked'
            : 'Needs Improvement'

    const admissionDate =
      extra.admissionDate ||
      (row.created_at ? new Date(row.created_at).toISOString().slice(0, 10) : '')

    const rawDocs = Array.isArray(extra.documents) ? extra.documents : []
    const documents = rawDocs.map((doc: any, idx: number) => {
      const rawUrl = doc.fileUrl || doc.url || ''
      const fullUrl = rawUrl ? buildFullAttachmentUrl(rawUrl, origin) : null
      return {
        id: doc.id || `doc-${idx + 1}`,
        title: doc.title || 'Document',
        documentType: doc.documentType || doc.title || 'Document',
        fileName: doc.fileName || (rawUrl ? String(rawUrl).split('/').pop() : ''),
        fileUrl: fullUrl,
        uploadedAt: doc.uploadedAt || null,
      }
    })

    const avatarUrl = row.avatar ? buildFullAttachmentUrl(row.avatar, origin) : null

    const profile = {
      id: student.id,
      studentId: student.id,
      institutionId: student.institution_id,
      classId: student.class_id,
      sectionId: student.section_id,
      name: student.name,
      avatar: avatarUrl,
      rollNo: student.roll_no || '',
      className: student.class_name || '',
      sectionName: student.section_name || '',
      studentType: row.student_type || 'Old',
      gender: row.gender || '',
      category: row.category || '',
      rteStudent: row.rte_student || 'NO',
      attendanceDetails: {
        percentage: attendancePercentage,
        presentCount,
        absentCount,
        totalMarked,
        badgeLabel: attendanceBadge,
      },
      admissionDetails: {
        academicYear: extra.academicYear || defaultSession,
        admissionNo: student.admission_no || '',
        admissionDate,
        classId: student.class_id,
        sectionId: student.section_id,
        className: student.class_name || '',
        sectionName: student.section_name || '',
        medium: extra.medium || 'English',
        stream: extra.stream || '',
        house: extra.house || '',
      },
      studentDetails: {
        mobileNo: row.contact || '',
        email: row.email || '',
        dob: row.dob || '',
        bloodGroup: extra.bloodGroup || '',
        nationality: extra.nationality || 'Indian',
        religion: extra.religion || '',
        category: row.category || '',
      },
      parentsDetails: {
        fatherName: extra.fatherName || '',
        fatherMobile: extra.fatherMobile || row.contact || '',
        motherName: extra.motherName || '',
        motherMobile: extra.motherMobile || '',
        guardianName: extra.guardianName || '',
        guardianMobile: extra.guardianMobile || '',
      },
      addressDetails: {
        country: extra.country || 'India',
        state: extra.state || inst.state || '',
        district: extra.district || inst.district || '',
        pincode: extra.pincode || '',
        address: extra.address || '',
      },
      documents,
    }

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        institutionId: student.institution_id,
      },
      data: profile,
      profile,
    })
  } catch (err: any) {
    console.error('GET /api/student/profile error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student profile' }, { status: 500 })
  }
}
