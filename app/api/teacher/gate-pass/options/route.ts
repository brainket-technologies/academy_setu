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

export async function GET(req: NextRequest) {
  try {
    const institutionId = await resolveInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId query param (or Teacher Bearer token) is required' },
        { status: 400 }
      )
    }

    const stuRes = await pool.query(
      `SELECT DISTINCT
        c.id::text as "classId",
        sec.id::text as "sectionId",
        COALESCE(s.class_name, '') as "className",
        COALESCE(s.section_name, 'A') as "sectionName"
       FROM institute_students s
       LEFT JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = s.institution_id::text
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
       WHERE s.institution_id = $1 AND COALESCE(s.class_name, '') <> ''
       ORDER BY "className" ASC, "sectionName" ASC`,
      [institutionId]
    ).catch(() => ({ rows: [] as any[] }))

    const classMap = new Map<string, { classId: string | null; className: string; sections: Array<{ sectionId: string | null; label: string }> }>()
    for (const r of stuRes.rows) {
      if (!classMap.has(r.className)) {
        classMap.set(r.className, { classId: r.classId || null, className: r.className, sections: [] })
      }
      const entry = classMap.get(r.className)!
      if (!entry.sections.some(s => s.label === r.sectionName)) {
        entry.sections.push({ sectionId: r.sectionId || null, label: r.sectionName })
      }
    }

    const classes = Array.from(classMap.values())

    return NextResponse.json({
      success: true,
      passTypes: [
        { value: 'one-time', label: 'One Time Gate Pass' },
        { value: 'permanent', label: 'Permanent Gate Pass' },
      ],
      userTypes: [
        { value: 'Student', label: "Student's Relative" },
        { value: 'Visitor', label: 'Visitor' },
      ],
      classes,
      relations: ['Father', 'Mother', 'Brother', 'Sister', 'Uncle', 'Aunt', 'Grandparent', 'Guardian', 'Driver'],
      entryGates: ['Gate 1', 'Gate 2', 'Gate 3', 'Main Gate'],
      exitGates: ['Gate 1', 'Gate 2', 'Gate 3', 'Main Gate'],
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
