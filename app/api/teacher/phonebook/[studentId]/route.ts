import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function resolveInstitutionId(req: NextRequest): Promise<string> {
  const qInst = req.nextUrl.searchParams.get('institutionId')
  if (qInst) return qInst

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      const tRes = await pool.query(
        `SELECT institution_id FROM institute_teachers WHERE id = $1 LIMIT 1`,
        [payload.userId]
      )
      if (tRes.rows.length > 0) return tRes.rows[0].institution_id
    }
  }
  return ''
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ studentId: string }> }
) {
  try {
    const { studentId } = await context.params
    const qStudentId = req.nextUrl.searchParams.get('studentId')?.trim() || ''
    const targetStudentId =
      studentId && studentId !== 'student-uuid' ? studentId : (qStudentId || studentId)
    const institutionId = await resolveInstitutionId(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `SELECT
        s.id,
        s.id::text as "studentId",
        COALESCE(s.name, '') as name,
        s.roll_no as "rollNo",
        s.admission_no as "admissionNo",
        c.id::text as "classId",
        sec.id::text as "sectionId",
        COALESCE(s.class_name, '') as "className",
        COALESCE(s.section_name, 'A') as "sectionName",
        COALESCE(s.contact, '') as "primaryMobile",
        COALESCE(s.email, '') as email,
        s.avatar
       FROM institute_students s
       LEFT JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = s.institution_id::text
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
       WHERE s.id::text = $1 AND s.institution_id::text = $2
       LIMIT 1`,
      [targetStudentId, institutionId]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Student not found for this institution' },
        { status: 404 }
      )
    }

    const s = res.rows[0]

    return NextResponse.json({
      success: true,
      data: {
        id: s.id,
        studentId: s.studentId,
        classId: s.classId || null,
        sectionId: s.sectionId || null,
        name: s.name,
        rollNo: s.rollNo,
        admissionNo: s.admissionNo,
        className: s.className,
        sectionName: s.sectionName,
        avatar: s.avatar || null,
        contacts: {
          fatherName: '',
          fatherMobile: s.primaryMobile,
          motherName: '',
          motherMobile: '',
          primaryMobile: s.primaryMobile,
        },
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
