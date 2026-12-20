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
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const institutionId = await resolveInstitutionId(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        COALESCE(NULLIF(name, ''), TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')))) as name,
        roll_no as "rollNo",
        admission_no as "admissionNo",
        COALESCE(class_name, '') as "className",
        COALESCE(section_name, '') as "sectionName",
        COALESCE(gender, '') as gender,
        COALESCE(contact, '') as contact,
        COALESCE(email, '') as email,
        avatar,
        status,
        details,
        created_at as "createdAt"
       FROM institute_students
       WHERE id = $1 AND institution_id = $2
       LIMIT 1`,
      [id, institutionId]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Student not found for this institution' },
        { status: 404 }
      )
    }

    const s = res.rows[0]
    const d = (s.details || {}) as Record<string, any>

    return NextResponse.json({
      success: true,
      data: {
        id: s.id,
        institutionId: s.institutionId,
        name: s.name,
        rollNo: s.rollNo,
        avatar: s.avatar || null,
        type: d.studentType || d.type || 'New',
        gender: s.gender,
        category: d.category || '',
        rte: d.rte || 'NO',
        admission: {
          academicYear: d.academicYear || '2025-26',
          admissionNo: s.admissionNo,
          admissionDate: d.admissionDate || (s.createdAt ? new Date(s.createdAt).toISOString().split('T')[0] : ''),
          className: s.className,
          sectionName: s.sectionName,
          medium: d.medium || 'English',
          stream: d.stream || '',
          house: d.house || '',
        },
        student: {
          dob: d.dob || '',
          bloodGroup: d.bloodGroup || '',
          religion: d.religion || '',
          caste: d.caste || '',
          email: s.email,
          contact: s.contact,
          aadhaarNo: d.aadhaarNo || '',
        },
        parents: {
          fatherName: d.fatherName || d.father_name || '',
          fatherMobile: d.fatherMobile || d.father_mobile || s.contact,
          fatherOccupation: d.fatherOccupation || '',
          motherName: d.motherName || d.mother_name || '',
          motherMobile: d.motherMobile || d.mother_mobile || '',
          guardianName: d.guardianName || '',
          guardianMobile: d.guardianMobile || '',
        },
        address: {
          presentAddress: d.presentAddress || d.address || '',
          permanentAddress: d.permanentAddress || d.address || '',
          city: d.city || '',
          state: d.state || '',
          pincode: d.pincode || '',
        },
        previousSchool: {
          schoolName: d.previousSchoolName || '',
          lastClass: d.previousClass || '',
          tcNo: d.tcNo || '',
          remarks: d.remarks || '',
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
