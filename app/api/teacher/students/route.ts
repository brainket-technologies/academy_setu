import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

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

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: req.nextUrl.searchParams.get('classId') || rawBody?.classId,
      sectionId: req.nextUrl.searchParams.get('sectionId') || rawBody?.sectionId,
      className: req.nextUrl.searchParams.get('className') || rawBody?.className,
      sectionName: req.nextUrl.searchParams.get('sectionName') || rawBody?.sectionName,
    })
    const className = resolvedCS.className
    const sectionName = resolvedCS.sectionName
    const search = (req.nextUrl.searchParams.get('search') || rawBody?.search || '').trim()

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
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(COALESCE(s.name, '') ILIKE $${idx} OR COALESCE(s.admission_no, '') ILIKE $${idx} OR COALESCE(s.roll_no::text, '') ILIKE $${idx} OR COALESCE(s.contact, '') ILIKE $${idx})`
      )
    }

    const res = await pool.query(
      `SELECT
        s.id,
        s.id::text as "studentId",
        COALESCE(s.name, '') as name,
        COALESCE(s.gender, '') as gender,
        s.roll_no as "rollNo",
        s.admission_no as "admissionNo",
        COALESCE(s.contact, '') as contact,
        c.id::text as "classId",
        sec.id::text as "sectionId",
        COALESCE(s.class_name, '') as "className",
        COALESCE(s.section_name, '') as "sectionName",
        s.avatar
       FROM institute_students s
       LEFT JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = s.institution_id::text
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
       WHERE ${conditions.join(' AND ')}
       ORDER BY roll_no ASC, name ASC`,
      params
    )

    return NextResponse.json({
      success: true,
      classId: resolvedCS.classId || null,
      sectionId: resolvedCS.sectionId || null,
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
