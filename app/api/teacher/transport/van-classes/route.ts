import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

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
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const vehicleNo = (req.nextUrl.searchParams.get('vehicleNo') || '').trim()
    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: req.nextUrl.searchParams.get('classId'),
      sectionId: req.nextUrl.searchParams.get('sectionId'),
      className: req.nextUrl.searchParams.get('className'),
      sectionName: req.nextUrl.searchParams.get('sectionName'),
    })
    const className = resolvedCS.className
    const sectionName = resolvedCS.sectionName

    const params: any[] = [institutionId]
    const conditions: string[] = ['s.institution_id::text = $1']

    if (className && className.toLowerCase() !== 'all classes') {
      params.push(className)
      conditions.push(`LOWER(COALESCE(s.class_name, '')) = LOWER($${params.length})`)
    }
    if (sectionName && sectionName.toLowerCase() !== 'all sections') {
      params.push(sectionName)
      conditions.push(`LOWER(COALESCE(s.section_name, '')) = LOWER($${params.length})`)
    }

    const res = await pool.query(
      `SELECT
        c.id::text as "classId",
        sec.id::text as "sectionId",
        COALESCE(s.class_name, 'Unassigned') as "className",
        COALESCE(s.section_name, 'A') as "sectionName",
        COUNT(*)::int as "studentCount",
        COUNT(CASE WHEN LOWER(COALESCE(s.gender, '')) = 'male' THEN 1 END)::int as "boysCount",
        COUNT(CASE WHEN LOWER(COALESCE(s.gender, '')) = 'female' THEN 1 END)::int as "girlsCount"
       FROM institute_students s
       LEFT JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = s.institution_id::text
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
       WHERE ${conditions.join(' AND ')}
       GROUP BY c.id, sec.id, COALESCE(s.class_name, 'Unassigned'), COALESCE(s.section_name, 'A')
       ORDER BY "className" ASC, "sectionName" ASC`,
      params
    )

    return NextResponse.json({
      success: true,
      vehicleNo: vehicleNo || null,
      count: res.rows.length,
      data: res.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
