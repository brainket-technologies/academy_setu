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
        COALESCE(NULLIF(name, ''), TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')))) as name,
        roll_no as "rollNo",
        admission_no as "admissionNo",
        COALESCE(class_name, '') as "className",
        COALESCE(section_name, 'A') as "sectionName",
        COALESCE(contact, '') as "primaryMobile",
        COALESCE(email, '') as email,
        avatar
       FROM institute_students
       WHERE id::text = $1 AND institution_id::text = $2
       LIMIT 1`,
      [studentId, institutionId]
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
