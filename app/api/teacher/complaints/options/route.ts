import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveClassAndSection } from '@/lib/class-section-resolver'
import { resolveTeacherInstitutionId } from '@/lib/teacher-marksheet'

const DEPARTMENT_ROLES = [
  'Maintenance Staff',
  'IT & Multimedia Support',
  'Teacher',
  'Estate Maintenance Staff',
  'Transport Staff',
  'Administration',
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

    const sp = req.nextUrl.searchParams
    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })

    const stuParams: any[] = [institutionId]
    const stuConds: string[] = ['institution_id::text = $1']
    if (resolvedCS.className && resolvedCS.className.toLowerCase() !== 'all classes') {
      stuParams.push(resolvedCS.className)
      stuConds.push(`LOWER(TRIM(COALESCE(class_name, ''))) = LOWER(TRIM($${stuParams.length}))`)
    }
    if (resolvedCS.sectionName && resolvedCS.sectionName.toLowerCase() !== 'all sections') {
      stuParams.push(resolvedCS.sectionName)
      stuConds.push(`LOWER(TRIM(COALESCE(NULLIF(section_name, ''), 'A'))) = LOWER(TRIM($${stuParams.length}))`)
    }

    const [classRes, stuRes, staffRes] = await Promise.all([
      pool.query(
        `SELECT DISTINCT
          c.id::text AS "classId",
          sec.id::text AS "sectionId",
          COALESCE(s.class_name, '') AS "className",
          COALESCE(NULLIF(s.section_name, ''), 'A') AS "sectionName"
         FROM institute_students s
         LEFT JOIN institute_classes c
           ON c.institution_id = s.institution_id::text
          AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
         LEFT JOIN institute_sections sec
           ON sec.institution_id = s.institution_id::text
          AND sec.class_id = c.id
          AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
         WHERE s.institution_id::text = $1 AND COALESCE(s.class_name, '') <> ''
         ORDER BY "className" ASC, "sectionName" ASC`,
        [institutionId]
      ),
      pool.query(
        `SELECT
          id::text AS "studentId",
          COALESCE(name, '') AS name,
          COALESCE(roll_no::text, '') AS "rollNo",
          COALESCE(class_name, '') AS "className",
          COALESCE(NULLIF(section_name, ''), 'A') AS "sectionName"
         FROM institute_students
         WHERE ${stuConds.join(' AND ')}
         ORDER BY NULLIF(regexp_replace(COALESCE(roll_no::text, ''), '[^0-9]', '', 'g'), '')::int NULLS LAST, name ASC`,
        stuParams
      ),
      pool.query(
        `SELECT id::text AS "staffId", COALESCE(name, '') AS name
         FROM institute_teachers
         WHERE institution_id::text = $1
         ORDER BY name ASC`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
    ])

    const students = stuRes.rows.map(s => ({
      ...s,
      displayLabel: s.rollNo ? `${s.name} (Roll #${s.rollNo})` : s.name,
    }))

    const staffMembers = staffRes.rows.map(t => ({
      staffId: t.staffId,
      name: t.name,
      role: 'Teacher',
      displayLabel: `${t.name} (Teacher)`,
    }))

    return NextResponse.json({
      success: true,
      complaintAboutOptions: ['Student', 'Staff / Facility'],
      classes: classRes.rows,
      students,
      departmentRoles: DEPARTMENT_ROLES,
      staffMembers,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
