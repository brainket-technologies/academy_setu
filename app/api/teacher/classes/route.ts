import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { ensureClassSectionMasterTables } from '@/lib/class-section-resolver'

async function resolveInstitutionId(req: NextRequest, bodyObj?: any): Promise<string> {
  if (bodyObj?.institutionId) return String(bodyObj.institutionId).trim()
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
    const rawBody = req.headers.get('content-type')?.includes('application/json')
      ? await req.json().catch(() => ({}))
      : {}
    const institutionId = await resolveInstitutionId(req, rawBody)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const search = (req.nextUrl.searchParams.get('search') || rawBody?.search || '').trim()
    await ensureClassSectionMasterTables(institutionId)

    const params: any[] = [institutionId]
    const conditions: string[] = ['s.institution_id::text = $1']

    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(`(COALESCE(s.class_name, '') ILIKE $${idx} OR COALESCE(s.section_name, '') ILIKE $${idx})`)
    }

    const res = await pool.query(
      `SELECT
        c.id::text as "classId",
        COALESCE(s.class_name, 'Unassigned') as "label",
        sec.id::text as "sectionId",
        COALESCE(s.section_name, 'A') as "sectionLabel",
        COUNT(*)::int as "studentCount"
       FROM institute_students s
       LEFT JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = s.institution_id::text
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
       WHERE ${conditions.join(' AND ')}
       GROUP BY c.id, COALESCE(s.class_name, 'Unassigned'), sec.id, COALESCE(s.section_name, 'A')
       ORDER BY "label" ASC, "sectionLabel" ASC`,
      params
    )

    return NextResponse.json({
      success: true,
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
