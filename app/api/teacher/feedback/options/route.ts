import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveTeacherInstitutionId } from '@/lib/teacher-marksheet'

const EMPLOYEE_ROLES = [
  'Teacher',
  'Principal',
  'Vice Principal',
  'Admin Staff',
  'Librarian',
  'Accountant',
  'Lab Assistant',
]

const FACILITY_AREAS = [
  'Classroom Infrastructure',
  'Library & Reference',
  'Science / Computer Labs',
  'Staff Room & Amenities',
  'Sports & Grounds',
  'Transport & Logistics',
]

export async function GET(req: NextRequest) {
  try {
    const { institutionId } = await resolveTeacherInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const roleFilter = (req.nextUrl.searchParams.get('role') || '').trim().toLowerCase()

    const tRes = await pool.query(
      `SELECT
        id::text AS "staffId",
        COALESCE(name, '') AS name,
        COALESCE(subjects_taught::text, '') AS "subjectsTaught"
       FROM institute_teachers
       WHERE institution_id::text = $1
       ORDER BY name ASC`,
      [institutionId]
    ).catch(() => ({ rows: [] as any[] }))

    let staffMembers = tRes.rows.map(t => {
      const sub = String(t.subjectsTaught || '').replace(/[\[\]"]/g, '').trim()
      return {
        staffId: t.staffId,
        name: t.name,
        role: 'Teacher',
        subjectsTaught: sub,
        displayLabel: sub ? `${t.name} (${sub})` : t.name,
      }
    })

    if (roleFilter && roleFilter !== 'all') {
      staffMembers = staffMembers.filter(s => s.role.toLowerCase() === roleFilter)
    }

    return NextResponse.json({
      success: true,
      feedbackAboutOptions: ['Staff Member', 'Organization / Facility'],
      employeeRoles: EMPLOYEE_ROLES,
      staffMembers,
      facilityAreas: FACILITY_AREAS,
      ratingLabels: {
        1: 'Poor',
        2: 'Fair',
        3: 'Good',
        4: 'Very Good',
        5: 'Excellent',
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
